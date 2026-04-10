import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, FileText, Download, Eye, Calendar, DollarSign, CheckCircle, Clock, AlertCircle, IndianRupee } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import invoiceService from '../services/invoiceService';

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
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  issueDate: string;
  dueDate: string;
  paidDate?: string;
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
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchInvoices();
  }, [activeTab, search]);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      
      const filters: any = {};
      if (activeTab !== 'all') {
        filters.status = activeTab;
      }
      
      const response = await invoiceService.getInvoices(filters);
      setInvoices(response.data || []);
      
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to fetch invoices');
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="text-green-600" size={20} />;
      case 'sent':
        return <Clock className="text-blue-600" size={20} />;
      case 'overdue':
        return <AlertCircle className="text-red-600" size={20} />;
      case 'draft':
        return <FileText className="text-gray-600" size={20} />;
      default:
        return <FileText className="text-gray-600" size={20} />;
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      draft: 'bg-gray-100 text-gray-800',
      sent: 'bg-blue-100 text-blue-800',
      paid: 'bg-green-100 text-green-800',
      overdue: 'bg-red-100 text-red-800',
      cancelled: 'bg-gray-100 text-gray-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const filteredInvoices = activeTab === 'all' 
    ? invoices 
    : invoices.filter(inv => inv.status === activeTab);

  const searchedInvoices = search
    ? filteredInvoices.filter(inv =>
        inv.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
        inv.vendorOrderId.vendorOrderNumber.toLowerCase().includes(search.toLowerCase())
      )
    : filteredInvoices;

  const tabs = [
    { id: 'all', label: 'All', count: invoices.length },
    { id: 'draft', label: 'Draft', count: invoices.filter(i => i.status === 'draft').length },
    { id: 'sent', label: 'Sent', count: invoices.filter(i => i.status === 'sent').length },
    { id: 'paid', label: 'Paid', count: invoices.filter(i => i.status === 'paid').length },
    { id: 'overdue', label: 'Overdue', count: invoices.filter(i => i.status === 'overdue').length }
  ];

  const totalAmount = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const paidAmount = invoices.filter(i => i.status === 'paid').reduce((sum, inv) => sum + inv.totalAmount, 0);
  const pendingAmount = invoices.filter(i => ['sent', 'overdue'].includes(i.status)).reduce((sum, inv) => sum + inv.totalAmount, 0);

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <FileText size={28} />
          Invoices
        </h1>
        <p className="text-gray-600 mt-1">Manage your invoices and payments</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Total Invoiced</p>
            <IndianRupee className="text-blue-600" size={20} />
          </div>
          <p className="text-3xl font-bold text-gray-900">₹{totalAmount.toLocaleString()}</p>
          <p className="text-xs text-gray-500 mt-2">{invoices.length} invoices</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Paid Amount</p>
            <CheckCircle className="text-green-600" size={20} />
          </div>
          <p className="text-3xl font-bold text-green-600">₹{paidAmount.toLocaleString()}</p>
          <p className="text-xs text-gray-500 mt-2">
            {invoices.filter(i => i.status === 'paid').length} paid
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-gray-600">Pending Amount</p>
            <Clock className="text-yellow-600" size={20} />
          </div>
          <p className="text-3xl font-bold text-yellow-600">₹{pendingAmount.toLocaleString()}</p>
          <p className="text-xs text-gray-500 mt-2">
            {invoices.filter(i => ['sent', 'overdue'].includes(i.status)).length} pending
          </p>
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
                    ? 'border-yellow-500 text-yellow-600'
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
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Invoices List */}
      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-500"></div>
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
          {searchedInvoices.map((invoice) => (
            <div
              key={invoice._id}
              className="bg-white rounded-lg shadow hover:shadow-md transition-shadow p-6"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    {getStatusIcon(invoice.status)}
                    <h3 className="text-lg font-semibold text-gray-900">
                      {invoice.invoiceNumber}
                    </h3>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(invoice.status)}`}>
                      {invoice.status.toUpperCase()}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                    <div>
                      <p className="text-xs text-gray-500">Order Number</p>
                      <p className="text-sm font-medium text-gray-900">
                        {invoice.vendorOrderId.vendorOrderNumber}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Amount</p>
                      <p className="text-sm font-medium text-gray-900">
                        ₹{invoice.amount.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Tax</p>
                      <p className="text-sm font-medium text-gray-900">
                        ₹{invoice.taxAmount.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Total Amount</p>
                      <p className="text-sm font-medium text-gray-900 text-lg">
                        ₹{invoice.totalAmount.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {/* Dates */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4 pt-4 border-t border-gray-200">
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar size={16} className="text-gray-400" />
                      <div>
                        <p className="text-xs text-gray-500">Issue Date</p>
                        <p className="font-medium text-gray-900">
                          {format(new Date(invoice.issueDate), 'MMM dd, yyyy')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-sm">
                      <Clock size={16} className="text-gray-400" />
                      <div>
                        <p className="text-xs text-gray-500">Due Date</p>
                        <p className="font-medium text-gray-900">
                          {format(new Date(invoice.dueDate), 'MMM dd, yyyy')}
                        </p>
                      </div>
                    </div>

                    {invoice.paidDate && (
                      <div className="flex items-center gap-2 text-sm">
                        <CheckCircle size={16} className="text-green-600" />
                        <div>
                          <p className="text-xs text-gray-500">Paid Date</p>
                          <p className="font-medium text-gray-900">
                            {format(new Date(invoice.paidDate), 'MMM dd, yyyy')}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Payment Terms */}
                  <div className="mt-4 text-sm text-gray-600">
                    <span className="font-medium">Payment Terms:</span> {invoice.paymentTerms}
                  </div>
                </div>

                <div className="ml-4 flex flex-col gap-2">
                  <button className="px-4 py-2 bg-yellow-500 text-black rounded-lg hover:bg-yellow-600 transition-colors font-medium flex items-center gap-2">
                    <Eye size={16} />
                    View
                  </button>
                  <button className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium flex items-center gap-2">
                    <Download size={16} />
                    Download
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
