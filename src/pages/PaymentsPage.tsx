import { useState, useEffect } from 'react';
import { IndianRupee, Clock, CheckCircle, AlertCircle, FileText } from 'lucide-react';
import api from '../services/api';
import { format } from 'date-fns';
import { useNotification } from '../hooks/useNotification';

interface Payment {
  _id: string;
  invoiceNumber: string;
  vendorOrderNumber: string;
  orderNumber: string;
  amount: number;
  gstTotal: number;
  grandTotal: number;
  status: string;
  invoiceDate: string;
  dueDate: string;
  paidAt: string | null;
  paymentTerms: string;
}

export default function PaymentsPage() {
  const { notify, NotificationBanner } = useNotification();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    fetchPayments();
  }, [statusFilter]);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/vendor/payments', { params });
      setPayments(res.data?.data || []);
    } catch {
      notify.error('Failed to load payments');
    } finally {
      setLoading(false);
    }
  };

  const totals = payments.reduce(
    (acc, p) => {
      acc.total += p.grandTotal || 0;
      if (p.status === 'paid') acc.paid += p.grandTotal || 0;
      else if (p.status === 'overdue') acc.overdue += p.grandTotal || 0;
      else acc.pending += p.grandTotal || 0;
      return acc;
    },
    { total: 0, paid: 0, pending: 0, overdue: 0 }
  );

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      draft: 'bg-gray-100 text-gray-700',
      sent: 'bg-blue-100 text-blue-800',
      paid: 'bg-green-100 text-green-800',
      overdue: 'bg-red-100 text-red-800',
      cancelled: 'bg-gray-100 text-gray-500',
    };
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] || 'bg-gray-100 text-gray-600'}`}>
        {status.toUpperCase()}
      </span>
    );
  };

  const isOverdue = (dueDate: string, status: string) => {
    return status !== 'paid' && status !== 'cancelled' && new Date(dueDate) < new Date();
  };

  return (
    <div className="p-6 space-y-6">
      {NotificationBanner}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Payments</h1>
        <p className="text-gray-600 mt-1">Track your invoice payments and settlements</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Invoiced', value: totals.total, icon: FileText, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Paid', value: totals.paid, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Pending', value: totals.pending, icon: Clock, color: 'text-violet-600', bg: 'bg-violet-50' },
          { label: 'Overdue', value: totals.overdue, icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-50' },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 flex items-center gap-3">
            <div className={`${s.bg} p-2.5 rounded-lg`}>
              <s.icon className={`w-5 h-5 ${s.color}`} />
            </div>
            <div>
              <p className="text-xs text-gray-500">{s.label}</p>
              <p className="text-lg font-bold text-gray-900">₹{s.value.toLocaleString()}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent"
        >
          <option value="">All Status</option>
          <option value="sent">Pending</option>
          <option value="paid">Paid</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      {/* Payments Table */}
      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500" />
          <p className="mt-2 text-gray-600">Loading payments...</p>
        </div>
      ) : payments.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
          <IndianRupee className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No payments found</h3>
          <p className="text-gray-600">Payment records will appear here once invoices are generated.</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {['Invoice #', 'Vendor Order', 'Amount', 'GST', 'Total', 'Invoice Date', 'Due Date', 'Terms', 'Status'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {payments.map((p) => (
                  <tr key={p._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{p.invoiceNumber}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{p.vendorOrderNumber || '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">₹{p.amount?.toLocaleString()}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">₹{p.gstTotal?.toLocaleString() || '0'}</td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">₹{p.grandTotal?.toLocaleString()}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {p.invoiceDate ? format(new Date(p.invoiceDate), 'dd MMM yyyy') : '—'}
                    </td>
                    <td className={`px-4 py-3 text-sm ${isOverdue(p.dueDate, p.status) ? 'text-red-600 font-medium' : 'text-gray-700'}`}>
                      {p.dueDate ? format(new Date(p.dueDate), 'dd MMM yyyy') : '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{p.paymentTerms}</td>
                    <td className="px-4 py-3">{getStatusBadge(isOverdue(p.dueDate, p.status) ? 'overdue' : p.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
