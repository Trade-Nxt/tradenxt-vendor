import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, FileText, Calendar, Clock, CheckCircle,
  Upload, AlertTriangle, ShieldAlert, BarChart2, ChevronDown, ChevronUp
} from 'lucide-react';
import { format } from 'date-fns';
import invoiceService from '../services/invoiceService';
import vendorInvoiceService from '../services/vendorInvoiceService';
import procuraiLogo from '../assets/procurai-logo.png';
import { useNotification } from '../hooks/useNotification';

// ── Types ─────────────────────────────────────────────────────────────────────
interface MatchFlag {
  code: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  itemName?: string;
}

interface LineResult {
  itemName: string;
  lineStatus: 'AUTO_MATCHED' | 'MATCHED_WITH_VARIANCE' | 'EXCEPTION';
  reasonCode?: string;
  orderQty?: number;
  challanQty?: number;
  invoiceQty?: number;
  orderPrice?: number;
  invoicePrice?: number;
  priceDelta?: number;
}

interface ThreeWayMatch {
  status: string;
  matchScore: number;
  matchedAt?: string;
  flags?: MatchFlag[];
  lineResults?: LineResult[];
  reviewAction?: string;
  reviewedAt?: string;
  overrideReason?: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const MATCH_STATUS_STYLES: Record<string, string> = {
  matched:        'bg-green-100 text-green-800',
  partial:        'bg-yellow-100 text-yellow-800',
  pending_review: 'bg-orange-100 text-orange-800',
  approved:       'bg-green-100 text-green-800',
  rejected:       'bg-red-100 text-red-800',
  mismatched:     'bg-red-100 text-red-800',
  pending:        'bg-gray-100 text-gray-600',
};

const LINE_STATUS_STYLES: Record<string, string> = {
  AUTO_MATCHED:          'bg-green-100 text-green-700',
  MATCHED_WITH_VARIANCE: 'bg-yellow-100 text-yellow-700',
  EXCEPTION:             'bg-red-100 text-red-700',
};

const FLAG_SEVERITY_STYLES: Record<string, string> = {
  critical: 'bg-red-50 border-red-200 text-red-800',
  warning:  'bg-yellow-50 border-yellow-200 text-yellow-800',
  info:     'bg-blue-50 border-blue-200 text-blue-800',
};

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

// ── Component ─────────────────────────────────────────────────────────────────
export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { notify, NotificationBanner } = useNotification();

