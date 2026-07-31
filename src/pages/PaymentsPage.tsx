import { useState, useEffect } from 'react';
import { Clock, CheckCircle, AlertCircle, FileText, Wallet, ArrowDownToLine } from 'lucide-react';
import api from '../services/api';
import { format } from 'date-fns';
import { useNotification } from '../hooks/useNotification';
import { useNavigate } from 'react-router-dom';

type Tab = 'settlements' | 'invoices';

export default function PaymentsPage() {
  const { notify, NotificationBanner } = useNotification();
  const [tab, setTab] = useState<Tab>('settlements');
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/wallet/vendor/my').then(r => setWalletBalance(r.data.data?.wallet?.balance || 0)).catch(() => {});
  }, []);

  return (
    <div className="p-6 space-y-6">
      {NotificationBanner}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Payments & Settlements</h1>
        <p className="text-gray-600 mt-1">Track your settlements from TradeNXT and invoice history.</p>
      </div>

      {/* Wallet Balance Card */}
      {walletBalance !== null && (
        <div onClick={() => navigate('/wallet')} className="cursor-pointer hover:ring-2 hover:ring-violet-300 rounded-lg transition-all">
          <div className="bg-gradient-to-r from-violet-600 to-purple-700 rounded-lg p-4 text-white flex items-center justify-between">
            <div>
              <p className="text-violet-200 text-xs font-medium">Escrow Wallet</p>
              <p className="text-2xl font-bold">₹{walletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
            </div>
            <Wallet className="w-8 h-8 text-white/60" />
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-6">
          <button onClick={() => setTab('settlements')} className={`pb-3 text-sm font-medium border-b-2 transition-colors ${tab === 'settlements' ? 'border-violet-600 text-violet-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            Settlements
          </button>
          <button onClick={() => setTab('invoices')} className={`pb-3 text-sm font-medium border-b-2 transition-colors ${tab === 'invoices' ? 'border-violet-600 text-violet-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            Invoices (Legacy)
          </button>
        </nav>
      </div>

      {tab === 'settlements' && <SettlementsTab notify={notify} />}
      {tab === 'invoices' && <InvoicesTab notify={notify} />}
    </div>
  );
}

// ─── Settlements Tab (New Model) ──────────────────────────────────────────────

function SettlementsTab({ notify }: { notify: any }) {
  const [payments, setPayments] = useState<any[]>([]);
  const [stats, setStats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => { fetchPayments() }, [filter]);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const params: any = { limit: 200 };
      if (filter) params.status = filter;
      const res = await api.get('/payments/my-settlements', { params });
      setPayments(res.data.data || []);
      setStats(res.data.stats || []);
    } catch {
      notify.error('Failed to load settlements');
    }
    setLoading(false);
  };

  const getStat = (status: string) => stats.find((s: any) => s._id === status) || { total: 0, count: 0 };
  const totalSettled = getStat('settled').total;
  const totalPending = getStat('pending').total + getStat('delivery_confirmed').total;

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Settled', value: totalSettled, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Pending Settlement', value: totalPending, icon: Clock, color: 'text-violet-600', bg: 'bg-violet-50' },
          { label: 'Delivery Confirmed', value: getStat('delivery_confirmed').total, icon: ArrowDownToLine, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'On Hold', value: getStat('on_hold').total, icon: AlertCircle, color: 'text-amber-600', bg: 'bg-amber-50' },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 flex items-center gap-3">
            <div className={`${s.bg} p-2.5 rounded-lg`}><s.icon className={`w-5 h-5 ${s.color}`} /></div>
            <div>
              <p className="text-xs text-gray-500">{s.label}</p>
              <p className="text-lg font-bold text-gray-900">₹{(s.value || 0).toLocaleString()}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <select value={filter} onChange={e => setFilter(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500">
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="delivery_confirmed">Delivery Confirmed</option>
          <option value="settled">Settled</option>
          <option value="on_hold">On Hold</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500" />
        </div>
      ) : payments.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
          <Wallet className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No settlements yet</h3>
          <p className="text-gray-600">Settlement records will appear here once orders are delivered and confirmed.</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {['Order', 'Your Price', 'Platform Fee', 'Net Payable', 'Settlement Date', 'Settlement ID', 'Status'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {payments.map(p => (
                  <tr key={p._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{p.orderId?.orderNumber || p.vendorOrderId?.vendorOrderNumber || '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">₹{p.vendorPrice?.toLocaleString()}</td>
                    <td className="px-4 py-3 text-sm text-amber-600">-₹{p.platformFeeAmount?.toLocaleString()} ({p.platformFeePercent}%)</td>
                    <td className="px-4 py-3 text-sm font-bold text-gray-900">₹{p.netPayable?.toLocaleString()}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {p.settlementDate ? format(new Date(p.settlementDate), 'dd MMM yyyy') : '—'}
                    </td>
                    <td className="px-4 py-3 text-sm font-mono text-gray-500">{p.settlementNumber || '—'}</td>
                    <td className="px-4 py-3"><SettlementBadge status={p.status} /></td>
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

// ─── Invoices Tab (Legacy) ────────────────────────────────────────────────────

function InvoicesTab({ notify }: { notify: any }) {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => { fetchPayments() }, [statusFilter]);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/vendor/payments', { params });
      setPayments(res.data?.data || []);
    } catch {
      notify.error('Failed to load invoices');
    }
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500">
          <option value="">All Status</option>
          <option value="sent">Pending</option>
          <option value="paid">Paid</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500" />
        </div>
      ) : payments.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600">No invoices found.</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  {['Invoice #', 'Vendor Order', 'Amount', 'GST', 'Total', 'Date', 'Due', 'Status'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {payments.map(p => (
                  <tr key={p._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{p.invoiceNumber}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{p.vendorOrderNumber || '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">₹{p.amount?.toLocaleString()}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">₹{p.gstTotal?.toLocaleString() || '0'}</td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">₹{p.grandTotal?.toLocaleString()}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{p.invoiceDate ? format(new Date(p.invoiceDate), 'dd MMM') : '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{p.dueDate ? format(new Date(p.dueDate), 'dd MMM') : '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${p.status === 'paid' ? 'bg-green-100 text-green-800' : p.status === 'overdue' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'}`}>
                        {p.status?.toUpperCase()}
                      </span>
                    </td>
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

function SettlementBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending: 'bg-gray-100 text-gray-700',
    delivery_confirmed: 'bg-blue-100 text-blue-800',
    settled: 'bg-green-100 text-green-800',
    on_hold: 'bg-amber-100 text-amber-800',
  };
  const labels: Record<string, string> = { pending: 'PENDING', delivery_confirmed: 'CONFIRMED', settled: 'SETTLED', on_hold: 'ON HOLD' };
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] || 'bg-gray-100 text-gray-600'}`}>{labels[status] || status.toUpperCase()}</span>;
}
