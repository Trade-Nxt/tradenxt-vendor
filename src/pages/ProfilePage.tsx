import { useState, useEffect, useRef, useCallback } from 'react';
import { Building2, Mail, MapPin, FileText, Edit2, Save, X, User, UserPlus, KeyRound, Clock, AlertCircle, Camera, Lock, ZoomIn, ZoomOut } from 'lucide-react';
import orderService from '../services/orderService';
import api from '../services/api';
import { useAuthStore } from '../stores/authStore';
import Cropper from 'react-easy-crop';
import type { Area } from 'react-easy-crop';

const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
  'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
  'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh',
  'Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir',
  'Ladakh','Lakshadweep','Puducherry',
];

const PINCODE_REGEX = /^[1-9][0-9]{5}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ContactPerson {
  name: string;
  email: string;
  phone: string;
  designation: string;
}

interface AddressBlock {
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
  landmark?: string;
  country: string;
}

interface VendorProfile {
  _id: string;
  vendorCode: string;
  companyName: string;
  gstin: string;
  pan: string;
  contactPerson: ContactPerson;
  secondaryContact?: ContactPerson;
  address: AddressBlock;
  warehouseAddress?: AddressBlock;
  bankDetails: {
    accountName: string;
    accountNumber: string;
    ifscCode: string;
    bankName: string;
    branch: string;
  };
  categories: Array<{ _id: string; name?: string; level1MainCategory?: string; level2SubCategory?: string; level3ProductType?: string }>;
  leadTimeDays: number;
  paymentTerms: string;
  documents: Array<{ type: string; fileName: string; filePath: string; uploadedAt: string }>;
  performance: {
    totalOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    averageRating: number;
    onTimeDeliveryRate: number;
  };
  mapping?: {
    categories: Array<{ categoryId: { _id: string; name?: string; level1MainCategory?: string; level2SubCategory?: string; level3ProductType?: string }; isActive: boolean }>;
    serviceableLocations: { allIndia: boolean; cities: string[]; states: string[]; pincodes: string[] };
    leadTimeDays: number;
    minimumOrderValue: number;
    pricingTier: string;
    capacity: { maxOrdersPerDay: number; maxOrderValuePerDay: number; currentOrdersToday: number; currentValueToday: number };
  } | null;
}

const emptyContact: ContactPerson = { name: '', email: '', phone: '', designation: '' };
const emptyAddress: AddressBlock = { addressLine1: '', city: '', state: '', pincode: '', landmark: '', country: 'India' };

