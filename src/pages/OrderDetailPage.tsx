import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, FileText, AlertCircle, CheckCircle, Clock, Camera, Upload, FileCheck } from 'lucide-react';
import orderService from '../services/orderService';
import type { VendorOrder } from '../types/order';
import { format } from 'date-fns';
import { useNotification } from '../hooks/useNotification';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { notify, NotificationBanner } = useNotification();
  const [order, setOrder] = useState<VendorOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showAcceptModal, setShowAcceptModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectDetails, setRejectDetails] = useState('');
  const [expectedDate, setExpectedDate] = useState('');
  const [acceptNotes, setAcceptNotes] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [deliveryProofUploaded, setDeliveryProofUploaded] = useState(false);

  useEffect(() => {
    fetchOrderDetails();
  }, [id]);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      const response = await orderService.getOrderById(id!);
      setOrder(response.data);
      // Check if delivery proof already uploaded
      const hasPOD = response.data?.documents?.some((d: any) => d.type === 'pod');
      setDeliveryProofUploaded(!!hasPOD);
    } catch (error: any) {
      notify.error(error.response?.data?.error || 'Failed to fetch order details');
      navigate('/orders');
    } finally {
      setLoading(false);
    }
  };

  const handleAcknowledge = async () => {
    try {
      setActionLoading(true);
      await orderService.acknowledgeOrder(id!);
      notify.success('Order acknowledged successfully');
      fetchOrderDetails();
    } catch (error: any) {
      notify.error(error.response?.data?.error || 'Failed to acknowledge order');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAccept = async () => {
    if (!expectedDate) {
      notify.error('Please select expected delivery date');
      return;
    }

    try {
      setActionLoading(true);
      await orderService.acceptOrder(id!, expectedDate, acceptNotes);
      notify.success('Order accepted successfully');
      setShowAcceptModal(false);
      fetchOrderDetails();
    } catch (error: any) {
      notify.error(error.response?.data?.error || 'Failed to accept order');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason) {
      notify.error('Please select rejection reason');
      return;
    }

    try {
      setActionLoading(true);
      await orderService.rejectOrder(id!, rejectReason, rejectDetails);
      notify.success('Order rejected successfully');
      setShowRejectModal(false);
      navigate('/orders');
    } catch (error: any) {
      notify.error(error.response?.data?.error || 'Failed to reject order');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusUpdate = async (newStatus: string) => {
    try {
      setActionLoading(true);
      await orderService.updateStatus(id!, newStatus);
      notify.success(`Order marked as ${newStatus}`);
      fetchOrderDetails();
    } catch (error: any) {
      notify.error(error.response?.data?.error || 'Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeliveryProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingProof(true);
      await orderService.uploadDeliveryProof(id!, file);
      notify.success('Delivery proof uploaded successfully');
      setDeliveryProofUploaded(true);
      fetchOrderDetails();
    } catch (error: any) {
      notify.error(error.response?.data?.error || 'Failed to upload delivery proof');
    } finally {
      setUploadingProof(false);
    }
  };

  const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const docType = (e.target as any).dataset.type;

    try {
      setUploadingDoc(true);
      await orderService.uploadDocument(id!, file, docType);
      notify.success('Document uploaded successfully');
      fetchOrderDetails();
    } catch (error: any) {
      notify.error(error.response?.data?.error || 'Failed to upload document');
    } finally {
      setUploadingDoc(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500"></div>
          <p className="mt-2 text-gray-600">Loading order details...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <p className="text-gray-600">Order not found</p>
        </div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-violet-100 text-violet-800',
      acknowledged: 'bg-blue-100 text-blue-800',
      accepted: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
      packing: 'bg-purple-100 text-purple-800',
      dispatched: 'bg-indigo-100 text-indigo-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-gray-100 text-gray-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getSLAIcon = (slaStatus: string) => {
    if (slaStatus === 'on_time') return <CheckCircle className="text-green-600" size={20} />;
    if (slaStatus === 'at_risk') return <Clock className="text-violet-500" size={20} />;
    return <AlertCircle className="text-red-600" size={20} />;
  };

  return (
    <div className="p-6">
      {NotificationBanner}
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate('/orders')}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ArrowLeft size={24} className="text-gray-600" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900">{order.vendorOrderNumber}</h1>
          <p className="text-gray-600">Original Order: {order.orderId?.orderNumber}</p>
        </div>
        {(order.orderId as any)?.customerId && (
          <div className="text-right">
            <p className="text-xs text-gray-500">Customer</p>
            <p className="text-sm font-medium text-gray-900">{(order.orderId as any).customerId?.companyName}</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Status Section */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Order Status</h2>
              <div className="flex items-center gap-2">
                {getSLAIcon(order.slaStatus)}
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.vendorStatus)}`}>
                  {order.vendorStatus.replace('_', ' ').toUpperCase()}
                </span>
              </div>
            </div>

            {/* Timeline */}
            <div className="space-y-4">
              {order.timeline.map((event, index) => (
                <div key={index} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-3 h-3 bg-violet-500 rounded-full"></div>
                    {index < order.timeline.length - 1 && (
                      <div className="w-0.5 h-12 bg-gray-200 mt-2"></div>
                    )}
                  </div>
                  <div className="pb-4">
                    <p className="font-medium text-gray-900 capitalize">{event.status.replace('_', ' ')}</p>
                    <p className="text-sm text-gray-600">
                      {format(new Date(event.timestamp), 'MMM dd, yyyy HH:mm')}
                    </p>
                    {event.notes && <p className="text-sm text-gray-700 mt-1">{event.notes}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Items Section */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Items</h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-600">Product</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-600">SKU</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-600">Qty</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-600">Unit Price</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-600">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {order.items.map((item, index) => (
                    <tr key={index}>
                      <td className="px-4 py-3 text-sm text-gray-900">{item.productName}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{item.sku}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{item.quantity} {item.unit}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">₹{item.unitPrice.toLocaleString()}</td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">₹{item.totalPrice.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-200 flex justify-end">
              <div className="text-right">
                <p className="text-sm text-gray-600">Total Amount</p>
                <p className="text-2xl font-bold text-gray-900">₹{order.totalAmount.toLocaleString()}</p>
              </div>
            </div>
          </div>

          {/* Delivery Information */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <MapPin size={20} />
              Delivery Information
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Branch</p>
                <p className="font-medium text-gray-900">{order.deliveryAddress.branchName}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Contact Person</p>
                <p className="font-medium text-gray-900">{order.deliveryAddress.contactPerson}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Phone</p>
                <p className="font-medium text-gray-900">{order.deliveryAddress.contactPhone}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">City</p>
                <p className="font-medium text-gray-900">{order.deliveryAddress.city}, {order.deliveryAddress.state}</p>
              </div>
              <div className="col-span-2">
                <p className="text-sm text-gray-600">Address</p>
                <p className="font-medium text-gray-900">
                  {order.deliveryAddress.addressLine1}
                  {order.deliveryAddress.addressLine2 && `, ${order.deliveryAddress.addressLine2}`}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-sm text-gray-600">Pincode</p>
                <p className="font-medium text-gray-900">{order.deliveryAddress.pincode}</p>
              </div>
            </div>
          </div>

          {/* Documents Section */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <FileText size={20} />
              Documents
            </h2>
            
            {order.documents.length > 0 && (
              <div className="mb-6 space-y-2">
                {order.documents.map((doc, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">{doc.fileName}</p>
                      <p className="text-xs text-gray-600">
                        {doc.type.replace('_', ' ').toUpperCase()} • {format(new Date(doc.uploadedAt), 'MMM dd, yyyy')}
                      </p>
                    </div>
                    <a
                      href={doc.filePath}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 text-sm text-white rounded" style={{ background: 'linear-gradient(135deg,#863bff,#7014ff)' }}
                    >
                      View
                    </a>
                  </div>
                ))}
              </div>
            )}

            {/* Upload Document */}
            {['accepted', 'packing', 'dispatched', 'delivered'].includes(order.vendorStatus) && (
              <div className="space-y-3">
                <p className="text-sm text-gray-600 font-medium">Upload Documents</p>
                <div className="grid grid-cols-2 gap-3">
                  {['vendor_invoice', 'grn'].map((docType) => (
                    <label key={docType} className="relative">
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={handleDocumentUpload}
                        data-type={docType}
                        disabled={uploadingDoc}
                        className="hidden"
                      />
                      <button
                        onClick={(e) => (e.currentTarget.parentElement?.querySelector('input') as HTMLInputElement)?.click()}
                        disabled={uploadingDoc}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                      >
                        {uploadingDoc ? 'Uploading...' : `Upload ${docType.replace('_', ' ').toUpperCase()}`}
                      </button>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar - Actions */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow p-6 sticky top-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Actions</h3>

            {/* View Purchase Order — always visible */}
            <button
              onClick={() => navigate(`/purchase-order/${id}`)}
              className="w-full px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors font-medium flex items-center justify-center gap-2 mb-4"
            >
              <FileCheck size={16} />
              View Purchase Order
            </button>

            {/* SLA Info */}
            <div className="mb-6 p-4 rounded-lg border" style={{ background: 'rgba(134,59,255,0.05)', borderColor: 'rgba(134,59,255,0.2)' }}>
              <p className="text-sm font-medium text-gray-900 mb-2">SLA Status</p>
              <div className="flex items-center gap-2 mb-2">
                {getSLAIcon(order.slaStatus)}
                <span className="text-sm font-medium capitalize">{order.slaStatus.replace('_', ' ')}</span>
              </div>
              
              {order.vendorStatus === 'pending' && (
                <p className="text-xs text-gray-600">
                  Acknowledge by: {format(new Date(order.acknowledgmentDeadline), 'MMM dd, HH:mm')}
                </p>
              )}
              {order.vendorStatus === 'acknowledged' && (
                <p className="text-xs text-gray-600">
                  Accept/Reject by: {format(new Date(order.acceptanceDeadline), 'MMM dd, HH:mm')}
                </p>
              )}
              {order.expectedDeliveryDate && (
                <p className="text-xs text-gray-600">
                  Deliver by: {format(new Date(order.expectedDeliveryDate), 'MMM dd, yyyy')}
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              {order.vendorStatus === 'pending' && (
                <button
                  onClick={handleAcknowledge}
                  disabled={actionLoading}
                  className="w-full px-4 py-2 text-white rounded-lg font-medium disabled:opacity-50" style={{ background: 'linear-gradient(135deg,#863bff,#7014ff)' }}
                >
                  {actionLoading ? 'Processing...' : 'Acknowledge Order'}
                </button>
              )}

              {order.vendorStatus === 'acknowledged' && (
                <>
                  <button
                    onClick={() => setShowAcceptModal(true)}
                    className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                  >
                    Accept Order
                  </button>
                  <button
                    onClick={() => setShowRejectModal(true)}
                    className="w-full px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                  >
                    Reject Order
                  </button>
                </>
              )}

              {order.vendorStatus === 'accepted' && (
                <button
                  onClick={() => handleStatusUpdate('dispatched')}
                  disabled={actionLoading}
                  className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium disabled:opacity-50"
                >
                  {actionLoading ? 'Processing...' : 'Mark as Shipped'}
                </button>
              )}

              {order.vendorStatus === 'packing' && (
                <button
                  onClick={() => handleStatusUpdate('dispatched')}
                  disabled={actionLoading}
                  className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium disabled:opacity-50"
                >
                  {actionLoading ? 'Processing...' : 'Mark as Shipped'}
                </button>
              )}

              {order.vendorStatus === 'dispatched' && (
                <div className="space-y-3">
                  {/* Delivery Proof Upload */}
                  {!deliveryProofUploaded ? (
                    <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                      <div className="flex items-center gap-2 mb-2">
                        <Camera size={16} className="text-orange-600" />
                        <p className="text-sm font-medium text-orange-800">Delivery Proof Required</p>
                      </div>
                      <p className="text-xs text-orange-600 mb-3">Upload a photo of delivery proof before marking as delivered</p>
                      <label className="relative">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleDeliveryProofUpload}
                          disabled={uploadingProof}
                          className="hidden"
                        />
                        <button
                          onClick={(e) => (e.currentTarget.parentElement?.querySelector('input') as HTMLInputElement)?.click()}
                          disabled={uploadingProof}
                          className="w-full px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors font-medium disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                          <Upload size={16} />
                          {uploadingProof ? 'Uploading...' : 'Upload Delivery Proof'}
                        </button>
                      </label>
                    </div>
                  ) : (
                    <div className="p-3 bg-green-50 rounded-lg border border-green-200 flex items-center gap-2">
                      <CheckCircle size={16} className="text-green-600" />
                      <p className="text-sm text-green-800 font-medium">Delivery proof uploaded</p>
                    </div>
                  )}

                  {/* Mark as Delivered - only enabled after proof upload */}
                  <button
                    onClick={() => handleStatusUpdate('delivered')}
                    disabled={actionLoading || !deliveryProofUploaded}
                    className={`w-full px-4 py-2 rounded-lg transition-colors font-medium disabled:opacity-50 ${
                      deliveryProofUploaded
                        ? 'bg-green-600 text-white hover:bg-green-700'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    {actionLoading ? 'Processing...' : 'Mark as Delivered'}
                  </button>
                </div>
              )}
            </div>

            {/* Order Info */}
            <div className="mt-6 pt-6 border-t border-gray-200 space-y-3">
              <div>
                <p className="text-xs text-gray-600">Assigned Date</p>
                <p className="font-medium text-gray-900">{format(new Date(order.assignedAt), 'MMM dd, yyyy')}</p>
              </div>
              {order.acceptedAt && (
                <div>
                  <p className="text-xs text-gray-600">Accepted Date</p>
                  <p className="font-medium text-gray-900">{format(new Date(order.acceptedAt), 'MMM dd, yyyy')}</p>
                </div>
              )}
              {order.expectedDeliveryDate && (
                <div>
                  <p className="text-xs text-gray-600">Expected Delivery</p>
                  <p className="font-medium text-gray-900">{format(new Date(order.expectedDeliveryDate), 'MMM dd, yyyy')}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Accept Modal */}
      {showAcceptModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Accept Order</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Expected Delivery Date *
                </label>
                <input
                  type="date"
                  value={expectedDate}
                  onChange={(e) => setExpectedDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes (Optional)
                </label>
                <textarea
                  value={acceptNotes}
                  onChange={(e) => setAcceptNotes(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                  placeholder="Add any notes..."
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowAcceptModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleAccept}
                disabled={actionLoading}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium disabled:opacity-50"
              >
                {actionLoading ? 'Processing...' : 'Accept'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Reject Order</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Rejection Reason *
                </label>
                <select
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                >
                  <option value="">Select a reason</option>
                  <option value="out_of_stock">Out of Stock</option>
                  <option value="cannot_meet_timeline">Cannot Meet Timeline</option>
                  <option value="price_issue">Price Issue</option>
                  <option value="capacity_constraint">Capacity Constraint</option>
                  <option value="location_not_serviceable">Location Not Serviceable</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Details (Optional)
                </label>
                <textarea
                  value={rejectDetails}
                  onChange={(e) => setRejectDetails(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                  placeholder="Provide additional details..."
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowRejectModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={actionLoading}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium disabled:opacity-50"
              >
                {actionLoading ? 'Processing...' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
