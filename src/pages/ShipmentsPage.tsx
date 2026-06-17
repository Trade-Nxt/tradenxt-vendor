import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Truck, MapPin, Calendar, AlertCircle, CheckCircle, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { useNotification } from '../hooks/useNotification';
import shipmentService from '../services/shipmentService';

interface Shipment {
  _id: string;
  shipmentNumber: string;
  trackingNumber: string;
  status: 'dispatched' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'failed' | 'returned';
  dispatchDate: string;
  expectedDeliveryDate: string;
  actualDeliveryDate?: string;
  currentLocation: {
    city: string;
    state: string;
    country: string;
  };
  courierPartner: string;
  isDelayed: boolean;
  vendorOrderId: {
    vendorOrderNumber: string;
  };
}

export default function ShipmentsPage() {
  const { notify, NotificationBanner } = useNotification();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchShipments();
  }, [activeTab, search]);

  const fetchShipments = async () => {
    try {
      setLoading(true);
      
      const filters: any = {};
      if (activeTab !== 'all') {
        filters.status = activeTab;
      }
      
      const response = await shipmentService.getShipments(filters);
      setShipments(response.data || []);
      
    } catch (error: any) {
      notify.error(error.response?.data?.error || 'Failed to fetch shipments');
      setShipments([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'dispatched':
        return <Truck className="text-blue-600" size={20} />;
      case 'in_transit':
        return <Truck className="text-violet-600" size={20} />;
      case 'out_for_delivery':
        return <MapPin className="text-orange-600" size={20} />;
      case 'delivered':
        return <CheckCircle className="text-green-600" size={20} />;
      case 'failed':
        return <AlertCircle className="text-red-600" size={20} />;
      default:
        return <Truck className="text-gray-600" size={20} />;
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      dispatched: 'bg-blue-100 text-blue-800',
      in_transit: 'bg-violet-100 text-violet-800',
      out_for_delivery: 'bg-orange-100 text-orange-800',
      delivered: 'bg-green-100 text-green-800',
      failed: 'bg-red-100 text-red-800',
      returned: 'bg-gray-100 text-gray-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const filteredShipments = activeTab === 'all' 
    ? shipments 
    : shipments.filter(s => s.status === activeTab);

  const tabs = [
    { id: 'all', label: 'All', count: shipments.length },
    { id: 'dispatched', label: 'Dispatched', count: shipments.filter(s => s.status === 'dispatched').length },
    { id: 'in_transit', label: 'In Transit', count: shipments.filter(s => s.status === 'in_transit').length },
    { id: 'out_for_delivery', label: 'Out for Delivery', count: shipments.filter(s => s.status === 'out_for_delivery').length },
    { id: 'delivered', label: 'Delivered', count: shipments.filter(s => s.status === 'delivered').length }
  ];

  return (
    <div className="p-6">
      {NotificationBanner}
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Truck size={28} />
          Shipments
        </h1>
        <p className="text-gray-600 mt-1">Track your shipments and deliveries</p>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-violet-500 text-violet-600'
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

        {/* Search */}
        <div className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by shipment or tracking number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Shipments List */}
      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500"></div>
          <p className="mt-2 text-gray-600">Loading shipments...</p>
        </div>
      ) : filteredShipments.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <Truck size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No shipments found</h3>
          <p className="text-gray-600">There are no shipments matching your filters.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredShipments.map((shipment) => (
            <div
              key={shipment._id}
              onClick={() => navigate(`/shipments/${shipment._id}`)}
              className="bg-white rounded-lg shadow hover:shadow-md transition-shadow cursor-pointer p-6"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    {getStatusIcon(shipment.status)}
                    <h3 className="text-lg font-semibold text-gray-900">
                      {shipment.shipmentNumber}
                    </h3>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(shipment.status)}`}>
                      {shipment.status.replace('_', ' ').toUpperCase()}
                    </span>
                    {shipment.isDelayed && (
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        DELAYED
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                    <div>
                      <p className="text-xs text-gray-500">Order</p>
                      <p className="text-sm font-medium text-gray-900">{shipment.vendorOrderId.vendorOrderNumber}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Tracking Number</p>
                      <p className="text-sm font-medium text-gray-900 font-mono">{shipment.trackingNumber}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Courier</p>
                      <p className="text-sm font-medium text-gray-900">{shipment.courierPartner}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Current Location</p>
                      <p className="text-sm font-medium text-gray-900">
                        {shipment.currentLocation.city}, {shipment.currentLocation.state}
                      </p>
                    </div>
                  </div>

                  {/* Dates */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4 pt-4 border-t border-gray-200">
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar size={16} className="text-gray-400" />
                      <div>
                        <p className="text-xs text-gray-500">Dispatched</p>
                        <p className="font-medium text-gray-900">
                          {format(new Date(shipment.dispatchDate), 'MMM dd, yyyy')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-sm">
                      <Clock size={16} className="text-gray-400" />
                      <div>
                        <p className="text-xs text-gray-500">Expected Delivery</p>
                        <p className="font-medium text-gray-900">
                          {format(new Date(shipment.expectedDeliveryDate), 'MMM dd, yyyy')}
                        </p>
                      </div>
                    </div>

                    {shipment.actualDeliveryDate && (
                      <div className="flex items-center gap-2 text-sm">
                        <CheckCircle size={16} className="text-green-600" />
                        <div>
                          <p className="text-xs text-gray-500">Delivered</p>
                          <p className="font-medium text-gray-900">
                            {format(new Date(shipment.actualDeliveryDate), 'MMM dd, yyyy')}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="ml-4">
                  <button className="px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors font-medium">
                    Track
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
