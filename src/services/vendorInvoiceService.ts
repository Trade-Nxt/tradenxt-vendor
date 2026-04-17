import api from './api';

const vendorInvoiceService = {
  /**
   * Create an invoice for a vendor order (dispatched or delivered)
   */
  createInvoice: async (vendorOrderId: string, data: { paymentTerms: string; notes: string }) => {
    const response = await api.post(`/vendor/orders/${vendorOrderId}/invoice`, data);
    return response.data;
  },

  /**
   * Get all invoices for this vendor
   */
  getInvoices: async (filters?: { status?: string }) => {
    const response = await api.get('/vendor/invoices', { params: filters });
    return response.data;
  }
};

export default vendorInvoiceService;
