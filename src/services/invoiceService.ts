import api from './api';

const invoiceService = {
  /**
   * Get all vendor invoices with filters
   */
  getInvoices: async (filters?: { status?: string }) => {
    const response = await api.get('/vendor/invoices', { params: filters });
    return response.data;
  },

  /**
   * Get single invoice details
   */
  getInvoiceById: async (id: string) => {
    const response = await api.get(`/vendor/invoices/${id}`);
    return response.data;
  }
};

export default invoiceService;
