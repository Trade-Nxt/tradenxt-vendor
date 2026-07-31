import { useState, useEffect } from 'react';
import { Wallet, Plus, ArrowDownToLine, ArrowUpFromLine, Clock, Building2, Trash2 } from 'lucide-react';
import api from '../services/api';
import { format } from 'date-fns';
import { useNotification } from '../hooks/useNotification';

export default function VendorWalletPage() {
  const { notify, NotificationBanner } = useNotification();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'transactions' | 'bank'>('transactions');
  const [showAddFunds, setShowAddFunds] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [showAddBank, setShowAddBank] = useState(false);

  const fetchWallet = async () => {
    setLoading(true);
    try {
      const res = await api.get('/wallet/vendor/my');
      setData(res.data.data);
    } catch { /* silent */ }
    setLoading(false);
  };

  useEffect(() => { fetchWallet() }, []);

  const wallet = data?.wallet;
  const transactions = data?.transactions || [];
  const bankAccounts = wallet?.bankAccounts || [];
  const availableBalance = (wallet?.balance || 0) - (wallet?.holdAmount || 0);

  if (loading) return <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500" /></div>;

  return (
    <div className="p-6 space-y-6">
      {NotificationBanner}

      {/* Wallet Header */}
      <div className="bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-700 rounded-2xl p-6 text-white shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-violet-200 text-sm font-medium">Escrow Wallet Balance</p>
            <p className="text-4xl font-bold mt-1">₹{(wallet?.balance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
            <div className="flex items-center gap-4 mt-3">
              <span className="text-violet-200 text-xs">Available: ₹{availableBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              {wallet?.holdAmount > 0 && <span className="text-violet-200 text-xs">On Hold: ₹{wallet.holdAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>}
            </div>
          </div>
          <div className="bg-white/10 p-4 rounded-xl backdrop-blur-sm">
            <Wallet className="w-10 h-10 text-white" />
          </div>
        </div>
        <div className="flex items-center gap-3 mt-5">
          <button onClick={() => setShowAddFunds(true)} className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium backdrop-blur-sm transition-all">
            <Plus className="w-4 h-4" /> Add Funds
          </button>
          <button onClick={() => setShowWithdraw(true)} className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium backdrop-blur-sm transition-all">
            <ArrowUpFromLine className="w-4 h-4" /> Withdraw
          </button>
        </div>
      </div>

      {/* Add Funds */}
      {showAddFunds && <AddFundsForm onClose={() => setShowAddFunds(false)} onSuccess={() => { fetchWallet(); notify.success('Fund request submitted for approval'); }} />}

      {/* Withdraw */}
      {showWithdraw && <WithdrawForm bankAccounts={bankAccounts} availableBalance={availableBalance} onClose={() => setShowWithdraw(false)} onSuccess={() => { fetchWallet(); notify.success('Withdrawal processed'); }} />}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-6">
          <button onClick={() => setTab('transactions')} className={`pb-3 text-sm font-medium border-b-2 transition-colors ${tab === 'transactions' ? 'border-violet-600 text-violet-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            Transactions
          </button>
          <button onClick={() => setTab('bank')} className={`pb-3 text-sm font-medium border-b-2 transition-colors ${tab === 'bank' ? 'border-violet-600 text-violet-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            Bank Accounts ({bankAccounts.length})
          </button>
        </nav>
      </div>

      {/* Transactions */}
      {tab === 'transactions' && (
        <div className="space-y-3">
          {transactions.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No transactions yet. Settlements from delivered orders will appear here.</p>
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm">
              {transactions.map((txn: any, i: number) => (
                <div key={txn._id} className={`px-5 py-4 flex items-center justify-between ${i > 0 ? 'border-t border-gray-100' : ''}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center ${txn.type === 'credit' ? 'bg-green-100' : txn.type === 'hold' ? 'bg-amber-100' : 'bg-red-100'}`}>
                      {txn.type === 'credit' ? <ArrowDownToLine className="w-4 h-4 text-green-600" /> : txn.type === 'hold' ? <Clock className="w-4 h-4 text-amber-600" /> : <ArrowUpFromLine className="w-4 h-4 text-red-600" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{txn.description}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="text-xs text-gray-400">{format(new Date(txn.createdAt), 'dd MMM yyyy, hh:mm a')}</p>
                        {txn.approvalStatus === 'pending' && <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-100 text-amber-700">PENDING</span>}
                        {txn.approvalStatus === 'rejected' && <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-100 text-red-700">REJECTED</span>}
                        {txn.approvalStatus === 'approved' && <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-green-100 text-green-700">APPROVED</span>}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold ${txn.type === 'credit' ? 'text-green-600' : 'text-red-600'}`}>
                      {txn.type === 'credit' ? '+' : '-'}₹{txn.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </p>
                    <p className="text-xs text-gray-400">Bal: ₹{txn.balanceAfter?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bank Accounts */}
      {tab === 'bank' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setShowAddBank(true)} className="flex items-center gap-2 px-4 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium hover:bg-violet-700">
              <Plus className="w-4 h-4" /> Add Bank Account
            </button>
          </div>

          {showAddBank && <AddBankForm onClose={() => setShowAddBank(false)} onSuccess={() => { fetchWallet(); notify.success('Bank account added'); }} />}

          {bankAccounts.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No bank accounts added. Add one to enable withdrawals.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {bankAccounts.map((acc: any) => (
                <BankAccountCard key={acc._id} account={acc} onUpdate={fetchWallet} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Add Funds Form ───────────────────────────────────────────────────────────

function AddFundsForm({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [amount, setAmount] = useState('');
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentMode, setPaymentMode] = useState('bank_transfer');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!amount || +amount <= 0) return alert('Enter a valid amount');
    setSubmitting(true);
    try {
      await api.post('/wallet/vendor/add-funds', { amount: +amount, paymentReference: paymentRef, paymentMode });
      onSuccess();
      onClose();
    } catch (e: any) { alert(e.response?.data?.error || 'Failed'); }
    setSubmitting(false);
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5 shadow-sm space-y-4">
      <h3 className="text-sm font-semibold text-gray-900">Add Funds to Wallet</h3>
      <p className="text-xs text-gray-500">Fund additions require admin approval. Once approved, balance will be credited.</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Amount (₹)</label>
          <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Enter amount" className="w-full px-3 py-2 border rounded-lg text-sm" min={1} />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Payment Reference / UTR</label>
          <input type="text" value={paymentRef} onChange={e => setPaymentRef(e.target.value)} placeholder="e.g. UTR123456" className="w-full px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Payment Mode</label>
          <select value={paymentMode} onChange={e => setPaymentMode(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
            <option value="bank_transfer">Bank Transfer</option>
            <option value="neft">NEFT</option>
            <option value="rtgs">RTGS</option>
            <option value="upi">UPI</option>
            <option value="cheque">Cheque</option>
          </select>
        </div>
      </div>
      <div className="flex gap-2">
        <button onClick={handleSubmit} disabled={submitting} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50">
          {submitting ? 'Submitting...' : 'Submit for Approval'}
        </button>
        <button onClick={onClose} className="px-4 py-2 border border-gray-200 text-gray-600 rounded-lg text-sm">Cancel</button>
      </div>
    </div>
  );
}

// ─── Withdraw Form ────────────────────────────────────────────────────────────

function WithdrawForm({ bankAccounts, availableBalance, onClose, onSuccess }: { bankAccounts: any[]; availableBalance: number; onClose: () => void; onSuccess: () => void }) {
  const [amount, setAmount] = useState('');
  const [bankAccountId, setBankAccountId] = useState(bankAccounts.find((a: any) => a.isPrimary)?._id || bankAccounts[0]?._id || '');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!amount || +amount <= 0) return alert('Enter a valid amount');
    if (+amount > availableBalance) return alert(`Insufficient balance. Available: ₹${availableBalance.toFixed(2)}`);
    if (!bankAccountId) return alert('Select a bank account');
    setSubmitting(true);
    try {
      await api.post('/wallet/vendor/withdraw', { amount: +amount, bankAccountId });
      onSuccess();
      onClose();
    } catch (e: any) { alert(e.response?.data?.error || 'Failed'); }
    setSubmitting(false);
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5 shadow-sm space-y-4">
      <h3 className="text-sm font-semibold text-gray-900">Withdraw Funds</h3>
      <p className="text-xs text-gray-500">Available: <strong>₹{availableBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong></p>
      {bankAccounts.length === 0 ? (
        <p className="text-sm text-amber-600">Add a bank account first to enable withdrawals.</p>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Amount (₹)</label>
              <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Enter amount" className="w-full px-3 py-2 border rounded-lg text-sm" min={1} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Withdraw To</label>
              <select value={bankAccountId} onChange={e => setBankAccountId(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm">
                {bankAccounts.map((acc: any) => (
                  <option key={acc._id} value={acc._id}>{acc.bankName} — ****{acc.accountNumber.slice(-4)} {acc.isPrimary ? '(Primary)' : ''}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleSubmit} disabled={submitting} className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50">
              {submitting ? 'Processing...' : 'Withdraw'}
            </button>
            <button onClick={onClose} className="px-4 py-2 border border-gray-200 text-gray-600 rounded-lg text-sm">Cancel</button>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Add Bank Account Form ────────────────────────────────────────────────────

function AddBankForm({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({ accountName: '', accountNumber: '', ifscCode: '', bankName: '', branch: '', accountType: 'current' });
  const [submitting, setSubmitting] = useState(false);
  const [imported, setImported] = useState(false);

  // Try to import from vendor profile bank details
  useEffect(() => {
    api.get('/vendor/profile').then(res => {
      const bank = res.data?.data?.bankDetails;
      if (bank?.accountNumber && !imported) {
        setForm({
          accountName: bank.accountName || '',
          accountNumber: bank.accountNumber || '',
          ifscCode: bank.ifscCode || '',
          bankName: bank.bankName || '',
          branch: bank.branch || '',
          accountType: bank.accountType || 'current'
        });
        setImported(true);
      }
    }).catch(() => {});
  }, []);

  const handleSubmit = async () => {
    if (!form.accountName.trim()) return alert('Account holder name is required');
    if (!form.bankName.trim()) return alert('Bank name is required');
    if (!/^[0-9]{9,18}$/.test(form.accountNumber)) return alert('Account number must be 9-18 digits');
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.ifscCode)) return alert('Invalid IFSC format (e.g. SBIN0001234)');
    if (!form.branch.trim()) return alert('Branch name is required');
    setSubmitting(true);
    try {
      await api.post('/wallet/vendor/bank-account', form);
      onSuccess();
      onClose();
    } catch (e: any) { alert(e.response?.data?.error || 'Failed'); }
    setSubmitting(false);
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">Add Bank Account</h3>
        {imported && <span className="text-xs text-green-600 font-medium">✓ Pre-filled from your profile</span>}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Account Holder Name *</label>
          <input type="text" value={form.accountName} onChange={e => setForm({ ...form, accountName: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Account Number *</label>
          <input type="text" value={form.accountNumber} onChange={e => setForm({ ...form, accountNumber: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">IFSC Code *</label>
          <input type="text" value={form.ifscCode} onChange={e => setForm({ ...form, ifscCode: e.target.value.toUpperCase() })} className="w-full px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Bank Name *</label>
          <input type="text" value={form.bankName} onChange={e => setForm({ ...form, bankName: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Branch Name *</label>
          <input type="text" value={form.branch} onChange={e => setForm({ ...form, branch: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Account Type</label>
          <select value={form.accountType} onChange={e => setForm({ ...form, accountType: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm">
            <option value="current">Current</option>
            <option value="savings">Savings</option>
          </select>
        </div>
      </div>
      <div className="flex gap-2">
        <button onClick={handleSubmit} disabled={submitting} className="px-4 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium hover:bg-violet-700 disabled:opacity-50">
          {submitting ? 'Saving...' : 'Save Bank Account'}
        </button>
        <button onClick={onClose} className="px-4 py-2 border border-gray-200 text-gray-600 rounded-lg text-sm">Cancel</button>
      </div>
    </div>
  );
}

// ─── Bank Account Card ────────────────────────────────────────────────────────

function BankAccountCard({ account, onUpdate }: { account: any; onUpdate: () => void }) {
  const handleDelete = async () => {
    if (!confirm('Remove this bank account?')) return;
    try {
      await api.delete(`/wallet/vendor/bank-account/${account._id}`);
      onUpdate();
    } catch (e: any) { alert(e.response?.data?.error || 'Failed'); }
  };

  const handleSetPrimary = async () => {
    try {
      await api.patch(`/wallet/vendor/bank-account/${account._id}/primary`);
      onUpdate();
    } catch (e: any) { alert(e.response?.data?.error || 'Failed'); }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center">
          <Building2 className="w-5 h-5 text-gray-500" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <p className="text-sm font-medium text-gray-900">{account.bankName}</p>
            {account.isPrimary && <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-violet-100 text-violet-700">PRIMARY</span>}
          </div>
          <p className="text-xs text-gray-500">{account.accountName} · ****{account.accountNumber.slice(-4)} · {account.ifscCode}</p>
          <p className="text-xs text-gray-400">{account.accountType.charAt(0).toUpperCase() + account.accountType.slice(1)} Account{account.branch ? ` · ${account.branch}` : ''}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {!account.isPrimary && (
          <button onClick={handleSetPrimary} className="px-3 py-1 text-xs font-medium text-violet-600 border border-violet-200 rounded-lg hover:bg-violet-50">Set Primary</button>
        )}
        <button onClick={handleDelete} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