function ContactField({ label, value, editing, onChange, isPhone }: {
  label: string; value: string; editing: boolean;
  onChange: (v: string) => void; isPhone?: boolean;
}) {
  return (
    <div>
      <label className="block text-sm text-gray-600 mb-1">{label}</label>
      {editing ? (
        <input
          type={isPhone ? 'tel' : 'text'}
          inputMode={isPhone ? 'numeric' : undefined}
          maxLength={isPhone ? 10 : undefined}
          value={value}
          onChange={e => onChange(isPhone ? e.target.value.replace(/\D/g, '').slice(0, 10) : e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent"
        />
      ) : (
        <p className="text-gray-900 font-medium">{value || <span className="text-gray-400 italic">Not set</span>}</p>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const { user: authUser } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [profile, setProfile] = useState<VendorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [primaryContact, setPrimaryContact] = useState<ContactPerson>(emptyContact);
  const [secondaryContact, setSecondaryContact] = useState<ContactPerson>(emptyContact);
  const [warehouseAddress, setWarehouseAddress] = useState<AddressBlock>(emptyAddress);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  // Photo upload state
  const [uploading, setUploading] = useState(false);
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  // Change password state
  const [showChangePw, setShowChangePw] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  // TAT state
  const [tatData, setTatData] = useState<{ vendorSpecific: any[]; platformDefaults: any[] }>({ vendorSpecific: [], platformDefaults: [] });
  const [tatRequests, setTatRequests] = useState<any[]>([]);
  const [tatLoading, setTatLoading] = useState(false);
  const [tatReqDest, setTatReqDest] = useState('');
  const [tatReqDays, setTatReqDays] = useState('');
  const [tatReqError, setTatReqError] = useState('');
  const [tatReqSuccess, setTatReqSuccess] = useState('');
  const [tatReqSubmitting, setTatReqSubmitting] = useState(false);

  // User profile image from auth
  const [userProfile, setUserProfile] = useState<any>(null);

  useEffect(() => {
    api.get('/auth/me').then(res => setUserProfile(res.data.user)).catch(() => {});
  }, []);

  useEffect(() => { fetchProfile(); }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await orderService.getProfile();
      const data = response.data;
      setProfile(data);
      setPrimaryContact(data.contactPerson || emptyContact);
      setSecondaryContact(data.secondaryContact || emptyContact);
      setWarehouseAddress(data.warehouseAddress || emptyAddress);
    } catch (error: any) {
      setSaveError(error.response?.data?.error || 'Failed to fetch profile');
    } finally {
      setLoading(false);
    }
  };

  const fetchTAT = async () => {
    setTatLoading(true);
    try {
      const [myTatRes, reqRes] = await Promise.all([
        api.get('/tat/vendor/my-tat'),
        api.get('/tat/vendor/requests')
      ]);
      setTatData(myTatRes.data.data || { vendorSpecific: [], platformDefaults: [] });
      setTatRequests(reqRes.data.data || []);
    } catch {
      // silently ignore
    } finally {
      setTatLoading(false);
    }
  };

  useEffect(() => { fetchTAT(); }, []);

  // Photo handlers
  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImageSrc(reader.result as string);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCropModalOpen(true);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const onCropComplete = useCallback((_: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleCropSave = async () => {
    if (!imageSrc || !croppedAreaPixels) return;
    setUploading(true);
    try {
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels);
      const formData = new FormData();
      formData.append('avatar', croppedBlob, 'avatar.jpg');
      const res = await api.post('/auth/profile/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUserProfile((p: any) => ({ ...p, profileImage: res.data.profileImage }));
      useAuthStore.setState((state) => ({
        user: state.user ? { ...state.user, profileImage: res.data.profileImage } : null
      }));
      setCropModalOpen(false);
      setImageSrc(null);
    } catch { /* silent */ }
    finally { setUploading(false); }
  };

  const handleRemovePhoto = async () => {
    setUploading(true);
    try {
      await api.put('/auth/profile', { profileImage: null });
      setUserProfile((p: any) => ({ ...p, profileImage: null }));
      useAuthStore.setState((state) => ({
        user: state.user ? { ...state.user, profileImage: null } : null
      }));
    } catch { /* silent */ }
    finally { setUploading(false); }
  };

  const handleChangePassword = async () => {
    setPwError(''); setPwSuccess('');
    if (!pwForm.currentPassword || !pwForm.newPassword) { setPwError('All fields are required'); return; }
    if (pwForm.newPassword.length < 8) { setPwError('New password must be at least 8 characters'); return; }
    if (pwForm.newPassword !== pwForm.confirmPassword) { setPwError('Passwords do not match'); return; }
    setPwSaving(true);
    try {
      await api.post('/auth/change-password', { currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      setPwSuccess('Password changed successfully');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setShowChangePw(false), 2000);
    } catch (err: any) {
      setPwError(err.response?.data?.error || 'Failed to change password');
    } finally { setPwSaving(false); }
  };

  const handleCancel = () => {
    if (!profile) return;
    setPrimaryContact(profile.contactPerson || emptyContact);
    setSecondaryContact(profile.secondaryContact || emptyContact);
    setWarehouseAddress(profile.warehouseAddress || emptyAddress);
    setIsEditing(false);
    setSaveError('');
    setSaveSuccess('');
  };

  const validateBeforeSave = (): string => {
    // Primary contact validations
    if (!primaryContact.name.trim()) return 'Primary contact name is required';
    if (!primaryContact.email.trim()) return 'Primary contact email is required';
    if (!EMAIL_REGEX.test(primaryContact.email)) return 'Primary contact email is invalid';
    if (!primaryContact.phone.trim()) return 'Primary contact phone is required';
    if (!/^[0-9]{10}$/.test(primaryContact.phone)) return 'Primary contact phone must be exactly 10 digits';
    // Secondary contact validations (only if partially filled)
    const hasSecondary = secondaryContact.name || secondaryContact.email || secondaryContact.phone;
    if (hasSecondary) {
      if (secondaryContact.email && !EMAIL_REGEX.test(secondaryContact.email)) return 'Secondary contact email is invalid';
      if (secondaryContact.phone && !/^[0-9]{10}$/.test(secondaryContact.phone)) return 'Secondary contact phone must be exactly 10 digits';
    }
    // Warehouse address validations (only if partially filled)
    const hasWarehouse = warehouseAddress.addressLine1 || warehouseAddress.city || warehouseAddress.state || warehouseAddress.pincode;
    if (hasWarehouse) {
      if (!warehouseAddress.addressLine1.trim()) return 'Warehouse address line is required';
      if (!warehouseAddress.city.trim()) return 'Warehouse city is required';
      if (!warehouseAddress.state.trim()) return 'Warehouse state is required';
      if (!PINCODE_REGEX.test(warehouseAddress.pincode)) return 'Warehouse pincode must be a valid 6-digit number';
    }
    return '';
  };

  const handleSave = async () => {
    const err = validateBeforeSave();
    if (err) { setSaveError(err); setSaveSuccess(''); return; }
    setSaving(true);
    try {
      await api.patch('/vendor/profile', {
        contactPerson: primaryContact,
        secondaryContact,
        warehouseAddress,
      });
      setSaveSuccess('Contact information updated successfully');
      setSaveError('');
      setIsEditing(false);
      fetchProfile();
    } catch (error: any) {
      setSaveError(error.response?.data?.error || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitTATRequest = async () => {
    setTatReqError('');
    setTatReqSuccess('');
    if (!tatReqDest.trim() || !tatReqDays) {
      setTatReqError('Both fields are required.');
      return;
    }
    setTatReqSubmitting(true);
    try {
      await api.post('/tat/vendor/requests', {
        destinationCity: tatReqDest.trim(),
        requestedTatDays: Number(tatReqDays)
      });
      setTatReqSuccess('Request submitted successfully.');
      setTatReqDest('');
      setTatReqDays('');
      fetchTAT();
    } catch (error: any) {
      setTatReqError(error.response?.data?.error || 'Failed to submit request.');
    } finally {
      setTatReqSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500"></div>
          <p className="mt-2 text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <p className="text-gray-600">Profile not found</p>
        </div>
      </div>
    );
  }

  const avatarUrl = userProfile?.profileImage || authUser?.profileImage;
  const initials = `${authUser?.firstName?.charAt(0) || ''}${authUser?.lastName?.charAt(0) || ''}`;

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Company Profile</h1>
          <p className="text-gray-600 mt-1">Manage your vendor information</p>
        </div>
        <button
          onClick={() => isEditing ? handleCancel() : setIsEditing(true)}
          className="flex items-center gap-2 px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors font-medium"
        >
          {isEditing ? <><X size={20} />Cancel</> : <><Edit2 size={20} />Edit Profile</>}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6">
        {/* ═══ LEFT SIDEBAR ═══ */}
        <div className="space-y-6">
          {/* Avatar Card */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col items-center">
            <div className="relative group mb-4">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Profile" className="w-48 h-48 rounded-2xl object-cover border-4 border-gray-100 shadow-md" />
              ) : (
                <div className="w-48 h-48 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center border-4 border-gray-100 shadow-md">
                  <span className="text-white text-4xl font-bold">{initials}</span>
                </div>
              )}
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="absolute inset-0 rounded-2xl bg-black/0 group-hover:bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 cursor-pointer"
              >
                <Camera className="w-8 h-8 text-white" />
              </button>
              <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/jpg" onChange={onFileSelect} className="hidden" />
            </div>
            <button onClick={() => fileInputRef.current?.click()} disabled={uploading}
              className="text-sm font-medium text-violet-600 hover:text-violet-700 transition-colors disabled:opacity-50">
              {uploading ? 'Uploading…' : 'Upload Photo'}
            </button>
            {avatarUrl && (
              <button onClick={handleRemovePhoto} disabled={uploading}
                className="text-xs font-medium text-red-500 hover:text-red-600 transition-colors disabled:opacity-50 mt-1">
                Remove Photo
              </button>
            )}
            <p className="text-[11px] text-gray-400 mt-1">JPG or PNG, max 10MB</p>
          </div>

          {/* Account Management */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-2">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Account Management</h3>
            <button onClick={() => { setShowChangePw(true); setPwError(''); setPwSuccess(''); }}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50 rounded-xl transition-colors text-left">
              <Lock className="w-4 h-4 text-gray-400" />
              Change Password
            </button>
          </div>

          {/* Performance Summary */}
          {profile && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Performance</h3>
              <div className="space-y-3">
                <div className="p-3 bg-violet-50 rounded-lg">
                  <p className="text-xs text-gray-600">Average Rating</p>
                  <p className="text-xl font-bold text-violet-600">{profile.performance.averageRating.toFixed(1)}</p>
                </div>
                <div className="p-3 bg-green-50 rounded-lg">
                  <p className="text-xs text-gray-600">On-Time Delivery</p>
                  <p className="text-xl font-bold text-green-600">{profile.performance.onTimeDeliveryRate.toFixed(1)}%</p>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg">
                  <p className="text-xs text-gray-600">Total Orders</p>
                  <p className="text-xl font-bold text-blue-600">{profile.performance.totalOrders}</p>
                </div>
                <div className="p-3 bg-purple-50 rounded-lg">
                  <p className="text-xs text-gray-600">Completed</p>
                  <p className="text-xl font-bold text-purple-600">{profile.performance.completedOrders}</p>
                </div>
                <div className="p-3 bg-red-50 rounded-lg">
                  <p className="text-xs text-gray-600">Cancelled</p>
                  <p className="text-xl font-bold text-red-600">{profile.performance.cancelledOrders}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ═══ RIGHT CONTENT ═══ */}
        <div className="space-y-6">
          {/* Company Information */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Building2 size={20} />
              Company Information
            </h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Vendor Code</label>
                <p className="text-gray-900 font-medium">{profile.vendorCode}</p>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Company Name</label>
                <p className="text-gray-900 font-medium">{profile.companyName}</p>
              </div>
              <div className="col-span-2">
                <label className="block text-sm text-gray-600 mb-1 flex items-center gap-1.5">
                  <KeyRound size={13} className="text-violet-600" /> Portal Username
                </label>
                <p className="text-gray-900 font-mono font-semibold tracking-wide">
                  {authUser?.username || <span className="text-gray-400 italic font-normal font-sans">Not assigned</span>}
                </p>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">GSTIN</label>
                <p className="text-gray-900 font-medium">{profile.gstin}</p>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">PAN</label>
                <p className="text-gray-900 font-medium">{profile.pan}</p>
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Mail size={20} />
                Contact Information
              </h2>
              {isEditing && (
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium text-sm disabled:opacity-50"
                >
                  <Save size={16} />
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
              )}
            </div>

            {saveError && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm mb-4 flex items-center gap-2"><AlertCircle size={14} className="shrink-0" />{saveError}</div>}
            {saveSuccess && <div className="bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded-lg text-sm mb-4">{saveSuccess}</div>}

            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 bg-violet-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <User size={13} className="text-violet-700" />
                </div>
                <h3 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">Primary Contact</h3>
                <span className="text-xs bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full font-medium">Required</span>
              </div>
              <div className="grid grid-cols-2 gap-4 pl-8">
                <ContactField label="Name" value={primaryContact.name} editing={isEditing}
                  onChange={v => setPrimaryContact(p => ({ ...p, name: v }))} />
                <ContactField label="Designation" value={primaryContact.designation} editing={isEditing}
                  onChange={v => setPrimaryContact(p => ({ ...p, designation: v }))} />
                <ContactField label="Email" value={primaryContact.email} editing={isEditing}
                  onChange={v => setPrimaryContact(p => ({ ...p, email: v }))} />
                <ContactField label="Phone" value={primaryContact.phone} editing={isEditing} isPhone
                  onChange={v => setPrimaryContact(p => ({ ...p, phone: v }))} />
              </div>
            </div>

            <div className="border-t border-gray-100 pt-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <UserPlus size={13} className="text-blue-700" />
                </div>
                <h3 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">Secondary Contact</h3>
                <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-medium">Optional</span>
              </div>
              <div className="grid grid-cols-2 gap-4 pl-8">
                <ContactField label="Name" value={secondaryContact.name} editing={isEditing}
                  onChange={v => setSecondaryContact(p => ({ ...p, name: v }))} />
                <ContactField label="Designation" value={secondaryContact.designation} editing={isEditing}
                  onChange={v => setSecondaryContact(p => ({ ...p, designation: v }))} />
                <ContactField label="Email" value={secondaryContact.email} editing={isEditing}
                  onChange={v => setSecondaryContact(p => ({ ...p, email: v }))} />
                <ContactField label="Phone" value={secondaryContact.phone} editing={isEditing} isPhone
                  onChange={v => setSecondaryContact(p => ({ ...p, phone: v }))} />
              </div>
            </div>
          </div>

          {/* Address */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <MapPin size={20} />
                Address
              </h2>
              {isEditing && (
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium text-sm disabled:opacity-50"
                >
                  <Save size={16} />
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
              )}
            </div>

            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 bg-violet-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <Building2 size={13} className="text-violet-700" />
                </div>
                <h3 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">Registered Address</h3>
                <span className="text-xs bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full font-medium">Required</span>
              </div>
              <div className="grid grid-cols-2 gap-4 pl-8">
                <div className="col-span-2">
                  <label className="block text-sm text-gray-600 mb-1">Address</label>
                  <p className="text-gray-900 font-medium">{profile.address.addressLine1 || <span className="text-gray-400 italic">Not set</span>}</p>
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">City</label>
                  <p className="text-gray-900 font-medium">{profile.address.city || <span className="text-gray-400 italic">Not set</span>}</p>
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">State</label>
                  <p className="text-gray-900 font-medium">{profile.address.state || <span className="text-gray-400 italic">Not set</span>}</p>
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Pincode</label>
                  <p className="text-gray-900 font-medium">{profile.address.pincode || <span className="text-gray-400 italic">Not set</span>}</p>
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Country</label>
                  <p className="text-gray-900 font-medium">{profile.address.country || 'India'}</p>
                </div>
                <div className="col-span-2">
                  <label className="block text-sm text-gray-600 mb-1">Landmark <span className="text-gray-400 font-normal">(optional)</span></label>
                  <p className="text-gray-900 font-medium">{profile.address.landmark || <span className="text-gray-400 italic">Not set</span>}</p>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-100 pt-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <MapPin size={13} className="text-blue-700" />
                </div>
                <h3 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">Warehouse Address</h3>
                <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-medium">Optional</span>
              </div>
              <div className="grid grid-cols-2 gap-4 pl-8">
                <div className="col-span-2">
                  <label className="block text-sm text-gray-600 mb-1">Address</label>
                  {isEditing ? (
                    <input type="text" value={warehouseAddress.addressLine1}
                      onChange={e => setWarehouseAddress(a => ({ ...a, addressLine1: e.target.value }))}
                      placeholder="Street / Building / Area"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent" />
                  ) : (
                    <p className="text-gray-900 font-medium">{warehouseAddress.addressLine1 || <span className="text-gray-400 italic">Not set</span>}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">City</label>
                  {isEditing ? (
                    <input type="text" value={warehouseAddress.city}
                      onChange={e => setWarehouseAddress(a => ({ ...a, city: e.target.value }))}
                      placeholder="e.g. Mumbai"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent" />
                  ) : (
                    <p className="text-gray-900 font-medium">{warehouseAddress.city || <span className="text-gray-400 italic">Not set</span>}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">State</label>
                  {isEditing ? (
                    <select value={warehouseAddress.state}
                      onChange={e => setWarehouseAddress(a => ({ ...a, state: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent">
                      <option value="">Select state</option>
                      {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  ) : (
                    <p className="text-gray-900 font-medium">{warehouseAddress.state || <span className="text-gray-400 italic">Not set</span>}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Pincode</label>
                  {isEditing ? (
                    <input type="text" value={warehouseAddress.pincode}
                      maxLength={6} inputMode="numeric"
                      onChange={e => setWarehouseAddress(a => ({ ...a, pincode: e.target.value.replace(/\D/g, '') }))}
                      placeholder="400001"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent" />
                  ) : (
                    <p className="text-gray-900 font-medium">{warehouseAddress.pincode || <span className="text-gray-400 italic">Not set</span>}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Country</label>
                  {isEditing ? (
                    <input type="text" value={warehouseAddress.country} readOnly
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-gray-50 text-gray-500" />
                  ) : (
                    <p className="text-gray-900 font-medium">{warehouseAddress.country || <span className="text-gray-400 italic">Not set</span>}</p>
                  )}
                </div>
                <div className="col-span-2">
                  <label className="block text-sm text-gray-600 mb-1">Landmark <span className="text-gray-400 font-normal">(optional)</span></label>
                  {isEditing ? (
                    <input type="text" value={warehouseAddress.landmark || ''}
                      onChange={e => setWarehouseAddress(a => ({ ...a, landmark: e.target.value }))}
                      placeholder="Near landmark, opposite to..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent" />
                  ) : (
                    <p className="text-gray-900 font-medium">{warehouseAddress.landmark || <span className="text-gray-400 italic">Not set</span>}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Bank Details */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Bank Details</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Account Name</label>
                <p className="text-gray-900 font-medium">{profile.bankDetails.accountName}</p>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Account Number</label>
                <p className="text-gray-900 font-medium">****{profile.bankDetails.accountNumber?.slice(-4)}</p>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">IFSC Code</label>
                <p className="text-gray-900 font-medium">{profile.bankDetails.ifscCode}</p>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Bank Name</label>
                <p className="text-gray-900 font-medium">{profile.bankDetails.bankName}</p>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Branch</label>
                <p className="text-gray-900 font-medium">{profile.bankDetails.branch}</p>
              </div>
            </div>
          </div>

          {/* Service Details */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Service Details</h2>

            {(() => {
              const m = profile.mapping;
              const getCatLabel = (c: any) =>
                [c.level1MainCategory, c.level2SubCategory, c.level3ProductType].filter(Boolean).join(' > ') || c.name || '—';

              const activeCategories = m?.categories
                ? m.categories.filter(c => c.isActive).map(c => getCatLabel(c.categoryId))
                : profile.categories.map(getCatLabel);

              const leadTime = m?.leadTimeDays ?? profile.leadTimeDays;
              const allIndia = m?.serviceableLocations?.allIndia;
              const cities = m?.serviceableLocations?.cities || [];
              const states = m?.serviceableLocations?.states || [];
              const pincodes = m?.serviceableLocations?.pincodes || [];

              return (
                <div className="space-y-5">
                  {/* Categories */}
                  <div>
                    <label className="block text-sm text-gray-600 mb-2">Categories ({activeCategories.length})</label>
                    {activeCategories.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {activeCategories.map((name, i) => (
                          <span key={i} className="px-3 py-1 bg-violet-100 text-violet-800 rounded-full text-sm font-medium">{name}</span>
                        ))}
                      </div>
                    ) : <p className="text-gray-400 italic text-sm">No categories assigned</p>}
                  </div>

                  {/* Lead time + Payment + Pricing */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">Lead Time</label>
                      <p className="text-gray-900 font-medium">{leadTime} day{leadTime !== 1 ? 's' : ''}</p>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">Payment Terms</label>
                      <p className="text-gray-900 font-medium">{profile.paymentTerms}</p>
                    </div>
                    {m?.pricingTier && (
                      <div>
                        <label className="block text-sm text-gray-600 mb-1">Pricing Tier</label>
                        <p className="text-gray-900 font-medium capitalize">{m.pricingTier}</p>
                      </div>
                    )}
                    {m?.minimumOrderValue !== undefined && (
                      <div>
                        <label className="block text-sm text-gray-600 mb-1">Min. Order Value</label>
                        <p className="text-gray-900 font-medium">₹{m.minimumOrderValue.toLocaleString('en-IN')}</p>
                      </div>
                    )}
                  </div>

                  {/* Serviceable Locations */}
                  <div>
                    <label className="block text-sm text-gray-600 mb-2">Serviceable Locations</label>
                    {allIndia ? (
                      <span className="inline-flex items-center px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">🌏 All India</span>
                    ) : (
                      <div className="space-y-2">
                        {states.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {states.map((s, i) => <span key={i} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">{s}</span>)}
                          </div>
                        )}
                        {cities.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {cities.map((c, i) => <span key={i} className="px-2 py-1 bg-indigo-100 text-indigo-800 rounded text-xs font-medium">{c}</span>)}
                          </div>
                        )}
                        {pincodes.length > 0 && (
                          <p className="text-sm text-gray-600">{pincodes.length} pincode{pincodes.length !== 1 ? 's' : ''} configured</p>
                        )}
                        {!states.length && !cities.length && !pincodes.length && (
                          <p className="text-gray-400 italic text-sm">No locations configured</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Capacity */}
                  {m?.capacity && (
                    <div>
                      <label className="block text-sm text-gray-600 mb-2">Daily Capacity</label>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-gray-50 rounded-lg px-3 py-2">
                          <p className="text-xs text-gray-500">Max Orders / Day</p>
                          <p className="text-gray-900 font-semibold">{m.capacity.maxOrdersPerDay}</p>
                        </div>
                        <div className="bg-gray-50 rounded-lg px-3 py-2">
                          <p className="text-xs text-gray-500">Max Value / Day</p>
                          <p className="text-gray-900 font-semibold">₹{m.capacity.maxOrderValuePerDay.toLocaleString('en-IN')}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* ── City-wise TAT ── */}
          <div className="bg-white rounded-lg shadow p-6 space-y-5">
            <div className="flex items-center gap-2">
              <Clock size={20} className="text-gray-500" />
              <div>
                <h2 className="text-lg font-semibold text-gray-900">City-wise TAT</h2>
                <p className="text-sm text-gray-500">Your guaranteed delivery times per city</p>
              </div>
            </div>

            {tatLoading ? (
              <div className="flex justify-center py-6">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-violet-500" />
              </div>
            ) : (
              <>
                {/* Sub-section A1 — Vendor-specific TAT */}
                <div>
                  <p className="text-sm font-semibold text-gray-700 mb-2">Your configured TAT</p>
                  {tatData.vendorSpecific.length === 0 ? (
                    <p className="text-sm text-gray-400 italic">No TAT configured yet. Submit a request below.</p>
                  ) : (
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-100">
                          {['Destination City', 'TAT Days', 'Status'].map(h => (
                            <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide pb-2 pr-4">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {tatData.vendorSpecific.map(r => (
                          <tr key={r._id} className="border-b border-gray-50 last:border-0">
                            <td className="py-2 pr-4 font-medium text-gray-800">{r.destinationCity}</td>
                            <td className="py-2 pr-4">{r.tatDays} day{r.tatDays !== 1 ? 's' : ''}</td>
                            <td className="py-2">
                              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">Active</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                {/* Sub-section A2 — Platform defaults */}
                {tatData.platformDefaults.length > 0 && (
                  <div>
                    <p className="text-xs text-gray-500 mb-2">These apply when no vendor-specific TAT is set for a route</p>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-100">
                          {['Destination City', 'TAT Days'].map(h => (
                            <th key={h} className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide pb-2 pr-4">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {tatData.platformDefaults.map(r => (
                          <tr key={r._id} className="border-b border-gray-50 last:border-0 text-gray-500">
                            <td className="py-2 pr-4">{r.destinationCity}</td>
                            <td className="py-2">{r.tatDays} day{r.tatDays !== 1 ? 's' : ''}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Sub-section B — Request new TAT */}
                <div className="border-t border-gray-100 pt-4">
                  <p className="text-sm font-semibold text-gray-700 mb-3">Request new TAT</p>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">Destination City *</label>
                      <input
                        type="text"
                        value={tatReqDest}
                        onChange={e => setTatReqDest(e.target.value)}
                        placeholder="e.g. Mumbai"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                      />
                      <p className="text-xs text-gray-400 mt-1">Must be one of your serviceable cities</p>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">TAT Days *</label>
                      <input
                        type="number"
                        min={1}
                        value={tatReqDays}
                        onChange={e => setTatReqDays(e.target.value)}
                        placeholder="e.g. 3"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                      />
                      <p className="text-xs text-gray-400 mt-1">Number of days from your warehouse to this city</p>
                    </div>
                    {tatReqError && <p className="text-sm text-red-600">{tatReqError}</p>}
                    {tatReqSuccess && <p className="text-sm text-green-600">{tatReqSuccess}</p>}
                    <button
                      onClick={handleSubmitTATRequest}
                      disabled={tatReqSubmitting}
                      className="px-4 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium hover:bg-violet-700 transition-colors disabled:opacity-50"
                    >
                      {tatReqSubmitting ? 'Submitting…' : 'Submit TAT request'}
                    </button>
                  </div>
                </div>

                {/* Sub-section C — My TAT requests */}
                <div className="border-t border-gray-100 pt-4">
                  <p className="text-sm font-semibold text-gray-700 mb-3">My TAT requests</p>
                  {tatRequests.length === 0 ? (
                    <p className="text-sm text-gray-400 italic">No requests submitted yet.</p>
                  ) : (
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-100">
                          {['Destination City', 'Requested Days', 'Submitted On', 'Status', 'Review Note'].map(h => (
                            <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide pb-2 pr-3">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {tatRequests.map(r => (
                          <tr key={r._id} className="border-b border-gray-50 last:border-0">
                            <td className="py-2.5 pr-3 font-medium text-gray-800">{r.destinationCity}</td>
                            <td className="py-2.5 pr-3">{r.requestedTatDays} day{r.requestedTatDays !== 1 ? 's' : ''}</td>
                            <td className="py-2.5 pr-3 text-gray-500">{new Date(r.createdAt).toLocaleDateString('en-IN')}</td>
                            <td className="py-2.5 pr-3">
                              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                r.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                                r.status === 'approved' ? 'bg-green-100 text-green-700' :
                                'bg-red-100 text-red-600'
                              }`}>
                                {r.status === 'pending' ? 'Awaiting review' :
                                 r.status === 'approved' ? 'Approved — now active' : 'Rejected'}
                              </span>
                            </td>
                            <td className="py-2.5 text-gray-500 text-xs">{r.reviewNote || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Documents */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <FileText size={20} />
              Documents
            </h2>

            {profile.documents.length > 0 ? (
              <div className="space-y-2">
                {profile.documents.map((doc, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">{doc.fileName}</p>
                      <p className="text-xs text-gray-600">{doc.type.replace('_', ' ').toUpperCase()}</p>
                    </div>
                    <a
                      href={doc.filePath}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 text-sm bg-violet-600 text-white rounded hover:bg-violet-700 transition-colors"
                    >
                      View
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-600">No documents uploaded</p>
            )}
          </div>
        </div>

      </div>

      {/* ═══ CROP MODAL ═══ */}
      {cropModalOpen && imageSrc && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h3 className="text-sm font-bold text-gray-900">Crop Photo</h3>
              <button onClick={() => { setCropModalOpen(false); setImageSrc(null); }}
                className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-gray-600 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative w-full h-80 bg-gray-900">
              <Cropper image={imageSrc} crop={crop} zoom={zoom} aspect={1} cropShape="rect"
                onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={onCropComplete} />
            </div>
            <div className="px-6 py-4 space-y-4">
              <div className="flex items-center gap-3">
                <ZoomOut className="w-4 h-4 text-gray-400" />
                <input type="range" min={1} max={3} step={0.1} value={zoom}
                  onChange={e => setZoom(Number(e.target.value))}
                  className="flex-1 h-1.5 bg-gray-200 rounded-full appearance-none cursor-pointer accent-violet-600" />
                <ZoomIn className="w-4 h-4 text-gray-400" />
              </div>
              <div className="flex gap-3">
                <button onClick={() => { setCropModalOpen(false); setImageSrc(null); }}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2.5 rounded-xl text-sm transition-colors">
                  Cancel
                </button>
                <button onClick={handleCropSave} disabled={uploading}
                  className="flex-1 bg-violet-600 hover:bg-violet-700 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors disabled:opacity-50">
                  {uploading ? 'Uploading…' : 'Save Photo'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══ CHANGE PASSWORD MODAL ═══ */}
      {showChangePw && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100">
              <div className="w-9 h-9 bg-gray-100 rounded-xl flex items-center justify-center">
                <KeyRound className="w-4 h-4 text-gray-600" />
              </div>
              <h3 className="text-sm font-bold text-gray-900">Change Password</h3>
            </div>
            <div className="p-6 space-y-4">
              {pwError && <p className="text-sm text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">{pwError}</p>}
              {pwSuccess && <p className="text-sm text-green-600 bg-green-50 border border-green-200 px-3 py-2 rounded-lg">{pwSuccess}</p>}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Current Password</label>
                <input type="password" value={pwForm.currentPassword}
                  onChange={e => setPwForm(f => ({ ...f, currentPassword: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">New Password</label>
                <input type="password" value={pwForm.newPassword}
                  onChange={e => setPwForm(f => ({ ...f, newPassword: e.target.value }))}
                  placeholder="Min 8 characters"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Confirm New Password</label>
                <input type="password" value={pwForm.confirmPassword}
                  onChange={e => setPwForm(f => ({ ...f, confirmPassword: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500" />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowChangePw(false)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2.5 rounded-xl text-sm transition-colors">
                  Cancel
                </button>
                <button onClick={handleChangePassword} disabled={pwSaving}
                  className="flex-1 bg-violet-600 hover:bg-violet-700 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors disabled:opacity-50">
                  {pwSaving ? 'Saving…' : 'Update Password'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Helper: crop image to blob ──
async function getCroppedImg(imageSrc: string, pixelCrop: Area): Promise<Blob> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(image, pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height, 0, 0, pixelCrop.width, pixelCrop.height);
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob!), 'image/jpeg', 0.92);
  });
}

function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.addEventListener('load', () => resolve(img));
    img.addEventListener('error', (e) => reject(e));
    img.crossOrigin = 'anonymous';
    img.src = url;
  });
}
