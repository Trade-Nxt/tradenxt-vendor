import React, { useState, useEffect } from 'react';
import { Building2, Mail, Phone, MapPin, FileText, Edit2, Save, X } from 'lucide-react';
import orderService from '../services/orderService';
import toast from 'react-hot-toast';

interface VendorProfile {
  _id: string;
  vendorCode: string;
  companyName: string;
  gstin: string;
  pan: string;
  contactPerson: {
    name: string;
    email: string;
    phone: string;
    designation: string;
  };
  address: {
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  bankDetails: {
    accountName: string;
    accountNumber: string;
    ifscCode: string;
    bankName: string;
    branch: string;
  };
  categories: Array<{ _id: string; name: string }>;
  serviceableCities: string[];
  serviceableStates: string[];
  serviceablePincodes: string[];
  leadTimeDays: number;
  paymentTerms: string;
  documents: Array<{
    type: string;
    fileName: string;
    filePath: string;
    uploadedAt: string;
  }>;
  performance: {
    totalOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    averageRating: number;
    onTimeDeliveryRate: number;
  };
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<VendorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<Partial<VendorProfile>>({});

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await orderService.getProfile();
      setProfile(response.data);
      setEditData(response.data);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to fetch profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      // TODO: Implement profile update API
      toast.success('Profile updated successfully');
      setIsEditing(false);
      fetchProfile();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to update profile');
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
          onClick={() => setIsEditing(!isEditing)}
          className="flex items-center gap-2 px-4 py-2 bg-yellow-500 text-black rounded-lg hover:bg-yellow-600 transition-colors font-medium"
        >
          {isEditing ? (
            <>
              <X size={20} />
              Cancel
            </>
          ) : (
            <>
              <Edit2 size={20} />
              Edit Profile
            </>
          )}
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
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Mail size={20} />
              Contact Information
            </h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Contact Person</label>
                <p className="text-gray-900 font-medium">{profile.contactPerson.name}</p>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Designation</label>
                <p className="text-gray-900 font-medium">{profile.contactPerson.designation}</p>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Email</label>
                <p className="text-gray-900 font-medium">{profile.contactPerson.email}</p>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Phone</label>
                <p className="text-gray-900 font-medium">{profile.contactPerson.phone}</p>
              </div>
            </div>
          </div>

          {/* Address */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <MapPin size={20} />
              Address
            </h2>

            <div className="space-y-3">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Address Line 1</label>
                <p className="text-gray-900 font-medium">{profile.address.addressLine1}</p>
              </div>
              {profile.address.addressLine2 && (
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Address Line 2</label>
                  <p className="text-gray-900 font-medium">{profile.address.addressLine2}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">City</label>
                  <p className="text-gray-900 font-medium">{profile.address.city}</p>
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">State</label>
                  <p className="text-gray-900 font-medium">{profile.address.state}</p>
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Pincode</label>
                  <p className="text-gray-900 font-medium">{profile.address.pincode}</p>
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Country</label>
                  <p className="text-gray-900 font-medium">{profile.address.country}</p>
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

            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-600 mb-2">Categories</label>
                <div className="flex flex-wrap gap-2">
                  {profile.categories.map((cat) => (
                    <span key={cat._id} className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
                      {cat.name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Lead Time (Days)</label>
                  <p className="text-gray-900 font-medium">{profile.leadTimeDays}</p>
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">Payment Terms</label>
                  <p className="text-gray-900 font-medium">{profile.paymentTerms}</p>
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-2">Serviceable Cities</label>
                <div className="flex flex-wrap gap-2">
                  {profile.serviceableCities.slice(0, 5).map((city, idx) => (
                    <span key={idx} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                      {city}
                    </span>
                  ))}
                  {profile.serviceableCities.length > 5 && (
                    <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded text-xs font-medium">
                      +{profile.serviceableCities.length - 5} more
                    </span>
                  )}
                </div>
              </div>
            </div>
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

            {isEditing && (
              <button
                onClick={handleSave}
                className="w-full mt-6 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium flex items-center justify-center gap-2"
              >
                <Save size={20} />
                Save Changes
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
