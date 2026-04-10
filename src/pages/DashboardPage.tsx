import { useEffect, useState } from 'react';
import { Package, Clock, CheckCircle, TrendingUp, AlertCircle, Truck } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const [stats, setStats] = useState({
    totalOrders: 0,
    pendingOrders: 0,
    inProgressOrders: 0,
    completedOrders: 0,
    onTimeDeliveryRate: 0,
    averageRating: 0,
  });

  useEffect(() => {
    // TODO: Fetch real stats from API
    setStats({
      totalOrders: 156,
      pendingOrders: 8,
      inProgressOrders: 12,
      completedOrders: 136,
      onTimeDeliveryRate: 94.5,
      averageRating: 4.7,
    });
  }, []);

  const statCards = [
    {
      title: 'Total Orders',
      value: stats.totalOrders,
      icon: Package,
      color: 'bg-blue-500',
      textColor: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Pending Action',
      value: stats.pendingOrders,
      icon: Clock,
      color: 'bg-yellow',
      textColor: 'text-yellow-dark',
      bgColor: 'bg-yellow-50',
      urgent: true,
    },
    {
      title: 'In Progress',
      value: stats.inProgressOrders,
      icon: Truck,
      color: 'bg-purple-500',
      textColor: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
    {
      title: 'Completed',
      value: stats.completedOrders,
      icon: CheckCircle,
      color: 'bg-green-500',
      textColor: 'text-green-600',
      bgColor: 'bg-green-50',
    },
  ];

  const performanceCards = [
    {
      title: 'On-Time Delivery',
      value: `${stats.onTimeDeliveryRate}%`,
      icon: TrendingUp,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: 'Average Rating',
      value: `${stats.averageRating}/5.0`,
      icon: TrendingUp,
      color: 'text-yellow-dark',
      bgColor: 'bg-yellow-50',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-yellow to-yellow-dark rounded-2xl p-8 text-black shadow-lg">
        <h1 className="text-3xl font-bold mb-2">
          Welcome back, {user?.firstName || 'Vendor'}! 👋
        </h1>
        <p className="text-black/80 text-lg">
          Here's what's happening with your orders today
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <div
            key={index}
            className={`bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow duration-200 ${stat.urgent ? 'ring-2 ring-yellow-500' : ''}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">{stat.title}</p>
                <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
              </div>
              <div className={`${stat.bgColor} p-4 rounded-xl`}>
                <stat.icon className={`w-8 h-8 ${stat.textColor}`} />
              </div>
            </div>
            {stat.urgent && (
              <div className="mt-4 flex items-center gap-2 text-sm text-yellow-dark font-medium">
                <AlertCircle className="w-4 h-4" />
                Requires immediate attention
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {performanceCards.map((metric, index) => (
          <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">{metric.title}</p>
                <p className="text-4xl font-bold text-gray-900">{metric.value}</p>
              </div>
              <div className={`${metric.bgColor} p-4 rounded-xl`}>
                <metric.icon className={`w-8 h-8 ${metric.color}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="px-4 py-4 bg-yellow-500 text-black rounded-lg font-medium hover:bg-yellow-600 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-offset-2 transition-all duration-200 text-left flex items-center gap-3">
            <Package className="w-5 h-5" />
            <span>View Pending Orders</span>
          </button>
          <button className="px-4 py-4 bg-gray-900 text-white rounded-lg font-medium hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-700 focus:ring-offset-2 transition-all duration-200 text-left flex items-center gap-3">
            <Truck className="w-5 h-5" />
            <span>Update Shipment</span>
          </button>
          <button className="px-4 py-4 border-2 border-yellow-500 text-yellow-600 rounded-lg font-medium hover:bg-yellow-500 hover:text-black focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-offset-2 transition-all duration-200 text-left flex items-center gap-3">
            <TrendingUp className="w-5 h-5" />
            <span>View Performance</span>
          </button>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Activity</h2>
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <div key={item} className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
              <div className="w-10 h-10 bg-yellow rounded-full flex items-center justify-center">
                <Package className="w-5 h-5 text-black" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-gray-900">Order #ORD-2024-{1000 + item} accepted</p>
                <p className="text-sm text-gray-600">2 hours ago</p>
              </div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">Completed</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
