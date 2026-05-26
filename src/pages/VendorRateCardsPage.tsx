import { useEffect, useState } from 'react'
import { Package, TrendingUp, XCircle, Edit, Trash2, Search, Plus, Clock, Send } from 'lucide-react'
import { useNotification } from '../hooks/useNotification'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

interface RateCard {
  _id: string
  productId: { _id: string; name: string; sku: string; images?: Array<{ url: string }> }
  customerId: { _id: string; companyName: string; customerCode: string }
  basePrice: number
  unit: string
  gstRate: number
  hsnCode: string
  moq: number
  leadTimeDays: number
  cityPricing: Array<{ city: string; state?: string; price: number }>
  bulkSlabs: Array<{ minQty: number; maxQty: number | null; price: number }>
  validFrom: string
  validTo: string
  approvalStatus: 'active' | 'inactive' | 'pending_approval' | 'rejected'
  approvalNote?: string
}

const STATUS_BADGE: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  inactive: 'bg-gray-100 text-gray-600',
  pending_approval: 'bg-yellow-100 text-yellow-800',
  rejected: 'bg-red-100 text-red-700',
}
const STATUS_LABEL: Record<string, string> = {
  active: 'Active', inactive: 'Inactive', pending_approval: 'Pending Approval', rejected: 'Rejected',
}

