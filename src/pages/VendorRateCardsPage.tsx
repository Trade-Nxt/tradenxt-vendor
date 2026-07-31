import { useEffect, useState } from 'react'
import { Package, TrendingUp, AlertTriangle, Clock, Search, Info } from 'lucide-react'
import { useNotification } from '../hooks/useNotification'
import api from '../services/api'

interface RateCard {
  _id: string
  productId: { _id: string; name: string; sku: string; images?: Array<{ url: string }>; pricing?: { basePrice?: number } }
  basePrice: number
  unit: string
  gstRate: number
  hsnCode?: string
  moq: number
  leadTimeDays: number
  validFrom: string
  validTo: string
  status: 'active' | 'inactive'
  notes?: string
}

const STATUS_BADGE: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  inactive: 'bg-gray-100 text-gray-500',
}

function daysUntil(date: string) {
  return Math.ceil((new Date(date).getTime() - Date.now()) / 86400000)
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function VendorRateCardsPage() {
  const { notify, NotificationBanner } = useNotification()
  const [rateCards, setRateCards] = useState<RateCard[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(0)
  const [activeTotal, setActiveTotal] = useState(0)
  const [expiringSoon, setExpiringSoon] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  useEffect(() => { fetchRateCards() }, [page, statusFilter])

  useEffect(() => {
    api.get('/vendor-rate-cards/my-rate-cards', { params: { limit: 1, status: 'active' } })
      .then(res => setActiveTotal(res.data?.pagination?.total || 0)).catch(() => {})
  }, [])

  const fetchRateCards = async () => {
    try {
      setLoading(true)
      const params: any = { page, limit: 15 }
      if (statusFilter) params.status = statusFilter
      const res = await api.get('/vendor-rate-cards/my-rate-cards', { params })
      const cards: RateCard[] = res.data?.data || []
      setRateCards(cards)
      setTotal(res.data?.pagination?.total || 0)
      setPages(res.data?.pagination?.pages || 0)
      // Count expiring within 30 days
      setExpiringSoon(cards.filter(rc => {
        const d = daysUntil(rc.validTo)
        return rc.status === 'active' && d >= 0 && d <= 30
      }).length)
    } catch {
      notify.error('Failed to load rate cards')
    } finally {
      setLoading(false)
    }
  }

  const filtered = rateCards.filter(rc =>
    !search ||
    rc.productId?.name?.toLowerCase().includes(search.toLowerCase()) ||
    rc.productId?.sku?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      {NotificationBanner}

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Your Rate Cards</h1>
        <p className="text-gray-500 text-sm mt-1">Prices negotiated between you and TradeNXT — applied when orders are assigned to you</p>
      </div>

      {/* Info banner */}
      <div className="bg-violet-50 border border-violet-200 rounded-xl px-4 py-3 flex items-start gap-3 text-sm text-violet-800">
        <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
        <span>Rate cards are set by TradeNXT admin based on your negotiated pricing. Contact your account manager to update or add new rate cards.</span>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Rate Cards', value: total, icon: Package, color: 'text-violet-600', bg: 'bg-violet-50' },
          { label: 'Active', value: activeTotal, icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Expiring in 30d', value: expiringSoon, icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50' },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
            <div className={`${s.bg} p-2.5 rounded-lg`}><s.icon className={`h-5 w-5 ${s.color}`} /></div>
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
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search product or SKU..."
            className="bg-transparent text-sm text-gray-700 placeholder-gray-400 outline-none w-full" />
        </div>
        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-violet-500">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        {(search || statusFilter) && (
          <button onClick={() => { setSearch(''); setStatusFilter(''); setPage(1) }}
            className="px-3 py-2 text-sm text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50">
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full divide-y divide-gray-200 table-fixed">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[28%]">Product / SKU</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[16%]">Your Price</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[8%]">GST</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[7%]">MOQ</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[8%]">Lead</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[22%]">Validity</th>
              <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase w-[11%]">Status</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan={7} className="px-6 py-10 text-center">
                <div className="flex justify-center"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-violet-500" /></div>
              </td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7} className="px-6 py-10 text-center text-gray-500">No rate cards found</td></tr>
            ) : filtered.map(rc => {
              const days = daysUntil(rc.validTo)
              const expiring = rc.status === 'active' && days >= 0 && days <= 30
              const expired = days < 0
              const gstAmt = rc.basePrice * (rc.gstRate / 100)
              return (
                <tr key={rc._id} className="hover:bg-gray-50">
                  <td className="px-3 py-3 text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-gray-100 rounded flex-shrink-0 flex items-center justify-center overflow-hidden">
                        {rc.productId?.images?.[0]?.url
                          ? <img src={rc.productId.images[0].url} alt="" className="w-full h-full object-contain p-0.5" />
                          : <Package className="w-4 h-4 text-gray-400" />}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-gray-900 truncate text-xs">{rc.productId?.name}</div>
                        <div className="text-xs text-gray-400">{rc.productId?.sku}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-xs">
                    <div className="font-semibold text-gray-900">₹{rc.basePrice.toLocaleString()}<span className="font-normal text-gray-400">/{rc.unit}</span></div>
                    <div className="text-gray-400 mt-0.5">+GST: ₹{gstAmt.toLocaleString(undefined, { maximumFractionDigits: 2 })}</div>
                  </td>
                  <td className="px-3 py-3 text-xs text-gray-600">{rc.gstRate}%</td>
                  <td className="px-3 py-3 text-xs text-gray-600">{rc.moq}</td>
                  <td className="px-3 py-3 text-xs text-gray-600">{rc.leadTimeDays}d</td>
                  <td className="px-3 py-3 text-xs">
                    <div className="text-gray-700">{formatDate(rc.validFrom)}</div>
                    <div className={`mt-0.5 flex items-center gap-1 ${expired ? 'text-red-500' : expiring ? 'text-amber-600' : 'text-gray-400'}`}>
                      {expiring && <Clock className="h-3 w-3" />}
                      → {formatDate(rc.validTo)}
                      {expiring && <span className="font-medium">{days}d left</span>}
                      {expired && <span className="font-medium">expired</span>}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span className={`inline-flex px-1.5 py-0.5 text-xs font-semibold rounded-full ${STATUS_BADGE[rc.status]}`}>
                      {rc.status === 'active' ? 'Active' : 'Inactive'}
                    </span>
                    {rc.notes && (
                      <div className="text-xs text-gray-400 mt-0.5 truncate" title={rc.notes}>{rc.notes}</div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {pages > 1 && (
          <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
            <p className="text-sm text-gray-600">Showing {(page - 1) * 15 + 1}–{Math.min(page * 15, total)} of {total}</p>
            <div className="flex gap-2">
              <button onClick={() => setPage(page - 1)} disabled={page === 1}
                className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">Previous</button>
              <button onClick={() => setPage(page + 1)} disabled={page === pages}
                className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
