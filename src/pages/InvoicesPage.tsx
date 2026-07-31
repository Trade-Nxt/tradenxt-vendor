import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, FileText, Eye, CheckCircle, Clock, AlertCircle, Plus, ChevronUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
import { useNotification } from '../hooks/useNotification';
import invoiceService from '../services/invoiceService';
import orderService from '../services/orderService';
import vendorInvoiceService from '../services/vendorInvoiceService';
import procuraiLogo from '../assets/procurai-logo.png';

interface Invoice {
  _id: string;
  invoiceNumber: string;
  vendorOrderId: {
    vendorOrderNumber: string;
    _id: string;
  };
  amount: number;
  taxAmount: number;
  totalAmount: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'settled' | 'cancelled';
  issueDate: string;
  dueDate: string;
  paidDate?: string;
  paidAt?: string;
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
    taxRate: number;
    amount: number;
  }>;
  paymentTerms: string;
  notes?: string;
}

export default function InvoicesPage() {
  const navigate = useNavigate();
  const { notify, NotificationBanner } = useNotification();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  // Create invoice section state
  const [showCreateSection, setShowCreateSection] = useState(false);
  const [eligibleOrders, setEligibleOrders] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [paymentTerms, setPaymentTerms] = useState('Net 30');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchInvoices();
    setPage(1);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [activeTab]);

  const fetchInvoices = async () => {
    try {
      setLoading(true);

      const response = await invoiceService.getInvoices({});
      const raw: any[] = response.data || [];
      const normalized = raw.map(inv => ({
        ...inv,
        issueDate:   inv.issueDate   || inv.invoiceDate  || inv.createdAt,
        taxAmount:   inv.taxAmount   ?? inv.totals?.gstTotal ?? 0,
        totalAmount: inv.totalAmount ?? inv.totals?.grandTotal ?? inv.amount ?? 0,
        vendorOrderId: inv.vendorOrderId || { vendorOrderNumber: inv.orderId?.orderNumber || 'N/A', _id: null },
      }));
      setInvoices(normalized);
    } catch (error: any) {
      notify.error(error.response?.data?.error || 'Failed to fetch invoices');
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchEligibleOrders = async () => {
    try {
      setOrdersLoading(true);
      const [dispatched, delivered] = await Promise.all([
        orderService.getOrders({ status: 'dispatched' }),
        orderService.getOrders({ status: 'delivered' }),
      ]);
      setEligibleOrders([...(dispatched.data || []), ...(delivered.data || [])]);
    } catch {
      notify.error('Failed to load orders');
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleToggleCreate = () => {
    const next = !showCreateSection;
    setShowCreateSection(next);
    if (next && eligibleOrders.length === 0) fetchEligibleOrders();
  };

  const handleCreateInvoice = async () => {
    if (!selectedOrder) { notify.error('Please select an order'); return; }
    setSubmitting(true);
    try {
      await vendorInvoiceService.createInvoice(selectedOrder._id, { paymentTerms, notes });
      notify.success('Invoice created and sent to dashboard!');
      setShowCreateSection(false);
      setSelectedOrder(null);
      setNotes('');
      setOrderSearch('');
      fetchInvoices();
    } catch (error: any) {
      const msg = error.response?.data?.error || 'Failed to create invoice';
      if (error.response?.status === 400 && error.response?.data?.invoiceId) {
        notify.error('Invoice already exists for this order');
      } else {
        notify.error(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const filteredOrders = orderSearch.trim()
    ? eligibleOrders.filter(o =>
        o.vendorOrderNumber?.toLowerCase().includes(orderSearch.toLowerCase()) ||
        o.orderId?.orderNumber?.toLowerCase().includes(orderSearch.toLowerCase())
      )
    : eligibleOrders;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid':
      case 'settled': return <CheckCircle className="text-green-600" size={20} />;
      case 'sent': return <Clock className="text-blue-600" size={20} />;
      case 'overdue': return <AlertCircle className="text-red-600" size={20} />;
      default: return <FileText className="text-gray-600" size={20} />;
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      draft: 'bg-gray-100 text-gray-800',
      sent: 'bg-blue-100 text-blue-800',
      paid: 'bg-gray-100 text-gray-800',
      overdue: 'bg-red-100 text-red-800',
      settled: 'bg-green-100 text-green-800',
      cancelled: 'bg-gray-100 text-gray-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      sent: 'SENT',
      overdue: 'OVERDUE',
      settled: 'SETTLED',
      cancelled: 'CANCELLED',
    };
    return labels[status] || status.toUpperCase();
  };

  const filteredInvoices = activeTab === 'all'
    ? invoices
    : invoices.filter(inv => inv.status === activeTab);

  const searchedInvoices = search
    ? filteredInvoices.filter(inv =>
        inv.invoiceNumber?.toLowerCase().includes(search.toLowerCase()) ||
        inv.vendorOrderId?.vendorOrderNumber?.toLowerCase().includes(search.toLowerCase())
      )
    : filteredInvoices;

  const totalPages = Math.ceil(searchedInvoices.length / PAGE_SIZE);
  const pagedInvoices = searchedInvoices.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const tabs = [
    { id: 'all', label: 'All', count: invoices.length },
    { id: 'sent', label: 'Sent', count: invoices.filter(i => i.status === 'sent').length },
    { id: 'overdue', label: 'Overdue', count: invoices.filter(i => i.status === 'overdue').length },
    { id: 'settled', label: 'Settled', count: invoices.filter(i => i.status === 'settled').length },
  ];

  const totalCount = invoices.length;
  const settledCount = invoices.filter(i => i.status === 'settled').length;
  const pendingCount = invoices.filter(i => ['sent', 'overdue'].includes(i.status)).length;

  return (
    <div className="p-6">
      {NotificationBanner}
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <FileText size={28} />
            Invoices
          </h1>
          <p className="text-gray-600 mt-1">Manage your invoices and payments</p>
        </div>
        <button
          onClick={handleToggleCreate}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors font-medium text-sm ${
            showCreateSection
              ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              : 'bg-violet-600 text-white hover:bg-violet-700'
          }`}
        >
          {showCreateSection ? <ChevronUp size={18} /> : <Plus size={18} />}
          {showCreateSection ? 'Hide' : 'Create Invoice'}
        </button>
      </div>

      {/* ── CREATE INVOICE SECTION (collapsible) ── */}
      {showCreateSection && (
        <div className="mb-6 bg-white rounded-lg shadow border border-violet-200">
          <div className="p-4 border-b border-gray-100 bg-violet-50 rounded-t-lg">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <FileText size={20} />
              Create Invoice
            </h2>
            <p className="text-sm text-gray-600 mt-0.5">Select a dispatched or delivered order to invoice</p>
          </div>

          <div className="p-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Order Selection */}
              <div className="lg:col-span-2">
                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="text"
                    placeholder="Search by order number..."
                    value={orderSearch}
                    onChange={e => setOrderSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent text-sm"
                  />
                </div>

                {ordersLoading ? (
                  <div className="text-center py-6">
                    <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-violet-500" />
                    <p className="mt-2 text-sm text-gray-500">Loading orders...</p>
                  </div>
                ) : filteredOrders.length === 0 ? (
                  <div className="text-center py-6">
                    <AlertCircle size={28} className="mx-auto text-gray-300 mb-2" />
                    <p className="text-gray-500 text-sm">
                      {eligibleOrders.length === 0
                        ? 'No dispatched or delivered orders available for invoicing.'
                        : 'No orders match your search.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {filteredOrders.map(order => {
                      const isSelected = selectedOrder?._id === order._id;
                      return (
                        <div
                          key={order._id}
                          onClick={() => setSelectedOrder(isSelected ? null : order)}
                          className={`flex items-center justify-between p-3 rounded-lg border-2 cursor-pointer transition-all ${
                            isSelected
                              ? 'border-violet-500 bg-violet-50'
                              : 'border-gray-200 hover:border-gray-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 ${
                              isSelected ? 'border-violet-500 bg-violet-500' : 'border-gray-300'
                            }`}>
                              {isSelected && <div className="w-2 h-2 bg-white rounded-full m-auto mt-0.5" />}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900 text-sm">{order.vendorOrderNumber}</p>
                              <p className="text-xs text-gray-500">
                                {order.orderId?.orderNumber} · {order.items?.length || 0} items
                              </p>
                            </div>
                          </div>
                          <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                            order.vendorStatus === 'delivered'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-indigo-100 text-indigo-800'
                          }`}>
                            {order.vendorStatus?.toUpperCase()}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Invoice Details */}
              <div>
                {selectedOrder ? (
                  <div className="bg-violet-50 border border-violet-200 rounded-lg p-3 mb-3">
                    <p className="text-xs text-violet-700 font-semibold uppercase tracking-wide mb-1">Selected Order</p>
                    <p className="font-bold text-gray-900 text-sm">{selectedOrder.vendorOrderNumber}</p>
                    <p className="text-xs text-gray-600">{selectedOrder.items?.length || 0} items</p>
                  </div>
                ) : (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-3 text-center">
                    <p className="text-xs text-gray-400">No order selected</p>
                  </div>
                )}

                <div className="mb-3">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Payment Terms</label>
                  <select
                    value={paymentTerms}
                    onChange={e => setPaymentTerms(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent text-sm"
                  >
                    {['Net 15', 'Net 30', 'Net 45', 'Net 60'].map(t => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div className="mb-3">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Notes <span className="text-gray-400 font-normal">(optional)</span>
                  </label>
                  <textarea
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    rows={2}
                    placeholder="Add any notes for the admin..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent text-sm resize-none"
                  />
                </div>

                <button
                  onClick={handleCreateInvoice}
                  disabled={!selectedOrder || submitting}
                  className="w-full px-4 py-2.5 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
                >
                  <FileText size={16} />
                  {submitting ? 'Creating...' : 'Create & Send Invoice'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Total Invoices</p>
            <FileText className="text-blue-600" size={20} />
          </div>
          <p className="text-3xl font-bold text-gray-900">{totalCount}</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Settled</p>
            <CheckCircle className="text-green-600" size={20} />
          </div>
          <p className="text-3xl font-bold text-green-600">{settledCount}</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Pending</p>
            <Clock className="text-violet-600" size={20} />
          </div>
          <p className="text-3xl font-bold text-violet-600">{pendingCount}</p>
        </div>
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
              placeholder="Search by invoice or order number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Invoices List */}
      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500"></div>
          <p className="mt-2 text-gray-600">Loading invoices...</p>
        </div>
      ) : searchedInvoices.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <FileText size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No invoices found</h3>
          <p className="text-gray-600">
            {invoices.length === 0
              ? 'Invoices will appear here once orders are completed.'
              : 'There are no invoices matching your filters.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {pagedInvoices.map((invoice) => (
            <div
              key={invoice._id}
              className="bg-white rounded-lg shadow hover:shadow-md transition-shadow p-6"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <img src={procuraiLogo} alt="ProcurAI" className="h-7 w-auto object-contain" />
                    <div className="w-px h-5 bg-gray-200" />
                    {getStatusIcon(invoice.status)}
                    <h3 className="text-lg font-semibold text-gray-900">
                      {invoice.invoiceNumber}
                    </h3>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(invoice.status)}`}>
                      {getStatusLabel(invoice.status)}
                    </span>
                    {(invoice as any).isVendorInvoice && (
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                        Vendor Invoice
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
                    <div>
                      <p className="text-xs text-gray-500">Order Number</p>
                      <p className="text-sm font-medium text-gray-900">
                        {invoice.vendorOrderId.vendorOrderNumber}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Issue Date</p>
                      <p className="text-sm font-medium text-gray-900">
                        {format(new Date(invoice.issueDate), 'MMM dd, yyyy')}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Due Date</p>
                      <p className="text-sm font-medium text-gray-900">
                        {format(new Date(invoice.dueDate), 'MMM dd, yyyy')}
                      </p>
                    </div>
                  </div>

                  {(invoice.paidDate || (invoice as any).paidAt) && (
                    <div className="flex items-center gap-2 text-sm mt-4 pt-4 border-t border-gray-200">
                      <CheckCircle size={16} className="text-green-600" />
                      <div>
                        <p className="text-xs text-gray-500">{invoice.status === 'settled' ? 'Settled Date' : 'Paid Date'}</p>
                        <p className="font-medium text-gray-900">
                          {format(new Date((invoice.paidDate || (invoice as any).paidAt)!), 'MMM dd, yyyy')}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="mt-4 text-sm text-gray-600">
                    <span className="font-medium">Payment Terms:</span> {invoice.paymentTerms}
                  </div>
                </div>

                <div className="ml-4 flex flex-col gap-2">
                  <button
                    onClick={() => navigate(`/invoices/${invoice._id}`)}
                    className="px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors font-medium flex items-center gap-2"
                  >
                    <Eye size={16} />
                    View
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6 bg-white rounded-lg shadow px-4 py-3">
          <p className="text-sm text-gray-600">
            Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, searchedInvoices.length)} of {searchedInvoices.length}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft size={18} />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(n => n === 1 || n === totalPages || Math.abs(n - page) <= 1)
              .reduce<(number | '...')[]>((acc, n, i, arr) => {
                if (i > 0 && n - (arr[i - 1] as number) > 1) acc.push('...');
                acc.push(n);
                return acc;
              }, [])
              .map((n, i) => n === '...' ? (
                <span key={`ellipsis-${i}`} className="px-2 text-gray-400 text-sm">...</span>
              ) : (
                <button
                  key={n}
                  onClick={() => setPage(n as number)}
                  className={`w-8 h-8 rounded-lg text-sm font-medium ${
                    page === n ? 'bg-violet-600 text-white' : 'hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  {n}
                </button>
              ))}
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-1.5 rounded-lg hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
