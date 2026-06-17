import { useState, useEffect } from 'react';
import { TrendingUp, Award, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import orderService from '../services/orderService';
import { useNotification } from '../hooks/useNotification';

interface PerformanceData {
  performance: {
    totalOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    averageRating: number;
    onTimeDeliveryRate: number;
  };
  detailedMetrics: {
    totalOrders: number;
    avgAcknowledgmentTime: number;
    avgAcceptanceTime: number;
    avgFulfillmentTime: number;
    onTimeDeliveries: number;
  };
}

export default function PerformancePage() {
  const { notify, NotificationBanner } = useNotification();
  const [data, setData] = useState<PerformanceData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPerformance();
  }, []);

  const fetchPerformance = async () => {
    try {
      setLoading(true);
      const response = await orderService.getPerformance();
      setData(response.data);
    } catch (error: any) {
      notify.error(error.response?.data?.error || 'Failed to fetch performance data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500"></div>
          <p className="mt-2 text-gray-600">Loading performance data...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <p className="text-gray-600">No performance data available</p>
        </div>
      </div>
    );
  }

  const perf = data.performance;
  const metrics = data.detailedMetrics;

  const getRatingColor = (rating: number) => {
    if (rating >= 4.5) return 'text-green-600';
    if (rating >= 3.5) return 'text-violet-600';
    return 'text-red-600';
  };

  const getOTDColor = (rate: number) => {
    if (rate >= 95) return 'text-green-600';
    if (rate >= 85) return 'text-violet-600';
    return 'text-red-600';
  };

  return (
    <div className="p-6">
      {NotificationBanner}
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Performance Metrics</h1>
        <p className="text-gray-600 mt-1">Track your vendor performance and metrics</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Rating */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Average Rating</p>
            <Award className={`${getRatingColor(perf.averageRating)}`} size={20} />
          </div>
          <p className={`text-3xl font-bold ${getRatingColor(perf.averageRating)}`}>
            {perf.averageRating.toFixed(1)}
          </p>
          <p className="text-xs text-gray-500 mt-2">Out of 5.0</p>
        </div>

        {/* On-Time Delivery */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">On-Time Delivery</p>
            <CheckCircle className={`${getOTDColor(perf.onTimeDeliveryRate)}`} size={20} />
          </div>
          <p className={`text-3xl font-bold ${getOTDColor(perf.onTimeDeliveryRate)}`}>
            {perf.onTimeDeliveryRate.toFixed(1)}%
          </p>
          <p className="text-xs text-gray-500 mt-2">Delivery Rate</p>
        </div>

        {/* Total Orders */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Total Orders</p>
            <TrendingUp className="text-blue-600" size={20} />
          </div>
          <p className="text-3xl font-bold text-gray-900">{perf.totalOrders}</p>
          <p className="text-xs text-gray-500 mt-2">All time</p>
        </div>

        {/* Completed Orders */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Completed Orders</p>
            <CheckCircle className="text-green-600" size={20} />
          </div>
          <p className="text-3xl font-bold text-gray-900">{perf.completedOrders}</p>
          <p className="text-xs text-gray-500 mt-2">
            {perf.totalOrders > 0 ? ((perf.completedOrders / perf.totalOrders) * 100).toFixed(0) : 0}% completion
          </p>
        </div>
      </div>

      {/* Detailed Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Time Metrics */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Clock size={20} />
            Response Times
          </h2>
          
          <div className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <p className="text-sm text-gray-600">Avg Acknowledgment Time</p>
                <p className="text-sm font-medium text-gray-900">
                  {metrics.avgAcknowledgmentTime ? `${Math.round(metrics.avgAcknowledgmentTime)} min` : 'N/A'}
                </p>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-violet-500 h-2 rounded-full"
                  style={{
                    width: `${Math.min((metrics.avgAcknowledgmentTime || 0) / 120 * 100, 100)}%`
                  }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">Target: 120 minutes</p>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <p className="text-sm text-gray-600">Avg Acceptance Time</p>
                <p className="text-sm font-medium text-gray-900">
                  {metrics.avgAcceptanceTime ? `${Math.round(metrics.avgAcceptanceTime)} min` : 'N/A'}
                </p>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full"
                  style={{
                    width: `${Math.min((metrics.avgAcceptanceTime || 0) / 240 * 100, 100)}%`
                  }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">Target: 240 minutes</p>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <p className="text-sm text-gray-600">Avg Fulfillment Time</p>
                <p className="text-sm font-medium text-gray-900">
                  {metrics.avgFulfillmentTime ? `${Math.round(metrics.avgFulfillmentTime)} days` : 'N/A'}
                </p>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-green-500 h-2 rounded-full"
                  style={{
                    width: `${Math.min((metrics.avgFulfillmentTime || 0) / 14 * 100, 100)}%`
                  }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">Target: 14 days</p>
            </div>
          </div>
        </div>

        {/* Order Statistics */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp size={20} />
            Order Statistics
          </h2>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <div>
                <p className="text-sm text-gray-600">On-Time Deliveries</p>
                <p className="text-lg font-semibold text-gray-900">{metrics.onTimeDeliveries || 0}</p>
              </div>
              <CheckCircle className="text-green-600" size={24} />
            </div>

            <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
              <div>
                <p className="text-sm text-gray-600">Cancelled Orders</p>
                <p className="text-lg font-semibold text-gray-900">{perf.cancelledOrders}</p>
              </div>
              <AlertCircle className="text-red-600" size={24} />
            </div>

            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
              <div>
                <p className="text-sm text-gray-600">Pending Orders</p>
                <p className="text-lg font-semibold text-gray-900">
                  {perf.totalOrders - perf.completedOrders - perf.cancelledOrders}
                </p>
              </div>
              <Clock className="text-blue-600" size={24} />
            </div>
          </div>
        </div>
      </div>

      {/* Performance Tips */}
      <div className="mt-6 bg-violet-50 border border-violet-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-3">Performance Tips</h3>
        <ul className="space-y-2 text-sm text-gray-700">
          <li className="flex items-start gap-2">
            <span className="text-violet-600 font-bold">•</span>
            <span>Acknowledge orders within 2 hours to maintain good SLA compliance</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-violet-600 font-bold">•</span>
            <span>Accept or reject orders within 4 hours of acknowledgment</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-violet-600 font-bold">•</span>
            <span>Maintain on-time delivery rate above 95% for better ratings</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-violet-600 font-bold">•</span>
            <span>Upload all required documents promptly to avoid delays</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
