import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Clock, AlertCircle, CheckCircle, Package } from 'lucide-react';
import orderService from '../services/orderService';
import type { VendorOrder } from '../types/order';
import { format } from 'date-fns';
import { useNotification } from '../hooks/useNotification';

export default function OrdersPage() {
  const { notify, NotificationBanner } = useNotification();
  const [orders, setOrders] = useState<VendorOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchOrders();
  }, [activeTab, statusFilter, search]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const filters: any = {};
      
      if (activeTab !== 'all') {
        filters.status = activeTab;
      }
      
      if (statusFilter) {
        filters.slaStatus = statusFilter;
      }
      
      if (search) {
        filters.search = search;
      }

      const response = await orderService.getOrders(filters);
      setOrders(response.data);
    } catch (error: any) {
      notify.error(error.response?.data?.error || 'Failed to fetch orders');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-violet-100 text-violet-800',
      acknowledged: 'bg-blue-100 text-blue-800',
      accepted: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
      packing: 'bg-purple-100 text-purple-800',
      dispatched: 'bg-indigo-100 text-indigo-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-gray-100 text-gray-800'
    };

    return (
      <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
        {status.replace('_', ' ').toUpperCase()}
      </span>
    );
  };

  const getSLABadge = (slaStatus: string) => {
    const styles: Record<string, { bg: string; icon: any }> = {
      on_time: { bg: 'bg-green-100 text-green-800', icon: CheckCircle },
      at_risk: { bg: 'bg-violet-100 text-violet-800', icon: Clock },
      breached: { bg: 'bg-red-100 text-red-800', icon: AlertCircle }
    };

    const config = styles[slaStatus] || styles.on_time;
    const Icon = config.icon;

    return (
      <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium flex items-center gap-1 ${config.bg}`}>
        <Icon size={10} />
        {slaStatus.replace('_', ' ').toUpperCase()}
      </span>
    );
  };

  const getTimeRemaining = (deadline: string) => {
    const now = new Date();
    const deadlineDate = new Date(deadline);
    const diff = deadlineDate.getTime() - now.getTime();
    
    if (diff < 0) {
      return 'Overdue';
    }
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return `${days}d ${hours % 24}h`;
    }
    
    return `${hours}h ${minutes}m`;
  };

  const tabs = [
    { id: 'all', label: 'All Orders', count: orders.length },
    { id: 'pending', label: 'Pending', count: orders.filter(o => o.vendorStatus === 'pending').length },
    { id: 'acknowledged', label: 'Acknowledged', count: orders.filter(o => o.vendorStatus === 'acknowledged').length },
    { id: 'accepted', label: 'In Progress', count: orders.filter(o => ['accepted', 'packing', 'dispatched'].includes(o.vendorStatus)).length },
    { id: 'delivered', label: 'Completed', count: orders.filter(o => o.vendorStatus === 'delivered').length }
  ];

  return (
    <div className="p-4">
      {NotificationBanner}
      {/* Header */}
      <div className="mb-4">
        <h1 className="text-xl font-bold text-gray-900">Orders</h1>
        <p className="text-sm text-gray-600 mt-0.5">Manage your assigned orders</p>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow mb-4">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 text-xs font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-violet-500 text-violet-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
                <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] bg-gray-100">
                  {tab.count}
                </span>
              </button>
            ))}
          </nav>
        </div>

        {/* Filters */}
        <div className="p-3 flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Search by order number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent"
          >
            <option value="">All SLA Status</option>
            <option value="on_time">On Time</option>
            <option value="at_risk">At Risk</option>
            <option value="breached">Breached</option>
          </select>
        </div>
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500"></div>
          <p className="mt-2 text-gray-600">Loading orders...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <Package size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No orders found</h3>
          <p className="text-gray-600">There are no orders matching your filters.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <div
              key={order._id}
              onClick={() => navigate(`/orders/${order._id}`)}
              className="bg-white rounded-lg shadow hover:shadow-md transition-shadow cursor-pointer p-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1.5">
                    <h3 className="text-sm font-semibold text-gray-900">
                      {order.vendorOrderNumber}
                    </h3>
                    {getStatusBadge(order.vendorStatus)}
                    {getSLABadge(order.slaStatus)}
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-2.5">
                    <div>
                      <p className="text-[11px] text-gray-500">Original Order</p>
                      <p className="text-xs font-medium text-gray-900">{order.orderId?.orderNumber}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-gray-500">Customer</p>
                      <p className="text-xs font-medium text-gray-900">{(order as any).orderId?.customerId?.companyName || '-'}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-gray-500">Items</p>
                      <p className="text-xs font-medium text-gray-900">{order.items.length} items</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-gray-500">Total Amount</p>
                      <p className="text-xs font-medium text-gray-900">₹{order.totalAmount.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-gray-500">Assigned</p>
                      <p className="text-xs font-medium text-gray-900">
                        {format(new Date(order.assignedAt), 'MMM dd, yyyy')}
                      </p>
                    </div>
                  </div>

                  {/* SLA Timer */}
                  {order.vendorStatus === 'pending' && (
                    <div className="mt-2.5 flex items-center gap-1.5 text-xs">
                      <Clock size={14} className="text-violet-600" />
                      <span className="text-gray-600">
                        Acknowledge within: <span className="font-medium text-violet-600">
                          {getTimeRemaining(order.acknowledgmentDeadline)}
                        </span>
                      </span>
                    </div>
                  )}

                  {order.vendorStatus === 'acknowledged' && (
                    <div className="mt-2.5 flex items-center gap-1.5 text-xs">
                      <Clock size={14} className="text-blue-600" />
                      <span className="text-gray-600">
                        Accept/Reject within: <span className="font-medium text-blue-600">
                          {getTimeRemaining(order.acceptanceDeadline)}
                        </span>
                      </span>
                    </div>
                  )}

                  {order.expectedDeliveryDate && ['accepted', 'packing', 'dispatched'].includes(order.vendorStatus) && (
                    <div className="mt-2.5 flex items-center gap-1.5 text-xs">
                      <Clock size={14} className="text-green-600" />
                      <span className="text-gray-600">
                        Expected Delivery: <span className="font-medium text-green-600">
                          {format(new Date(order.expectedDeliveryDate), 'MMM dd, yyyy')}
                        </span>
                      </span>
                    </div>
                  )}
                </div>

                <div className="ml-3">
                  <button className="px-3 py-1.5 text-xs font-medium text-white rounded-lg" style={{ background: 'linear-gradient(135deg,#863bff,#7014ff)' }}>
                    View Details
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
