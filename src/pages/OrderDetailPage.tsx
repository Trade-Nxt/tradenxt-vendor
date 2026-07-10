import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, FileText, AlertCircle, CheckCircle, Clock, Camera, Upload, FileCheck, Package, ChevronRight } from 'lucide-react';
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

  useEffect(() => { fetchOrderDetails(); }, [id]);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      const response = await orderService.getOrderById(id!);
      setOrder(response.data);
      const hasPOD = response.data?.documents?.some((d: any) => d.type === 'pod');
      setDeliveryProofUploaded(!!hasPOD);
    } catch (error: any) {
      notify.error(error.response?.data?.error || 'Failed to fetch order details');
      navigate('/orders');
    } finally { setLoading(false); }
  };

  const handleAcknowledge = async () => {
    try { setActionLoading(true); await orderService.acknowledgeOrder(id!); notify.success('Order acknowledged successfully'); fetchOrderDetails(); }
    catch (error: any) { notify.error(error.response?.data?.error || 'Failed to acknowledge order'); }
    finally { setActionLoading(false); }
  };

  const handleAccept = async () => {
    if (!expectedDate) { notify.error('Please select expected delivery date'); return; }
    try { setActionLoading(true); await orderService.acceptOrder(id!, expectedDate, acceptNotes); notify.success('Order accepted successfully'); setShowAcceptModal(false); fetchOrderDetails(); }
    catch (error: any) { notify.error(error.response?.data?.error || 'Failed to accept order'); }
    finally { setActionLoading(false); }
  };

  const handleReject = async () => {
    if (!rejectReason) { notify.error('Please select rejection reason'); return; }
    try { setActionLoading(true); await orderService.rejectOrder(id!, rejectReason, rejectDetails); notify.success('Order rejected successfully'); setShowRejectModal(false); navigate('/orders'); }
    catch (error: any) { notify.error(error.response?.data?.error || 'Failed to reject order'); }
    finally { setActionLoading(false); }
  };

  const handleStatusUpdate = async (newStatus: string) => {
    try { setActionLoading(true); await orderService.updateStatus(id!, newStatus); notify.success(`Order marked as ${newStatus}`); fetchOrderDetails(); }
    catch (error: any) { notify.error(error.response?.data?.error || 'Failed to update status'); }
    finally { setActionLoading(false); }
  };

  const handleDeliveryProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try { setUploadingProof(true); await orderService.uploadDeliveryProof(id!, file); notify.success('Delivery proof uploaded successfully'); setDeliveryProofUploaded(true); fetchOrderDetails(); }
    catch (error: any) { notify.error(error.response?.data?.error || 'Failed to upload delivery proof'); }
    finally { setUploadingProof(false); }
  };

  const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const docType = (e.target as any).dataset.type;
    try { setUploadingDoc(true); await orderService.uploadDocument(id!, file, docType); notify.success('Document uploaded successfully'); fetchOrderDetails(); }
    catch (error: any) { notify.error(error.response?.data?.error || 'Failed to upload document'); }
    finally { setUploadingDoc(false); }
  };

  if (loading) return (
    <div className="flex items-center justify-center py-32">
      <div className="text-center">
        <div className="w-10 h-10 border-[3px] border-violet-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-gray-500">Loading order…</p>
      </div>
    </div>
  );

  if (!order) return (
    <div className="text-center py-20">
      <p className="font-semibold text-gray-700 mb-3">Order not found</p>
      <button onClick={() => navigate('/orders')} className="px-4 py-2 text-white rounded-lg" style={{ background: 'linear-gradient(135deg,#863bff,#7014ff)' }}>Back to Orders</button>
    </div>
  );

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-amber-50 text-amber-700 border border-amber-200',
      acknowledged: 'bg-blue-50 text-blue-700 border border-blue-200',
      accepted: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      rejected: 'bg-red-50 text-red-700 border border-red-200',
      packing: 'bg-purple-50 text-purple-700 border border-purple-200',
      dispatched: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
      delivered: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      cancelled: 'bg-gray-100 text-gray-600 border border-gray-200'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getSLABadge = (slaStatus: string) => {
    if (slaStatus === 'on_time') return <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200"><CheckCircle size={12} />On Time</span>;
    if (slaStatus === 'at_risk') return <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200"><Clock size={12} />At Risk</span>;
    return <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200"><AlertCircle size={12} />Breached</span>;
  };

  return (
    <div className="space-y-6 p-6">
      {NotificationBanner}

      {/* Breadcrumb + Header */}
      <div>
        <div className="flex items-center gap-2 text-xs text-gray-400 mb-3">
          <button onClick={() => navigate('/orders')} className="hover:text-gray-600 transition-colors">Orders</button>
          <ChevronRight className="w-3 h-3" />
          <span className="text-gray-600 font-medium">{order.vendorOrderNumber}</span>
        </div>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/orders')} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
              <ArrowLeft size={20} className="text-gray-500" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{order.vendorOrderNumber}</h1>
              <p className="text-sm text-gray-500">Ref: {order.orderId?.orderNumber}</p>
            </div>
            <span className={`inline-flex items-center text-xs font-semibold px-3 py-1 rounded-full ${getStatusColor(order.vendorStatus)}`}>
              {order.vendorStatus.replace('_', ' ').toUpperCase()}
            </span>
            {getSLABadge(order.slaStatus)}
          </div>
          <button
            onClick={() => navigate(`/purchase-order/${id}`)}
            disabled={['pending', 'acknowledged'].includes(order.vendorStatus)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${['pending', 'acknowledged'].includes(order.vendorStatus) ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-gray-900 text-white hover:bg-gray-800'}`}
          >
            <FileCheck size={16} /> Purchase Order
          </button>
        </div>
      </div>

      {/* Single Card Layout */}
      <div className="card bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">

        {/* Order Timeline */}
        <div className="px-6 py-5 border-b border-gray-100">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Order Tracking</p>
          <div className="flex items-center gap-3 overflow-x-auto pb-1">
            {order.timeline.map((event, index) => (
              <div key={index} className="flex items-center gap-3 flex-shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 bg-violet-500 rounded-full" />
                  <div>
                    <p className="text-xs font-semibold text-gray-800 capitalize whitespace-nowrap">{event.status.replace('_', ' ')}</p>
                    <p className="text-[10px] text-gray-400">{format(new Date(event.timestamp), 'dd MMM, hh:mm a')}</p>
                  </div>
                </div>
                {index < order.timeline.length - 1 && <div className="w-8 h-[2px] bg-gray-200" />}
              </div>
            ))}
          </div>
        </div>

        {/* SLA & Key Dates */}
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm">
            <div>
              <span className="text-xs text-gray-400">Assigned</span>
              <p className="font-medium text-gray-900">{format(new Date(order.assignedAt), 'dd MMM yyyy')}</p>
            </div>
            {order.acceptedAt && (
              <div>
                <span className="text-xs text-gray-400">Accepted</span>
                <p className="font-medium text-gray-900">{format(new Date(order.acceptedAt), 'dd MMM yyyy')}</p>
              </div>
            )}
            {order.expectedDeliveryDate && (
              <div>
                <span className="text-xs text-gray-400">Deliver By</span>
                <p className="font-medium text-gray-900">{format(new Date(order.expectedDeliveryDate), 'dd MMM yyyy')}</p>
              </div>
            )}
            {order.vendorStatus === 'pending' && (
              <div>
                <span className="text-xs text-gray-400">Acknowledge By</span>
                <p className="font-medium text-amber-700">{format(new Date(order.acknowledgmentDeadline), 'dd MMM, hh:mm a')}</p>
              </div>
            )}
            {order.vendorStatus === 'acknowledged' && (
              <div>
                <span className="text-xs text-gray-400">Accept/Reject By</span>
                <p className="font-medium text-amber-700">{format(new Date(order.acceptanceDeadline), 'dd MMM, hh:mm a')}</p>
              </div>
            )}
          </div>
        </div>

        {/* Order Items */}
        <div className="px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-2 mb-4">
            <Package className="w-4 h-4 text-gray-400" />
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Items</p>
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{order.items.length}</span>
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                {['Product', 'SKU', 'Qty', 'Unit Price', 'Total'].map((h, i) => (
                  <th key={h} className={`pb-2 text-[11px] font-semibold text-gray-400 uppercase tracking-widest ${i === 0 ? 'text-left' : 'text-right'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => (
                <tr key={index} className="border-b border-gray-50 last:border-0">
                  <td className="py-3 text-sm font-medium text-gray-900">{item.productName}</td>
                  <td className="py-3 text-sm text-gray-500 text-right">{item.sku}</td>
                  <td className="py-3 text-sm text-gray-700 text-right">{item.quantity} {item.unit}</td>
                  <td className="py-3 text-sm text-gray-700 text-right">₹{item.unitPrice.toLocaleString()}</td>
                  <td className="py-3 text-sm font-bold text-gray-900 text-right">₹{item.totalPrice.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex justify-end pt-3 border-t border-gray-100 mt-2">
            <div className="text-right">
              <p className="text-xs text-gray-400">Total Amount</p>
              <p className="text-xl font-bold text-gray-900">₹{order.totalAmount.toLocaleString()}</p>
            </div>
          </div>
        </div>

        {/* Delivery Address — only address, no client info */}
        <div className="px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-2 mb-3">
            <MapPin className="w-4 h-4 text-gray-400" />
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Deliver To</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            {order.deliveryAddress.addressLine1 && <p className="text-sm text-gray-900">{order.deliveryAddress.addressLine1}</p>}
            {order.deliveryAddress.addressLine2 && <p className="text-sm text-gray-900">{order.deliveryAddress.addressLine2}</p>}
            <p className="text-sm text-gray-900">
              {order.deliveryAddress.city}{order.deliveryAddress.state ? `, ${order.deliveryAddress.state}` : ''}
              {order.deliveryAddress.pincode ? ` – ${order.deliveryAddress.pincode}` : ''}
            </p>
            {(order.deliveryAddress as any).country && <p className="text-sm text-gray-500">{(order.deliveryAddress as any).country}</p>}
          </div>
        </div>

        {/* Documents */}
        {(order.documents.length > 0 || ['accepted', 'packing', 'dispatched', 'delivered'].includes(order.vendorStatus)) && (
          <div className="px-6 py-5 border-b border-gray-100">
            <div className="flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-gray-400" />
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Documents</p>
            </div>
            {order.documents.length > 0 && (
              <div className="space-y-2 mb-4">
                {order.documents.map((doc, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{doc.fileName}</p>
                      <p className="text-xs text-gray-500">{doc.type.replace('_', ' ').toUpperCase()} • {format(new Date(doc.uploadedAt), 'MMM dd, yyyy')}</p>
                    </div>
                    <a href={doc.filePath} target="_blank" rel="noopener noreferrer" className="px-3 py-1 text-xs font-medium text-white rounded-lg" style={{ background: 'linear-gradient(135deg,#863bff,#7014ff)' }}>View</a>
                  </div>
                ))}
              </div>
            )}
            {['accepted', 'packing', 'dispatched', 'delivered'].includes(order.vendorStatus) && (
              <div className="grid grid-cols-2 gap-3">
                {['vendor_invoice', 'grn'].map((docType) => (
                  <label key={docType} className="relative">
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleDocumentUpload} data-type={docType} disabled={uploadingDoc} className="hidden" />
                    <button onClick={(e) => (e.currentTarget.parentElement?.querySelector('input') as HTMLInputElement)?.click()} disabled={uploadingDoc} className="w-full px-3 py-2 text-xs font-medium border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50">
                      {uploadingDoc ? 'Uploading...' : `Upload ${docType.replace('_', ' ').toUpperCase()}`}
                    </button>
                  </label>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="px-6 py-5">
          <div className="flex flex-wrap items-center gap-3">
            {order.vendorStatus === 'pending' && (
              <button onClick={handleAcknowledge} disabled={actionLoading} className="px-5 py-2.5 text-white rounded-lg font-medium text-sm disabled:opacity-50" style={{ background: 'linear-gradient(135deg,#863bff,#7014ff)' }}>
                {actionLoading ? 'Processing...' : 'Acknowledge Order'}
              </button>
            )}

            {order.vendorStatus === 'acknowledged' && (
              <>
                <button onClick={() => setShowAcceptModal(true)} className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium text-sm transition-colors">Accept Order</button>
                <button onClick={() => setShowRejectModal(true)} className="px-5 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg font-medium text-sm transition-colors">Reject Order</button>
              </>
            )}

            {(order.vendorStatus === 'accepted' || order.vendorStatus === 'packing') && (
              <button onClick={() => handleStatusUpdate('dispatched')} disabled={actionLoading} className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium text-sm transition-colors disabled:opacity-50">
                {actionLoading ? 'Processing...' : 'Mark as Shipped'}
              </button>
            )}

            {order.vendorStatus === 'dispatched' && (
              <div className="flex items-center gap-3 w-full flex-wrap">
                {!deliveryProofUploaded ? (
                  <div className="flex items-center gap-3 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                    <Camera size={16} className="text-orange-600 flex-shrink-0" />
                    <p className="text-xs text-orange-700">Upload delivery proof to mark as delivered</p>
                    <label className="relative flex-shrink-0">
                      <input type="file" accept="image/*" onChange={handleDeliveryProofUpload} disabled={uploadingProof} className="hidden" />
                      <button onClick={(e) => (e.currentTarget.parentElement?.querySelector('input') as HTMLInputElement)?.click()} disabled={uploadingProof} className="px-3 py-1.5 bg-orange-500 text-white rounded-lg text-xs font-medium hover:bg-orange-600 disabled:opacity-50 flex items-center gap-1">
                        <Upload size={12} /> {uploadingProof ? 'Uploading...' : 'Upload'}
                      </button>
                    </label>
                  </div>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
                    <CheckCircle size={12} /> Proof uploaded
                  </span>
                )}
                <button onClick={() => handleStatusUpdate('delivered')} disabled={actionLoading || !deliveryProofUploaded} className={`px-5 py-2.5 rounded-lg font-medium text-sm transition-colors disabled:opacity-50 ${deliveryProofUploaded ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}>
                  {actionLoading ? 'Processing...' : 'Mark as Delivered'}
                </button>
              </div>
            )}

            {order.vendorStatus === 'delivered' && (
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-lg">
                <CheckCircle size={16} /> Order Delivered
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Accept Modal */}
      {showAcceptModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Accept Order</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Expected Delivery Date *</label>
                <input type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-400 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes (Optional)</label>
                <textarea value={acceptNotes} onChange={(e) => setAcceptNotes(e.target.value)} rows={3} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-400 outline-none resize-none" placeholder="Add any notes..." />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowAcceptModal(false)} className="flex-1 px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 font-medium text-sm">Cancel</button>
              <button onClick={handleAccept} disabled={actionLoading} className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 font-medium text-sm disabled:opacity-50">{actionLoading ? 'Processing...' : 'Accept'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Reject Order</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Rejection Reason *</label>
                <select value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-400 outline-none">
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
                <label className="block text-sm font-medium text-gray-700 mb-1">Details (Optional)</label>
                <textarea value={rejectDetails} onChange={(e) => setRejectDetails(e.target.value)} rows={3} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-violet-400 outline-none resize-none" placeholder="Provide additional details..." />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowRejectModal(false)} className="flex-1 px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 font-medium text-sm">Cancel</button>
              <button onClick={handleReject} disabled={actionLoading} className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium text-sm disabled:opacity-50">{actionLoading ? 'Processing...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
