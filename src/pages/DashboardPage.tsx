import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Clock, CheckCircle, TrendingUp, AlertCircle, Truck } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import orderService from '../services/orderService';
import type { DashboardStats } from '../types/order';

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, ordersRes] = await Promise.allSettled([
        orderService.getDashboardStats(),
        orderService.getOrders({ limit: 5 })
      ]);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);
      if (ordersRes.status === 'fulfilled') setRecentOrders(ordersRes.value.data || []);
    } catch (error: any) {
      console.error('Dashboard load error:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCount = (statusCounts: any[], status: string) => {
    return statusCounts?.find((s: any) => s._id === status)?.count || 0;
  };

  const totalOrders = stats?.orderStats?.statusCounts?.reduce((sum: number, s: any) => sum + s.count, 0) || 0;
  const pendingOrders = stats ? getCount(stats.orderStats.statusCounts, 'pending') + getCount(stats.orderStats.statusCounts, 'acknowledged') : 0;
  const inProgressOrders = stats ? getCount(stats.orderStats.statusCounts, 'accepted') + getCount(stats.orderStats.statusCounts, 'packing') + getCount(stats.orderStats.statusCounts, 'dispatched') : 0;
  const completedOrders = stats ? getCount(stats.orderStats.statusCounts, 'delivered') : 0;

  const statCards = [
    { title: 'Total Orders', value: totalOrders, icon: Package, textColor: 'text-blue-600', bgColor: 'bg-blue-50' },
    { title: 'Pending Action', value: pendingOrders, icon: Clock, textColor: 'text-violet-600', bgColor: 'bg-violet-50', urgent: true },
    { title: 'In Progress', value: inProgressOrders, icon: Truck, textColor: 'text-purple-600', bgColor: 'bg-purple-50' },
    { title: 'Completed', value: completedOrders, icon: CheckCircle, textColor: 'text-green-600', bgColor: 'bg-green-50' },
  ];

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-violet-100 text-violet-800',
      acknowledged: 'bg-blue-100 text-blue-800',
      accepted: 'bg-green-100 text-green-800',
      packing: 'bg-purple-100 text-purple-800',
      dispatched: 'bg-indigo-100 text-indigo-800',
      delivered: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
    };
    return styles[status] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Welcome Header */}
      <div className="rounded-xl p-5 shadow-lg" style={{ background: 'linear-gradient(135deg, hsl(255,60%,14%) 0%, hsl(267,65%,18%) 100%)', border: '1px solid rgba(134,59,255,0.2)' }}>
        <h1 className="text-2xl font-bold mb-1" style={{ color: 'rgba(255,255,255,0.92)' }}>
          Welcome back, {user?.firstName || 'Vendor'}! 👋
        </h1>
        <p className="text-base" style={{ color: 'rgba(196,160,255,0.6)' }}>
          Here's what's happening with your orders today
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <div
            key={index}
            className={`bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow duration-200 ${stat.urgent ? 'ring-2 ring-violet-500' : ''}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-600 mb-0.5">{stat.title}</p>
                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
              </div>
              <div className={`${stat.bgColor} p-3 rounded-xl`}>
                <stat.icon className={`w-6 h-6 ${stat.textColor}`} />
              </div>
            </div>
            {stat.urgent && pendingOrders > 0 && (
              <div className="mt-3 flex items-center gap-1.5 text-xs text-violet-600 font-medium">
                <AlertCircle className="w-3.5 h-3.5" />
                Requires immediate attention
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-600 mb-0.5">On-Time Delivery</p>
              <p className="text-3xl font-bold text-gray-900">{stats?.performance?.onTimeDeliveryRate?.toFixed(1) || 0}%</p>
            </div>
            <div className="bg-green-50 p-3 rounded-xl">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-600 mb-0.5">Average Rating</p>
              <p className="text-3xl font-bold text-gray-900">{stats?.performance?.averageRating?.toFixed(1) || 0}/5.0</p>
            </div>
            <div className="bg-violet-50 p-3 rounded-xl">
              <TrendingUp className="w-6 h-6 text-violet-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <h2 className="text-lg font-bold text-gray-900 mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            onClick={() => navigate('/orders')}
            className="px-3 py-3 rounded-lg font-medium transition-all duration-200 text-left flex items-center gap-2.5 text-sm"
            style={{ background: 'linear-gradient(135deg, #863bff, #7014ff)', color: '#fff', boxShadow: '0 4px 14px rgba(134,59,255,0.3)' }}
          >
            <Package className="w-4 h-4" />
            <span>View Pending Orders</span>
          </button>
          <button
            onClick={() => navigate('/shipments')}
            className="px-3 py-3 bg-gray-900 text-white rounded-lg font-medium hover:bg-gray-800 transition-all duration-200 text-left flex items-center gap-2.5 text-sm"
          >
            <Truck className="w-4 h-4" />
            <span>Update Shipment</span>
          </button>
          <button
            onClick={() => navigate('/performance')}
            className="px-3 py-3 rounded-lg font-medium transition-all duration-200 text-left flex items-center gap-2.5 text-sm"
            style={{ border: '1.5px solid rgba(134,59,255,0.5)', color: '#a066ff', background: 'rgba(134,59,255,0.07)' }}
          >
            <TrendingUp className="w-4 h-4" />
            <span>View Performance</span>
          </button>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <h2 className="text-lg font-bold text-gray-900 mb-3">Recent Orders</h2>
        {recentOrders.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No orders yet</p>
        ) : (
          <div className="space-y-3">
            {recentOrders.map((order: any) => (
              <div
                key={order._id}
                onClick={() => navigate(`/orders/${order._id}`)}
                className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors"
              >
                <div className="w-10 h-10 bg-violet-600 rounded-full flex items-center justify-center">
                  <Package className="w-5 h-5 text-black" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{order.vendorOrderNumber}</p>
                  <p className="text-sm text-gray-600">
                    {order.orderId?.orderNumber} • {order.items?.length || 0} items • ₹{order.totalAmount?.toLocaleString()}
                  </p>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(order.vendorStatus)}`}>
                  {order.vendorStatus?.replace('_', ' ').toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
