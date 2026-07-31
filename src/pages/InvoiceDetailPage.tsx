import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, Calendar, Clock, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import invoiceService from '../services/invoiceService';
import procuraiLogo from '../assets/procurai-logo.png';

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await invoiceService.getInvoiceById(id!);
        setInvoice(res.data || res);
      } catch {
        setError('Invoice not found.');
      } finally {
        setLoading(false);
      }
    };
    if (id) fetch();
  }, [id]);

  if (loading) return (
    <div className="flex items-center justify-center py-32">
      <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500" />
    </div>
  );

  if (error || !invoice) return (
    <div className="flex items-center justify-center py-32">
      <div className="text-center">
        <FileText size={48} className="mx-auto text-gray-300 mb-4" />
        <p className="text-gray-600 mb-4">{error || 'Invoice not found'}</p>
        <button onClick={() => navigate('/invoices')} className="text-violet-600 font-semibold hover:underline">
          ← Back to Invoices
        </button>
      </div>
    </div>
  );

  const statusColor: Record<string, string> = {
    draft: 'bg-gray-100 text-gray-800',
    sent: 'bg-blue-100 text-blue-800',
    paid: 'bg-gray-100 text-gray-800',
    overdue: 'bg-red-100 text-red-800',
    settled: 'bg-green-100 text-green-800',
    cancelled: 'bg-gray-100 text-gray-800',
  };

  const statusLabel: Record<string, string> = {
    sent: 'SENT', overdue: 'OVERDUE', settled: 'SETTLED', cancelled: 'CANCELLED',
  };

  const issueDate = invoice.issueDate || invoice.invoiceDate || invoice.createdAt;
  const orderNumber = invoice.vendorOrderId?.vendorOrderNumber || invoice.orderId?.orderNumber || 'N/A';
  const items = invoice.items || [];

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Back button */}
      <button
        onClick={() => navigate('/invoices')}
        className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 font-medium mb-6"
      >
        <ArrowLeft size={16} /> Back to Invoices
      </button>

      {/* Invoice Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between px-8 pt-8 pb-5 border-b border-gray-200">
          <img src={procuraiLogo} alt="ProcurAI" className="h-10 w-auto object-contain" />
          <div className="text-right">
            <p className="text-2xl font-bold text-gray-800">Invoice</p>
            <p className="text-xl font-extrabold text-gray-900 mt-1">{invoice.invoiceNumber}</p>
            <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold ${statusColor[invoice.status] || 'bg-gray-100 text-gray-800'}`}>
              {statusLabel[invoice.status] || invoice.status?.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Details */}
        <div className="px-8 py-6">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mb-6">
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-1">Order Number</p>
              <p className="text-sm font-bold text-gray-900">{orderNumber}</p>
            </div>
            <div className="flex items-start gap-2">
              <Calendar size={16} className="text-gray-400 mt-0.5" />
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-1">Issue Date</p>
                <p className="text-sm font-medium text-gray-900">
                  {issueDate ? format(new Date(issueDate), 'MMM dd, yyyy') : '—'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Clock size={16} className="text-gray-400 mt-0.5" />
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-1">Due Date</p>
                <p className="text-sm font-medium text-gray-900">
                  {invoice.dueDate ? format(new Date(invoice.dueDate), 'MMM dd, yyyy') : '—'}
                </p>
              </div>
            </div>
          </div>

          {(invoice.paidDate || invoice.paidAt) && (
            <div className="flex items-center gap-2 mb-6 bg-green-50 border border-green-200 rounded-lg px-4 py-3">
              <CheckCircle size={16} className="text-green-600" />
              <p className="text-sm font-medium text-green-800">
                {invoice.status === 'settled' ? 'Settled on' : 'Paid on'} {format(new Date(invoice.paidDate || invoice.paidAt), 'MMM dd, yyyy')}
              </p>
            </div>
          )}

          {/* Items table — quantities only, no prices */}
          {items.length > 0 && (
            <div className="mb-6">
              <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-3">Items</p>
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase">#</th>
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase">Description</th>
                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase">Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item: any, i: number) => (
                    <tr key={i} className="border-b border-gray-100">
                      <td className="px-4 py-3 text-gray-600">{i + 1}</td>
                      <td className="px-4 py-3 font-medium text-gray-900">{item.description || item.name || 'Item'}</td>
                      <td className="px-4 py-3 text-right text-gray-900">{item.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Payment terms */}
          {invoice.paymentTerms && (
            <div className="bg-gray-50 rounded-lg px-4 py-3">
              <p className="text-sm text-gray-700">
                <span className="font-semibold">Payment Terms:</span> {invoice.paymentTerms}
              </p>
            </div>
          )}

          {invoice.notes && (
            <div className="mt-4 bg-gray-50 rounded-lg px-4 py-3">
              <p className="text-sm text-gray-700">
                <span className="font-semibold">Notes:</span> {invoice.notes}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