  const [invoice, setInvoice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 3WM panel collapse
  const [showFlags, setShowFlags] = useState(true);
  const [showLines, setShowLines] = useState(true);

  useEffect(() => {
    if (id) loadInvoice();
  }, [id]);

  const loadInvoice = async () => {
    try {
      setLoading(true);
      const res = await invoiceService.getInvoiceById(id!);
      setInvoice(res.data || res);
    } catch {
      setError('Invoice not found.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      notify.error('Only JPEG, PNG, WEBP, or PDF files are accepted');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      notify.error('File must be under 10 MB');
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile || !id) return;
    setUploading(true);
    try {
      await vendorInvoiceService.uploadSupplierInvoice(id, selectedFile);
      notify.success('Supplier invoice uploaded and matched successfully');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadInvoice(); // refresh to show match results
    } catch (err: any) {
      notify.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  // ── Loading / error states ──────────────────────────────────────────────────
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

  const statusLabel: Record<string, string> = {
    sent: 'SENT', overdue: 'OVERDUE', settled: 'SETTLED', cancelled: 'CANCELLED',
  };

  const issueDate    = invoice.issueDate || invoice.invoiceDate || invoice.createdAt;
  const orderNumber  = invoice.vendorOrderId?.vendorOrderNumber || invoice.orderId?.orderNumber || 'N/A';
  const items        = invoice.items || [];
  const twm: ThreeWayMatch | null = invoice.threeWayMatch || null;
  const hasUploaded  = !!invoice.supplierInvoiceFileUrl;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {NotificationBanner}

      <button
        onClick={() => navigate('/invoices')}
        className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 font-medium mb-6"
      >
        <ArrowLeft size={16} /> Back to Invoices
      </button>

      {/* ── Invoice Card ─────────────────────────────────────────────────── */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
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

          {/* Items table */}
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

      {/* ── Supplier Invoice Upload ───────────────────────────────────────── */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Upload size={18} className="text-violet-600" />
            <h2 className="font-semibold text-gray-900">Supplier Invoice</h2>
          </div>
          {hasUploaded && (
            <span className="flex items-center gap-1 text-xs font-medium text-green-700 bg-green-50 px-2 py-1 rounded-full">
              <CheckCircle size={12} /> Uploaded
            </span>
          )}
        </div>

        <div className="px-6 py-5">
          {hasUploaded ? (
            <div>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-sm text-gray-600">
                    Uploaded on{' '}
                    <span className="font-medium text-gray-900">
                      {invoice.supplierInvoiceUploadedAt
                        ? format(new Date(invoice.supplierInvoiceUploadedAt), 'MMM dd, yyyy')
                        : '—'}
                    </span>
                  </p>
                  {invoice.supplierInvoiceAccuracy?.score != null && (
                    <p className="text-sm text-gray-600 mt-1">
                      OCR Accuracy:{' '}
                      <span className="font-semibold text-gray-900">
                        {invoice.supplierInvoiceAccuracy.score}%
                      </span>
                      <span className={`ml-2 text-xs px-2 py-0.5 rounded-full font-medium ${
                        invoice.supplierInvoiceAccuracy.tier === 'High'
                          ? 'bg-green-100 text-green-700'
                          : invoice.supplierInvoiceAccuracy.tier === 'Medium'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {invoice.supplierInvoiceAccuracy.tier}
                      </span>
                    </p>
                  )}
                </div>
                <a
                  href={invoice.supplierInvoiceFileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-violet-600 hover:underline font-medium"
                >
                  View File ↗
                </a>
              </div>
              {/* Re-upload section */}
              <div className="border-t border-gray-100 pt-3">
                <div className="flex items-center gap-3">
                  <label className="flex-1 flex items-center gap-2 px-4 py-2 border border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-violet-400 transition-colors">
                    <FileText size={15} className="text-gray-400 flex-shrink-0" />
                    <span className="text-sm text-gray-500 truncate">
                      {selectedFile ? selectedFile.name : 'Replace with a new file...'}
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                  </label>
                  <button
                    onClick={handleUpload}
                    disabled={!selectedFile || uploading}
                    className="px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 whitespace-nowrap"
                  >
                    <Upload size={15} />
                    {uploading ? 'Uploading...' : 'Re-upload & Match'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <p className="text-sm text-gray-500 mb-4">
                Upload your supplier invoice (PDF, JPEG, PNG, or WEBP — max 10 MB). It will be parsed automatically and matched against the purchase order.
              </p>
              <div className="flex items-center gap-3">
                <label className="flex-1 flex items-center gap-2 px-4 py-2.5 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-violet-400 transition-colors">
                  <FileText size={16} className="text-gray-400" />
                  <span className="text-sm text-gray-500 truncate">
                    {selectedFile ? selectedFile.name : 'Choose file...'}
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.pdf"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </label>
                <button
                  onClick={handleUpload}
                  disabled={!selectedFile || uploading}
                  className="px-4 py-2.5 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 whitespace-nowrap"
                >
                  <Upload size={15} />
                  {uploading ? 'Uploading...' : 'Upload & Match'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── 3-Way Match Panel ─────────────────────────────────────────────── */}
      {twm && twm.status !== 'pending' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          {/* Verified banner — only when fully clean or admin-approved */}
          {((twm.status === 'matched' && (!twm.flags || twm.flags.length === 0)) || twm.status === 'approved') && (
            <div className="flex items-center gap-2 px-6 py-3 bg-green-50 border-b border-green-200">
              <CheckCircle size={16} className="text-green-600" />
              <p className="text-sm font-semibold text-green-800">
                Invoice Verified — all lines matched successfully
              </p>
            </div>
          )}
          {/* Panel header */}
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart2 size={18} className="text-violet-600" />
              <h2 className="font-semibold text-gray-900">3-Way Match Result</h2>
            </div>
            <div className="flex items-center gap-3">
              {twm.matchedAt && (
                <span className="text-xs text-gray-400">
                  {format(new Date(twm.matchedAt), 'MMM dd, yyyy HH:mm')}
                </span>
              )}
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${MATCH_STATUS_STYLES[twm.status] || 'bg-gray-100 text-gray-600'}`}>
                {twm.status?.replace('_', ' ').toUpperCase()}
              </span>
            </div>
          </div>

          <div className="px-6 py-5 space-y-6">
            {/* Score + review info */}
            <div className="flex items-center gap-6">
              <div className="text-center">
                <p className="text-3xl font-bold text-gray-900">{twm.matchScore ?? 0}%</p>
                <p className="text-xs text-gray-500 mt-0.5">Match Score</p>
              </div>
              {twm.reviewAction && (
                <div className="flex-1 bg-gray-50 rounded-lg px-4 py-3 text-sm text-gray-700">
                  <span className="font-semibold capitalize">{twm.reviewAction}d</span> by admin
                  {twm.reviewedAt && (
                    <span className="text-gray-500"> · {format(new Date(twm.reviewedAt), 'MMM dd, yyyy')}</span>
                  )}
                  {twm.overrideReason && (
                    <p className="mt-1 text-gray-600 italic">"{twm.overrideReason}"</p>
                  )}
                </div>
              )}
            </div>

            {/* Flags */}
            {twm.flags && twm.flags.length > 0 && (
              <div>
                <button
                  onClick={() => setShowFlags(v => !v)}
                  className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-3 hover:text-gray-900"
                >
                  <ShieldAlert size={15} className="text-orange-500" />
                  Flags ({twm.flags.length})
                  {showFlags ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
                {showFlags && (
                  <div className="space-y-2">
                    {twm.flags.map((flag, i) => (
                      <div
                        key={i}
                        className={`flex items-start gap-3 px-4 py-3 rounded-lg border text-sm ${FLAG_SEVERITY_STYLES[flag.severity]}`}
                      >
                        <AlertTriangle size={15} className="mt-0.5 flex-shrink-0" />
                        <div>
                          <span className="font-semibold">{flag.code}</span>
                          {flag.itemName && <span className="text-xs ml-2 opacity-70">· {flag.itemName}</span>}
                          <p className="mt-0.5 opacity-90">{flag.message}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Line Results */}
            {twm.lineResults && twm.lineResults.length > 0 && (
              <div>
                <button
                  onClick={() => setShowLines(v => !v)}
                  className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-3 hover:text-gray-900"
                >
                  <FileText size={15} className="text-violet-500" />
                  Line Results ({twm.lineResults.length})
                  {showLines ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
                {showLines && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                          <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase">Item</th>
                          <th className="text-right px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase">PO Qty</th>
                          <th className="text-right px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase">GRN Qty</th>
                          <th className="text-right px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase">Inv Qty</th>
                          <th className="text-right px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase">Price Δ</th>
                          <th className="text-center px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {twm.lineResults.map((line, i) => (
                          <tr key={i} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="px-3 py-3 font-medium text-gray-900 capitalize">{line.itemName}</td>
                            <td className="px-3 py-3 text-right text-gray-700">{line.orderQty ?? '—'}</td>
                            <td className="px-3 py-3 text-right text-gray-700">{line.challanQty ?? '—'}</td>
                            <td className="px-3 py-3 text-right text-gray-700">{line.invoiceQty ?? '—'}</td>
                            <td className={`px-3 py-3 text-right font-medium ${
                              line.priceDelta == null ? 'text-gray-400'
                              : line.priceDelta > 0 ? 'text-red-600'
                              : line.priceDelta < 0 ? 'text-green-600'
                              : 'text-gray-500'
                            }`}>
                              {line.priceDelta == null ? '—' : `${line.priceDelta > 0 ? '+' : ''}₹${line.priceDelta}`}
                            </td>
                            <td className="px-3 py-3 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${LINE_STATUS_STYLES[line.lineStatus] || 'bg-gray-100 text-gray-600'}`}>
                                {line.lineStatus === 'AUTO_MATCHED' ? 'Matched'
                                  : line.lineStatus === 'MATCHED_WITH_VARIANCE' ? 'Variance'
                                  : line.reasonCode || 'Exception'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* No flags / no lines fallback */}
            {(!twm.flags || twm.flags.length === 0) && (!twm.lineResults || twm.lineResults.length === 0) && (
              <p className="text-sm text-gray-500 text-center py-4">
                {twm.status === 'pending' ? 'Match has not been run yet.' : 'No detailed results available.'}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
