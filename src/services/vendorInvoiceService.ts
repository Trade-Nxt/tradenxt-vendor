import api from './api';

const vendorInvoiceService = {
  createInvoice: async (vendorOrderId: string, data: { paymentTerms: string; notes: string }) => {
    const response = await api.post(`/vendor/orders/${vendorOrderId}/invoice`, data);
    return response.data;
  },

  getInvoices: async (filters?: { status?: string }) => {
    const response = await api.get('/vendor/invoices', { params: filters });
    return response.data;
  },

  uploadSupplierInvoice: async (invoiceId: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    const response = await api.post(`/bill-parser/parse-and-attach/${invoiceId}`, form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  }
};

export default vendorInvoiceService;
