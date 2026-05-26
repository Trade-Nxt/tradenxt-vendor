import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Printer, Clock } from 'lucide-react';
import purchaseOrderService from '../services/purchaseOrderService';
import PODocument from '../components/purchase-order/PODocument';
import { useNotification } from '../hooks/useNotification';

export default function PurchaseOrderPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { notify, NotificationBanner } = useNotification();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [notReady, setNotReady] = useState(false);

  useEffect(() => {
    if (id) fetchPO();
  }, [id]);

  const fetchPO = async () => {
    try {
      setLoading(true);
      setNotReady(false);
      const res = await purchaseOrderService.fetchPurchaseOrder(id!);
      setData(res.data);
    } catch (error: any) {
      if (error.response?.status === 403) {
        setNotReady(true);
      } else {
        notify.error(error.response?.data?.error || 'Failed to load purchase order');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-500" />
          <p className="mt-2 text-gray-600">Loading purchase order...</p>
        </div>
      </div>
    );
  }

  if (notReady) {
    return (
      <div className="p-6">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium text-gray-700 mb-6"
        >
          <ArrowLeft size={18} />
          Back
        </button>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 bg-yellow-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Clock size={32} className="text-yellow-500" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Purchase Order Not Yet Available</h3>
          <p className="text-gray-600 max-w-sm mx-auto">
            The Purchase Order will be generated once you accept this order.
            Please acknowledge and accept the order to proceed.
          </p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <p className="text-gray-600 mb-4">Purchase order not available.</p>
          <button
            onClick={() => navigate(-1)}
            className="px-4 py-2 bg-yellow-500 text-black rounded-lg hover:bg-yellow-600 transition-colors font-medium"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {NotificationBanner}
      {/* Action bar — hidden on print */}
      <div className="po-no-print flex items-center justify-between mb-6">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium text-gray-700"
        >
          <ArrowLeft size={18} />
          Back
        </button>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 px-4 py-2 bg-yellow-500 text-black rounded-lg hover:bg-yellow-600 transition-colors font-medium"
        >
          <Printer size={18} />
          Download / Print
        </button>
      </div>

      {/* PO Document */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <PODocument data={data} />
      </div>
    </div>
  );
}