export default function VendorRateCardsPage() {
  const navigate = useNavigate()
  const { notify, NotificationBanner } = useNotification()
  const [rateCards, setRateCards] = useState<RateCard[]>([])
  const [clients, setClients] = useState<{ _id: string; companyName: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [activeTotal, setActiveTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [clientFilter, setClientFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [pendingCards, setPendingCards] = useState<RateCard[]>([])
  const [pendingLoading, setPendingLoading] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [editCard, setEditCard] = useState<RateCard | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => { fetchRateCards() }, [page, clientFilter, statusFilter])
  useEffect(() => { fetchPendingCards() }, [])

  useEffect(() => {
    api.get('/vendor-rate-cards/my-rate-cards', { params: { page: 1, limit: 1, approvalStatus: 'active' } })
      .then(res => setActiveTotal(res.data?.pagination?.total || 0))
      .catch(() => {})
  }, [])

  const fetchPendingCards = async () => {
    setPendingLoading(true)
    try {
      const res = await api.get('/vendor-rate-cards/my-rate-cards', { params: { page: 1, limit: 50, approvalStatus: 'pending_approval' } })
      setPendingCards(res.data?.data || [])
    } catch {
      notify.error('Failed to load pending cards')
    } finally {
      setPendingLoading(false)
    }
  }

  // Build unique client list from loaded cards
  useEffect(() => {
    if (rateCards.length > 0) {
      const seen = new Map<string, { _id: string; companyName: string }>()
      rateCards.forEach(rc => {
        if (rc.customerId?._id && !seen.has(rc.customerId._id))
          seen.set(rc.customerId._id, { _id: rc.customerId._id, companyName: rc.customerId.companyName })
      })
      setClients(Array.from(seen.values()))
    }
  }, [rateCards])

  const fetchRateCards = async () => {
    try {
      setLoading(true)
      const params: Record<string, any> = { page, limit: 15 }
      if (clientFilter) params.customerId = clientFilter
      if (statusFilter) {
        params.approvalStatus = statusFilter
      } else {
        // exclude pending_approval from main list — they live in approvals section only
        params.excludeStatus = 'pending_approval'
      }
      const res = await api.get('/vendor-rate-cards/my-rate-cards', { params })
      setRateCards(res.data?.data || [])
      setTotal(res.data?.pagination?.total || 0)
      setPages(res.data?.pagination?.pages || 0)
    } catch {
      notify.error('Failed to load rate cards')
    } finally {
      setLoading(false)
    }
  }

  const handleDeactivate = async (id: string) => {
    try {
      await api.patch(`/vendor-rate-cards/vendor-deactivate/${id}`)
      notify.success('Rate card deactivated')
      fetchRateCards()
    } catch (err: any) {
      notify.error(err.response?.data?.error || 'Failed to deactivate')
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      await api.delete(`/vendor-rate-cards/vendor-delete/${deleteId}`)
      notify.success('Rate card deleted')
      setDeleteId(null)
      fetchRateCards()
    } catch (err: any) {
      notify.error(err.response?.data?.error || 'Failed to delete')
    }
  }

  const handleEditSave = async () => {
    if (!editCard) return
    setSaving(true)
    try {
      await api.put(`/vendor-rate-cards/vendor-update/${editCard._id}`, {
        basePrice: editCard.basePrice,
        unit: editCard.unit,
        gstRate: editCard.gstRate,
        hsnCode: editCard.hsnCode,
        moq: editCard.moq,
        leadTimeDays: editCard.leadTimeDays,
        validFrom: editCard.validFrom,
        validTo: editCard.validTo,
        cityPricing: editCard.cityPricing,
        bulkSlabs: editCard.bulkSlabs,
      })
      notify.success('Rate card updated')
      setEditCard(null)
      fetchRateCards()
    } catch (err: any) {
      notify.error(err.response?.data?.error || 'Failed to update')
    } finally {
      setSaving(false)
    }
  }

  const isExpired = (validTo: string) => new Date(validTo) < new Date()
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

  const activeCount = rateCards.filter(rc => rc.approvalStatus === 'active').length
  const expiredCount = rateCards.filter(rc => isExpired(rc.validTo)).length

  const filtered = rateCards.filter(rc => {
    const matchSearch = !search ||
      rc.productId?.name?.toLowerCase().includes(search.toLowerCase()) ||
      rc.productId?.sku?.toLowerCase().includes(search.toLowerCase()) ||
      rc.customerId?.companyName?.toLowerCase().includes(search.toLowerCase())
    const matchStatus = !statusFilter || rc.approvalStatus === statusFilter
    return matchSearch && matchStatus
  })

  return (
    <div className="space-y-6">
      {NotificationBanner}
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Your Rate Cards</h1>
          <p className="text-gray-500 text-sm mt-1">Pricing assigned to you per client</p>
        </div>
        <button onClick={() => navigate('/rate-cards/create')}
          className="flex items-center gap-2 px-4 py-2 bg-yellow-400 hover:bg-yellow-500 text-black font-medium rounded-lg text-sm">
          <Plus className="w-4 h-4" /> Submit Rate Card
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {[
          { label: 'Total Rate Cards', value: total, icon: Package, color: 'text-yellow-600', bg: 'bg-yellow-50' },
          { label: 'Active', value: activeTotal, icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Sent for Approval', value: pendingCards.length, icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-50' },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
            <div className={`${s.bg} p-2.5 rounded-lg`}>
              <s.icon className={`h-5 w-5 ${s.color}`} />
            </div>
            <div>
              <p className="text-xs text-gray-500">{s.label}</p>
              <p className="text-xl font-bold text-gray-900">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3">
        <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search product or SKU..."
            className="bg-transparent text-sm text-gray-700 placeholder-gray-400 outline-none w-full"
          />
        </div>
        <select
          value={clientFilter}
          onChange={e => { setClientFilter(e.target.value); setPage(1) }}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-yellow-400"
        >
          <option value="">All Clients</option>
          {clients.map(c => (
            <option key={c._id} value={c._id}>{c.companyName}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-yellow-400"
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="rejected">Rejected</option>
        </select>
        {(search || clientFilter || statusFilter) && (
          <button
            onClick={() => { setSearch(''); setClientFilter(''); setStatusFilter(''); setPage(1) }}
            className="px-3 py-2 text-sm text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
          >
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full divide-y divide-gray-200 table-fixed">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[22%]">Product / SKU</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[18%]">Client</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[11%]">Price</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[7%]">GST</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[6%]">MOQ</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[7%]">Lead</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[14%]">Validity</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[10%]">Status</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[5%]">Act.</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan={9} className="px-6 py-10 text-center">
                <div className="flex justify-center"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-yellow-500" /></div>
              </td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={9} className="px-6 py-10 text-center text-gray-500">No rate cards found</td></tr>
            ) : filtered.map(rc => (
              <tr key={rc._id} className="hover:bg-gray-50">
                <td className="px-3 py-3 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 bg-gray-100 rounded flex-shrink-0 flex items-center justify-center overflow-hidden">
                      {rc.productId?.images?.[0]?.url
                        ? <img src={rc.productId.images[0].url} alt="" className="w-full h-full object-contain p-0.5" />
                        : <Package className="w-3.5 h-3.5 text-gray-400" />}
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900 truncate text-xs">{rc.productId?.name}</div>
                      <div className="text-xs text-gray-400">{rc.productId?.sku}</div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3 text-xs">
                  <div className="font-medium text-gray-900 truncate">{rc.customerId?.companyName}</div>
                  <div className="text-gray-400">{rc.customerId?.customerCode}</div>
                </td>
                <td className="px-3 py-3 text-xs font-medium text-gray-900">
                  ₹{rc.basePrice.toLocaleString()}<span className="text-gray-400">/{rc.unit}</span>
                  {rc.bulkSlabs.length > 0 && <div className="text-gray-400">{rc.bulkSlabs.length} slab{rc.bulkSlabs.length > 1 ? 's' : ''}</div>}
                </td>
                <td className="px-3 py-3 text-xs text-gray-600">{rc.gstRate}%</td>
                <td className="px-3 py-3 text-xs text-gray-600">{rc.moq}</td>
                <td className="px-3 py-3 text-xs text-gray-600">{rc.leadTimeDays}d</td>
                <td className="px-3 py-3 text-xs">
                  <div className="text-gray-700">{formatDate(rc.validFrom)}</div>
                  <div className="text-gray-400">→ {formatDate(rc.validTo)}</div>
                </td>
                <td className="px-3 py-3">
                  <span className={`inline-flex px-1.5 py-0.5 text-xs font-semibold rounded-full ${STATUS_BADGE[rc.approvalStatus]}`}>
                    {STATUS_LABEL[rc.approvalStatus]}
                  </span>
                  {rc.approvalNote && rc.approvalStatus === 'rejected' && (
                    <div className="text-xs text-red-500 mt-0.5 truncate" title={rc.approvalNote}>{rc.approvalNote}</div>
                  )}
                </td>
                <td className="px-3 py-3">
                  <div className="flex gap-1.5">
                    {rc.approvalStatus !== 'rejected' && (
                      <button onClick={() => setEditCard(rc)} className="text-yellow-600 hover:text-yellow-800" title="Edit">
                        <Edit className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {rc.approvalStatus === 'active' && (
                      <button onClick={() => handleDeactivate(rc._id)} className="text-orange-500 hover:text-orange-700" title="Deactivate">
                        <XCircle className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button onClick={() => setDeleteId(rc._id)} className="text-red-500 hover:text-red-700" title="Delete">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {pages > 1 && (
          <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
            <p className="text-sm text-gray-600">
              Showing {(page - 1) * 15 + 1}–{Math.min(page * 15, total)} of {total}
            </p>
            <div className="flex gap-2">
              <button onClick={() => setPage(page - 1)} disabled={page === 1}
                className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">Previous</button>
              <button onClick={() => setPage(page + 1)} disabled={page === pages}
                className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Sent for Approval Section */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-200 flex items-center gap-2">
          <Send className="w-4 h-4 text-yellow-500" />
          <h2 className="text-sm font-semibold text-gray-800">Sent for Approval</h2>
          {pendingCards.length > 0 && (
            <span className="px-2 py-0.5 text-xs font-semibold bg-yellow-100 text-yellow-800 rounded-full">{pendingCards.length}</span>
          )}
          <p className="ml-2 text-xs text-gray-400">Awaiting admin approval — cannot be edited or deleted.</p>
        </div>
        <table className="w-full divide-y divide-gray-200 table-fixed">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[25%]">Product / SKU</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[20%]">Client</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[12%]">Price</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[7%]">GST</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[6%]">MOQ</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[7%]">Lead</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[23%]">Validity</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {pendingLoading ? (
              <tr><td colSpan={7} className="px-6 py-8 text-center">
                <div className="flex justify-center"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-yellow-500" /></div>
              </td></tr>
            ) : pendingCards.length === 0 ? (
              <tr><td colSpan={7} className="px-6 py-8 text-center text-gray-400 text-sm">No rate cards sent for approval</td></tr>
            ) : pendingCards.map(rc => (
              <tr key={rc._id} className="bg-yellow-50/30">
                <td className="px-3 py-3 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 bg-gray-100 rounded flex-shrink-0 flex items-center justify-center overflow-hidden">
                      {rc.productId?.images?.[0]?.url
                        ? <img src={rc.productId.images[0].url} alt="" className="w-full h-full object-contain p-0.5" />
                        : <Package className="w-3.5 h-3.5 text-gray-400" />}
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900 truncate text-xs">{rc.productId?.name}</div>
                      <div className="text-xs text-gray-400">{rc.productId?.sku}</div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3 text-xs">
                  <div className="font-medium text-gray-900 truncate">{rc.customerId?.companyName}</div>
                  <div className="text-gray-400">{rc.customerId?.customerCode}</div>
                </td>
                <td className="px-3 py-3 text-xs font-medium text-gray-900">
                  ₹{rc.basePrice.toLocaleString()}<span className="text-gray-400">/{rc.unit}</span>
                  {rc.bulkSlabs.length > 0 && <div className="text-gray-400">{rc.bulkSlabs.length} slab{rc.bulkSlabs.length > 1 ? 's' : ''}</div>}
                </td>
                <td className="px-3 py-3 text-xs text-gray-600">{rc.gstRate}%</td>
                <td className="px-3 py-3 text-xs text-gray-600">{rc.moq}</td>
                <td className="px-3 py-3 text-xs text-gray-600">{rc.leadTimeDays}d</td>
                <td className="px-3 py-3 text-xs">
                  <div className="text-gray-700">{formatDate(rc.validFrom)}</div>
                  <div className="text-gray-400">→ {formatDate(rc.validTo)}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Delete Confirm Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-sm mx-4">
            <h2 className="text-lg font-bold text-gray-900 mb-2">Delete Rate Card</h2>
            <p className="text-gray-500 text-sm mb-6">Are you sure? This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
              <button onClick={handleDelete} className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editCard && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-900">Edit Rate Card</h2>
              <p className="text-sm text-gray-500 mt-0.5">{editCard.productId?.name} — {editCard.customerId?.companyName}</p>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Base Price (₹) *</label>
                  <input type="number" min="0" step="0.01" value={editCard.basePrice}
                    onChange={e => setEditCard({ ...editCard, basePrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Unit</label>
                  <select value={editCard.unit} onChange={e => setEditCard({ ...editCard, unit: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400">
                    {['pcs', 'kg', 'g', 'ltr', 'ml', 'box', 'pack', 'set', 'pair', 'dozen', 'ream', 'roll', 'meter', 'sqft'].map(u => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">GST Rate (%)</label>
                  <select value={editCard.gstRate} onChange={e => setEditCard({ ...editCard, gstRate: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400">
                    {[0, 5, 12, 18, 28].map(r => <option key={r} value={r}>{r}%</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">HSN Code</label>
                  <input type="text" value={editCard.hsnCode || ''}
                    onChange={e => setEditCard({ ...editCard, hsnCode: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">MOQ</label>
                  <input type="number" min="1" value={editCard.moq}
                    onChange={e => setEditCard({ ...editCard, moq: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Lead Time (days)</label>
                  <input type="number" min="1" value={editCard.leadTimeDays}
                    onChange={e => setEditCard({ ...editCard, leadTimeDays: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Valid From</label>
                  <input type="date" value={editCard.validFrom?.split('T')[0]}
                    onChange={e => setEditCard({ ...editCard, validFrom: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Valid To</label>
                  <input type="date" value={editCard.validTo?.split('T')[0]}
                    onChange={e => setEditCard({ ...editCard, validTo: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
                </div>
              </div>

              {/* City Pricing */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider">City Pricing</p>
                  <button type="button" onClick={() => setEditCard({ ...editCard, cityPricing: [...editCard.cityPricing, { city: '', state: '', price: 0 }] })}
                    className="text-xs text-yellow-600 hover:text-yellow-800 font-medium">+ Add City</button>
                </div>
                {editCard.cityPricing.map((cp, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <input type="text" placeholder="City" value={cp.city}
                      onChange={e => { const arr = [...editCard.cityPricing]; arr[i] = { ...arr[i], city: e.target.value }; setEditCard({ ...editCard, cityPricing: arr }) }}
                      className="flex-1 px-2 py-1.5 border border-gray-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-yellow-400" />
                    <input type="text" placeholder="State" value={cp.state || ''}
                      onChange={e => { const arr = [...editCard.cityPricing]; arr[i] = { ...arr[i], state: e.target.value }; setEditCard({ ...editCard, cityPricing: arr }) }}
                      className="flex-1 px-2 py-1.5 border border-gray-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-yellow-400" />
                    <input type="number" placeholder="Price" value={cp.price}
                      onChange={e => { const arr = [...editCard.cityPricing]; arr[i] = { ...arr[i], price: Number(e.target.value) }; setEditCard({ ...editCard, cityPricing: arr }) }}
                      className="w-24 px-2 py-1.5 border border-gray-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-yellow-400" />
                    <button onClick={() => setEditCard({ ...editCard, cityPricing: editCard.cityPricing.filter((_, idx) => idx !== i) })}
                      className="text-red-400 hover:text-red-600 text-xs px-1">✕</button>
                  </div>
                ))}
              </div>

              {/* Bulk Slabs */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider">Bulk Slabs</p>
                  <button type="button" onClick={() => setEditCard({ ...editCard, bulkSlabs: [...editCard.bulkSlabs, { minQty: 1, maxQty: null, price: 0 }] })}
                    className="text-xs text-yellow-600 hover:text-yellow-800 font-medium">+ Add Slab</button>
                </div>
                {editCard.bulkSlabs.map((bs, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <input type="number" placeholder="Min Qty" value={bs.minQty}
                      onChange={e => { const arr = [...editCard.bulkSlabs]; arr[i] = { ...arr[i], minQty: Number(e.target.value) }; setEditCard({ ...editCard, bulkSlabs: arr }) }}
                      className="w-24 px-2 py-1.5 border border-gray-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-yellow-400" />
                    <input type="number" placeholder="Max Qty (∞)" value={bs.maxQty ?? ''}
                      onChange={e => { const arr = [...editCard.bulkSlabs]; arr[i] = { ...arr[i], maxQty: e.target.value ? Number(e.target.value) : null }; setEditCard({ ...editCard, bulkSlabs: arr }) }}
                      className="w-24 px-2 py-1.5 border border-gray-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-yellow-400" />
                    <input type="number" placeholder="Price" value={bs.price}
                      onChange={e => { const arr = [...editCard.bulkSlabs]; arr[i] = { ...arr[i], price: Number(e.target.value) }; setEditCard({ ...editCard, bulkSlabs: arr }) }}
                      className="flex-1 px-2 py-1.5 border border-gray-200 rounded text-xs focus:outline-none focus:ring-1 focus:ring-yellow-400" />
                    <button onClick={() => setEditCard({ ...editCard, bulkSlabs: editCard.bulkSlabs.filter((_, idx) => idx !== i) })}
                      className="text-red-400 hover:text-red-600 text-xs px-1">✕</button>
                  </div>
                ))}
              </div>
            </div>
            <div className="p-6 border-t border-gray-100 flex gap-3">
              <button onClick={() => setEditCard(null)} className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
              <button onClick={handleEditSave} disabled={saving}
                className="flex-1 px-4 py-2 bg-yellow-400 hover:bg-yellow-500 text-black font-medium rounded-lg text-sm disabled:opacity-50">
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
