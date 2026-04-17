import api from './api';

const purchaseOrderService = {
  /**
   * List all POs for this vendor
   */
  getPurchaseOrders: async (filters?: { status?: string }) => {
    const response = await api.get('/vendor/purchase-orders', { params: filters });
    return response.data;
  },

  /**
   * Fetch full PO document for a vendor order
   */
  fetchPurchaseOrder: async (vendorOrderId: string) => {
    const response = await api.get(`/vendor/orders/${vendorOrderId}/purchase-order`);
    return response.data;
  }
};

export default purchaseOrderService;
