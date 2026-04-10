import api from './api';

const shipmentService = {
  /**
   * Get all vendor shipments with filters
   */
  getShipments: async (filters?: { status?: string }) => {
    const response = await api.get('/vendor/shipments', { params: filters });
    return response.data;
  },

  /**
   * Get single shipment details
   */
  getShipmentById: async (id: string) => {
    const response = await api.get(`/vendor/shipments/${id}`);
    return response.data;
  },

  /**
   * Get shipment tracking
   */
  getTracking: async (trackingNumber: string) => {
    const response = await api.get(`/vendor/shipments/track/${trackingNumber}`);
    return response.data;
  }
};

export default shipmentService;
