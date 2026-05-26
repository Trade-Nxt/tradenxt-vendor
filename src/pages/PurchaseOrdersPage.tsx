import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileCheck, Search, Eye, Package, CheckCircle, Truck, Archive } from 'lucide-react';
import { format } from 'date-fns';
import { useNotification } from '../hooks/useNotification';
import purchaseOrderService from '../services/purchaseOrderService';

interface POListItem {
  _id: string;
  poNumber: string;
  vendorOrderNumber: string;
  orderNumber: string;
  vendorStatus: string;
  totalAmount: number;
  itemCount: number;
  acceptedAt: string;
  expectedDeliveryDate?: string;
  deliveryAddress?: {
    branchName: string;
    city: string;
    state: string;
  };
}

const STATUS_CONFIG: Record<string, { label: string; bg: string; icon: any }> = {
  accepted:   { label: 'Accepted',   bg: 'bg-green-100 text-green-800',   icon: CheckCircle },
  packing:    { label: 'Packing',    bg: 'bg-purple-100 text-purple-800', icon: Package },
  dispatched: { label: 'Dispatched', bg: 'bg-indigo-100 text-indigo-800', icon: Truck },
  delivered:  { label: 'Delivered',  bg: 'bg-gray-100 text-gray-700',     icon: Archive },
};

export default function PurchaseOrdersPage() {
  const navigate = useNavigate();
  const { notify, NotificationBanner } = useNotification();
  const [pos, setPos] = useState<POListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    fetchPOs();
  }, [statusFilter]);

  const fetchPOs = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (statusFilter) params.status = statusFilter;
      const res = await purchaseOrderService.getPurchaseOrders(params);
      setPos(res.data || []);
    } catch (error: any) {
      notify.error(error.response?.data?.error || 'Failed to load purchase orders');
    } finally {
      setLoading(false);
    }
  };

  const filtered = search.trim()
    ? pos.filter(p =>
        p.poNumber.toLowerCase().includes(search.toLowerCase()) ||
        p.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
        p.deliveryAddress?.branchName?.toLowerCase().includes(search.toLowerCase())
      )
    : pos;

  const totalValue = pos.reduce((s, p) => s + (p.totalAmount || 0), 0);

  return (
    <div className="p-6">
      {NotificationBanner}
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <FileCheck size={28} />
          Purchase Orders
        </h1>
        <p className="text-gray-600 mt-1">All purchase orders issued to you</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total POs',    value: pos.length,                                                    bg: 'bg-blue-50',   text: 'text-blue-700'   },
          { label: 'Total Value',  value: `₹${totalValue.toLocaleString('en-IN')}`,                      bg: 'bg-yellow-50', text: 'text-yellow-700' },
          { label: 'In Progress',  value: pos.filter(p => ['accepted','packing','dispatched'].includes(p.vendorStatus)).length, bg: 'bg-purple-50', text: 'text-purple-700' },
          { label: 'Delivered',    value: pos.filter(p => p.vendorStatus === 'delivered').length,         bg: 'bg-green-50',  text: 'text-green-700'  },
        ].map((s, i) => (
          <div key={i} className={`${s.bg} rounded-lg p-4 border border-white shadow-sm`}>
            <p className="text-xs text-gray-500 mb-1">{s.label}</p>
            <p className={`text-xl font-bold ${s.text}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow mb-6">
        <div className="p-4 flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search by PO number, order number or branch..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent text-sm"
            />
          </div>
          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent text-sm"
          >
            <option value="">All Status</option>
            <option value="accepted">Accepted</option>
            <option value="packing">Packing</option>
            <option value="dispatched">Dispatched</option>
            <option value="delivered">Delivered</option>
          </select>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-500" />
          <p className="mt-2 text-gray-600">Loading purchase orders...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <FileCheck size={48} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No purchase orders found</h3>
          <p className="text-gray-500 text-sm">
            {pos.length === 0
              ? 'Purchase orders will appear here once you accept an order.'
              : 'No POs match your current filters.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {/* Table header */}
          <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-3 bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wide">
            <div className="col-span-2">PO Number</div>
            <div className="col-span-2">Order Ref</div>
            <div className="col-span-3">Deliver To</div>
            <div className="col-span-1 text-right">Items</div>
            <div className="col-span-2 text-right">Amount</div>
            <div className="col-span-1">Status</div>
            <div className="col-span-1 text-right">Action</div>
          </div>

          <div className="divide-y divide-gray-100">
            {filtered.map(po => {
              const cfg = STATUS_CONFIG[po.vendorStatus] || STATUS_CONFIG['accepted'];
              const Icon = cfg.icon;
              return (
                <div
                  key={po._id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-4 px-6 py-4 hover:bg-gray-50 transition-colors items-center"
                >
                  {/* PO Number */}
                  <div className="md:col-span-2">
                    <p className="font-bold text-gray-900 font-mono text-sm">{po.poNumber}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {po.acceptedAt ? format(new Date(po.acceptedAt), 'dd MMM yyyy') : '—'}
                    </p>
                  </div>

                  {/* Order Ref */}
                  <div className="md:col-span-2">
                    <p className="text-sm text-gray-700">{po.orderNumber}</p>
                    <p className="text-xs text-gray-400">{po.vendorOrderNumber}</p>
                  </div>

                  {/* Deliver To */}
                  <div className="md:col-span-3">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {po.deliveryAddress?.branchName || '—'}
                    </p>
                    {po.deliveryAddress?.city && (
                      <p className="text-xs text-gray-400">
                        {po.deliveryAddress.city}, {po.deliveryAddress.state}
                      </p>
                    )}
                  </div>

                  {/* Items */}
                  <div className="md:col-span-1 md:text-right">
                    <p className="text-sm text-gray-700">{po.itemCount}</p>
                  </div>

                  {/* Amount */}
                  <div className="md:col-span-2 md:text-right">
                    <p className="text-sm font-semibold text-gray-900">
                      ₹{po.totalAmount.toLocaleString('en-IN')}
                    </p>
                    {po.expectedDeliveryDate && (
                      <p className="text-xs text-gray-400">
                        Due {format(new Date(po.expectedDeliveryDate), 'dd MMM')}
                      </p>
                    )}
                  </div>

                  {/* Status */}
                  <div className="md:col-span-1">
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${cfg.bg}`}>
                      <Icon size={11} />
                      {cfg.label}
                    </span>
                  </div>

                  {/* Action */}
                  <div className="md:col-span-1 md:text-right">
                    <button
                      onClick={() => navigate(`/purchase-order/${po._id}`)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-yellow-500 text-black rounded-lg hover:bg-yellow-600 transition-colors text-xs font-medium"
                    >
                      <Eye size={13} />
                      View PO
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="px-6 py-3 bg-gray-50 border-t border-gray-100 text-xs text-gray-400">
            Showing {filtered.length} of {pos.length} purchase orders
          </div>
        </div>
      )}
    </div>
  );
}
