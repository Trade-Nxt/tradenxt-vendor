import { useState, useEffect } from 'react';
import { Building2, Mail, MapPin, FileText, Edit2, Save, X, User, UserPlus, KeyRound } from 'lucide-react';
import orderService from '../services/orderService';
import api from '../services/api';
import { useAuthStore } from '../stores/authStore';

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
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
        />
      ) : (
        <p className="text-gray-900 font-medium">{value || <span className="text-gray-400 italic">Not set</span>}</p>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const { user: authUser } = useAuthStore();
  const [profile, setProfile] = useState<VendorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [primaryContact, setPrimaryContact] = useState<ContactPerson>(emptyContact);
  const [secondaryContact, setSecondaryContact] = useState<ContactPerson>(emptyContact);
  const [warehouseAddress, setWarehouseAddress] = useState<AddressBlock>(emptyAddress);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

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

  const handleCancel = () => {
    if (!profile) return;
    setPrimaryContact(profile.contactPerson || emptyContact);
    setSecondaryContact(profile.secondaryContact || emptyContact);
    setWarehouseAddress(profile.warehouseAddress || emptyAddress);
    setIsEditing(false);
    setSaveError('');
    setSaveSuccess('');
  };

  const handleSave = async () => {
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

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-500"></div>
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
          className="flex items-center gap-2 px-4 py-2 bg-yellow-500 text-black rounded-lg hover:bg-yellow-600 transition-colors font-medium"
        >
          {isEditing ? <><X size={20} />Cancel</> : <><Edit2 size={20} />Edit Profile</>}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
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
                  <KeyRound size={13} className="text-yellow-600" /> Portal Username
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

            {saveError && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{saveError}</div>}
            {saveSuccess && <div className="bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded-lg text-sm">{saveSuccess}</div>}

            {/* Primary Contact */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <User size={13} className="text-yellow-700" />
                </div>
                <h3 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">Primary Contact</h3>
                <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-medium">Required</span>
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

            {/* Registered Address */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <Building2 size={13} className="text-yellow-700" />
                </div>
                <h3 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">Registered Address</h3>
                <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-medium">Required</span>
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

            {/* Warehouse Address */}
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
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-yellow-500 focus:border-transparent" />
                  ) : (
                    <p className="text-gray-900 font-medium">{warehouseAddress.addressLine1 || <span className="text-gray-400 italic">Not set</span>}</p>
                  )}
                </div>
                {(['city', 'state', 'pincode', 'country'] as const).map(field => (
                  <div key={field}>
                    <label className="block text-sm text-gray-600 mb-1 capitalize">{field}</label>
                    {isEditing ? (
                      <input type="text" value={warehouseAddress[field]}
                        onChange={e => setWarehouseAddress(a => ({ ...a, [field]: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-yellow-500 focus:border-transparent" />
                    ) : (
                      <p className="text-gray-900 font-medium">{warehouseAddress[field] || <span className="text-gray-400 italic">Not set</span>}</p>
                    )}
                  </div>
                ))}
                <div className="col-span-2">
                  <label className="block text-sm text-gray-600 mb-1">Landmark <span className="text-gray-400 font-normal">(optional)</span></label>
                  {isEditing ? (
                    <input type="text" value={warehouseAddress.landmark || ''}
                      onChange={e => setWarehouseAddress(a => ({ ...a, landmark: e.target.value }))}
                      placeholder="Near landmark, opposite to..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-yellow-500 focus:border-transparent" />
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
                          <span key={i} className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">{name}</span>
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
                      className="px-3 py-1 text-sm bg-yellow-500 text-black rounded hover:bg-yellow-600 transition-colors"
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

        {/* Sidebar - Performance Summary */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow p-6 sticky top-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Summary</h3>

            <div className="space-y-4">
              <div className="p-3 bg-yellow-50 rounded-lg">
                <p className="text-xs text-gray-600">Average Rating</p>
                <p className="text-2xl font-bold text-yellow-600">{profile.performance.averageRating.toFixed(1)}</p>
                <p className="text-xs text-gray-500">Out of 5.0</p>
              </div>

              <div className="p-3 bg-green-50 rounded-lg">
                <p className="text-xs text-gray-600">On-Time Delivery</p>
                <p className="text-2xl font-bold text-green-600">{profile.performance.onTimeDeliveryRate.toFixed(1)}%</p>
              </div>

              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-xs text-gray-600">Total Orders</p>
                <p className="text-2xl font-bold text-blue-600">{profile.performance.totalOrders}</p>
              </div>

              <div className="p-3 bg-purple-50 rounded-lg">
                <p className="text-xs text-gray-600">Completed Orders</p>
                <p className="text-2xl font-bold text-purple-600">{profile.performance.completedOrders}</p>
              </div>

              <div className="p-3 bg-red-50 rounded-lg">
                <p className="text-xs text-gray-600">Cancelled Orders</p>
                <p className="text-2xl font-bold text-red-600">{profile.performance.cancelledOrders}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
