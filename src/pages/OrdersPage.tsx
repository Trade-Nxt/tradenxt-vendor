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
      pending: 'bg-yellow-100 text-yellow-800',
      acknowledged: 'bg-blue-100 text-blue-800',
      accepted: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
      packing: 'bg-purple-100 text-purple-800',
      dispatched: 'bg-indigo-100 text-indigo-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-gray-100 text-gray-800'
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
        {status.replace('_', ' ').toUpperCase()}
      </span>
    );
  };

  const getSLABadge = (slaStatus: string) => {
    const styles: Record<string, { bg: string; icon: any }> = {
      on_time: { bg: 'bg-green-100 text-green-800', icon: CheckCircle },
      at_risk: { bg: 'bg-yellow-100 text-yellow-800', icon: Clock },
      breached: { bg: 'bg-red-100 text-red-800', icon: AlertCircle }
    };

    const config = styles[slaStatus] || styles.on_time;
    const Icon = config.icon;

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${config.bg}`}>
        <Icon size={12} />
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
    <div className="p-6">
      {NotificationBanner}
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
        <p className="text-gray-600 mt-1">Manage your assigned orders</p>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-yellow-500 text-yellow-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
                <span className="ml-2 px-2 py-0.5 rounded-full text-xs bg-gray-100">
                  {tab.count}
                </span>
              </button>
            ))}
          </nav>
        </div>

        {/* Filters */}
        <div className="p-4 flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by order number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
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
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-500"></div>
          <p className="mt-2 text-gray-600">Loading orders...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <Package size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No orders found</h3>
          <p className="text-gray-600">There are no orders matching your filters.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order._id}
              onClick={() => navigate(`/orders/${order._id}`)}
              className="bg-white rounded-lg shadow hover:shadow-md transition-shadow cursor-pointer p-6"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {order.vendorOrderNumber}
                    </h3>
                    {getStatusBadge(order.vendorStatus)}
                    {getSLABadge(order.slaStatus)}
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-4">
                    <div>
                      <p className="text-xs text-gray-500">Original Order</p>
                      <p className="text-sm font-medium text-gray-900">{order.orderId?.orderNumber}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Customer</p>
                      <p className="text-sm font-medium text-gray-900">{(order as any).orderId?.customerId?.companyName || '-'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Items</p>
                      <p className="text-sm font-medium text-gray-900">{order.items.length} items</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Total Amount</p>
                      <p className="text-sm font-medium text-gray-900">₹{order.totalAmount.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Assigned</p>
                      <p className="text-sm font-medium text-gray-900">
                        {format(new Date(order.assignedAt), 'MMM dd, yyyy')}
                      </p>
                    </div>
                  </div>

                  {/* SLA Timer */}
                  {order.vendorStatus === 'pending' && (
                    <div className="mt-4 flex items-center gap-2 text-sm">
                      <Clock size={16} className="text-yellow-600" />
                      <span className="text-gray-600">
                        Acknowledge within: <span className="font-medium text-yellow-600">
                          {getTimeRemaining(order.acknowledgmentDeadline)}
                        </span>
                      </span>
                    </div>
                  )}

                  {order.vendorStatus === 'acknowledged' && (
                    <div className="mt-4 flex items-center gap-2 text-sm">
                      <Clock size={16} className="text-blue-600" />
                      <span className="text-gray-600">
                        Accept/Reject within: <span className="font-medium text-blue-600">
                          {getTimeRemaining(order.acceptanceDeadline)}
                        </span>
                      </span>
                    </div>
                  )}

                  {order.expectedDeliveryDate && ['accepted', 'packing', 'dispatched'].includes(order.vendorStatus) && (
                    <div className="mt-4 flex items-center gap-2 text-sm">
                      <Clock size={16} className="text-green-600" />
                      <span className="text-gray-600">
                        Expected Delivery: <span className="font-medium text-green-600">
                          {format(new Date(order.expectedDeliveryDate), 'MMM dd, yyyy')}
                        </span>
                      </span>
                    </div>
                  )}
                </div>

                <div className="ml-4">
                  <button className="px-4 py-2 bg-yellow-500 text-black rounded-lg hover:bg-yellow-600 transition-colors font-medium">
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
