import api from './api';
import type { VendorOrder, OrderFilters } from '../types/order';

const orderService = {
  /**
   * Get all vendor orders with filters
   */
  getOrders: async (filters?: OrderFilters) => {
    const response = await api.get('/vendor/orders', { params: filters });
    return response.data;
  },

  /**
   * Get single order details
   */
  getOrderById: async (id: string) => {
    const response = await api.get(`/vendor/orders/${id}`);
    return response.data;
  },

  /**
   * Acknowledge order
   */
  acknowledgeOrder: async (id: string) => {
    const response = await api.post(`/vendor/orders/${id}/acknowledge`);
    return response.data;
  },

  /**
   * Accept order with expected delivery date
   */
  acceptOrder: async (id: string, expectedDeliveryDate: string, notes?: string) => {
    const response = await api.post(`/vendor/orders/${id}/accept`, {
      expectedDeliveryDate,
      notes
    });
    return response.data;
  },

  /**
   * Reject order with reason
   */
  rejectOrder: async (id: string, reason: string, details?: string) => {
    const response = await api.post(`/vendor/orders/${id}/reject`, {
      reason,
      details
    });
    return response.data;
  },

  /**
   * Update order status
   */
  updateStatus: async (id: string, status: string, notes?: string) => {
    const response = await api.put(`/vendor/orders/${id}/status`, {
      status,
      notes
    });
    return response.data;
  },

  /**
   * Upload document
   */
  uploadDocument: async (id: string, file: File, type: string) => {
    const formData = new FormData();
    formData.append('document', file);
    formData.append('type', type);

    const response = await api.post(`/vendor/orders/${id}/documents`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

  /**
   * Upload delivery proof image
   */
  uploadDeliveryProof: async (id: string, file: File) => {
    const formData = new FormData();
    formData.append('image', file);
    const response = await api.post(`/vendor/orders/${id}/delivery-proof`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  /**
   * Get dashboard statistics
   */
  getDashboardStats: async () => {
    const response = await api.get('/vendor/dashboard-stats');
    return response.data;
  },

  /**
   * Get vendor profile
   */
  getProfile: async () => {
    const response = await api.get('/vendor/profile');
    return response.data;
  },

  /**
   * Get performance metrics
   */
  getPerformance: async () => {
    const response = await api.get('/vendor/performance-metrics');
    return response.data;
  }
};


export default orderService;
