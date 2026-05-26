import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { useNotification } from '../hooks/useNotification'
import api from '../services/api'

interface CityPrice { city: string; state: string; price: number | '' }
interface BulkSlab { minQty: number | ''; maxQty: number | '' | null; price: number | '' }

export default function CreateVendorRateCardPage() {
  const navigate = useNavigate()
  const [products, setProducts] = useState<any[]>([])
  const [clients, setClients] = useState<any[]>([])
  const { notify, NotificationBanner } = useNotification()
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    customerId: '',
    productId: '',
    basePrice: '' as number | '',
    unit: 'pcs',
    hsnCode: '',
    gstRate: 18 as number | '',
    moq: 1 as number | '',
    leadTimeDays: 7 as number | '',
    validFrom: new Date().toISOString().split('T')[0],
    validTo: '',
    notes: '',
  })
  const [cityPricing, setCityPricing] = useState<CityPrice[]>([])
  const [bulkSlabs, setBulkSlabs] = useState<BulkSlab[]>([])

  useEffect(() => {
    api.get('/catalog/products', { params: { limit: 500 } }).then(res => setProducts(res.data?.products || [])).catch(() => {})
    // Fetch clients this vendor is linked to via existing rate cards or all main_admin customers
    api.get('/vendor-rate-cards/my-rate-cards', { params: { limit: 100 } }).then(res => {
      const cards = res.data?.data || []
      const seen = new Map<string, any>()
      cards.forEach((rc: any) => {
        if (rc.customerId?._id && !seen.has(rc.customerId._id))
          seen.set(rc.customerId._id, rc.customerId)
      })
      setClients(Array.from(seen.values()))
    }).catch(() => {})
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.customerId || !form.productId || !form.basePrice || !form.validTo) {
      notify.error('Please fill all required fields')
      return
    }
    const payload = {
      ...form,
      basePrice: Number(form.basePrice),
      gstRate: Number(form.gstRate),
      moq: Number(form.moq),
      leadTimeDays: Number(form.leadTimeDays),
      cityPricing: cityPricing.filter(cp => cp.city && cp.price !== '').map(cp => ({ city: cp.city, state: cp.state, price: Number(cp.price) })),
      bulkSlabs: bulkSlabs.filter(bs => bs.minQty !== '' && bs.price !== '').map(bs => ({ minQty: Number(bs.minQty), maxQty: bs.maxQty !== '' && bs.maxQty !== null ? Number(bs.maxQty) : null, price: Number(bs.price) })),
    }
    try {
      setSaving(true)
      await api.post('/vendor-rate-cards/vendor-create', payload)
      notify.success('Rate card submitted for approval')
      navigate('/rate-cards')
    } catch (err: any) {
      notify.error(err.response?.data?.error || 'Failed to submit rate card')
    } finally {
      setSaving(false)
    }
  }

  const f = (field: string, value: any) => setForm(prev => ({ ...prev, [field]: value }))

  return (
    <div className="space-y-6">
      {NotificationBanner}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/rate-cards')} className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft className="h-5 w-5 text-gray-600" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Submit Rate Card</h1>
          <p className="text-gray-500 text-sm">Rate card will be sent for client approval before becoming active</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Client & Product */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Client & Product</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Client *</label>
              <select value={form.customerId} onChange={e => f('customerId', e.target.value)} required
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400">
                <option value="">Select Client</option>
                {clients.map(c => <option key={c._id} value={c._id}>{c.companyName}</option>)}
              </select>
              {clients.length === 0 && <p className="text-xs text-gray-400 mt-1">No clients found. Clients appear once you have existing rate cards.</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Product *</label>
              <select value={form.productId} onChange={e => f('productId', e.target.value)} required
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400">
                <option value="">Select Product</option>
                {products.map(p => <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Specifications */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Specifications</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Base Price (₹) *</label>
              <input type="number" step="0.01" min="0" value={form.basePrice} onChange={e => f('basePrice', e.target.value ? Number(e.target.value) : '')} required
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
              <select value={form.unit} onChange={e => f('unit', e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400">
                {['pcs', 'kg', 'g', 'ltr', 'ml', 'box', 'pack', 'set', 'pair', 'dozen', 'ream', 'roll', 'meter', 'sqft'].map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">HSN Code</label>
              <input type="text" value={form.hsnCode} onChange={e => f('hsnCode', e.target.value)} placeholder="e.g. 4820"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">GST Rate (%)</label>
              <select value={form.gstRate} onChange={e => f('gstRate', Number(e.target.value))}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400">
                {[0, 5, 12, 18, 28].map(r => <option key={r} value={r}>{r}%</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">MOQ</label>
              <input type="number" min="1" value={form.moq} onChange={e => f('moq', e.target.value ? Number(e.target.value) : '')}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Lead Time (days)</label>
              <input type="number" min="1" value={form.leadTimeDays} onChange={e => f('leadTimeDays', e.target.value ? Number(e.target.value) : '')}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Valid From *</label>
              <input type="date" value={form.validFrom} onChange={e => f('validFrom', e.target.value)} required
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Valid To *</label>
              <input type="date" value={form.validTo} onChange={e => f('validTo', e.target.value)} required
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
            </div>
          </div>
        </div>

        {/* City-wise Pricing */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-900">City-wise Pricing <span className="text-sm font-normal text-gray-400">(optional)</span></h2>
            <button type="button" onClick={() => setCityPricing([...cityPricing, { city: '', state: '', price: '' }])}
              className="flex items-center gap-1 text-sm text-yellow-600 hover:text-yellow-800 font-medium">
              <Plus className="h-3.5 w-3.5" /> Add City
            </button>
          </div>
          {cityPricing.length === 0 ? (
            <p className="text-sm text-gray-400">No city-specific pricing. Base price applies everywhere.</p>
          ) : cityPricing.map((cp, i) => (
            <div key={i} className="flex gap-3 items-end mb-3">
              <div className="flex-1">
                <label className="block text-xs text-gray-500 mb-1">City</label>
                <input type="text" value={cp.city} onChange={e => { const a = [...cityPricing]; a[i] = { ...a[i], city: e.target.value }; setCityPricing(a) }} placeholder="e.g. Mumbai"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
              </div>
              <div className="flex-1">
                <label className="block text-xs text-gray-500 mb-1">State</label>
                <input type="text" value={cp.state} onChange={e => { const a = [...cityPricing]; a[i] = { ...a[i], state: e.target.value }; setCityPricing(a) }} placeholder="e.g. Maharashtra"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
              </div>
              <div className="w-36">
                <label className="block text-xs text-gray-500 mb-1">Price (₹)</label>
                <input type="number" step="0.01" min="0" value={cp.price} onChange={e => { const a = [...cityPricing]; a[i] = { ...a[i], price: e.target.value ? Number(e.target.value) : '' }; setCityPricing(a) }}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
              </div>
              <button type="button" onClick={() => setCityPricing(cityPricing.filter((_, idx) => idx !== i))} className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        {/* Bulk Slabs */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-gray-900">Bulk Quantity Slabs <span className="text-sm font-normal text-gray-400">(optional)</span></h2>
            <button type="button" onClick={() => setBulkSlabs([...bulkSlabs, { minQty: '', maxQty: '', price: '' }])}
              className="flex items-center gap-1 text-sm text-yellow-600 hover:text-yellow-800 font-medium">
              <Plus className="h-3.5 w-3.5" /> Add Slab
            </button>
          </div>
          {bulkSlabs.length === 0 ? (
            <p className="text-sm text-gray-400">No bulk pricing. Base price applies for all quantities.</p>
          ) : bulkSlabs.map((bs, i) => (
            <div key={i} className="flex gap-3 items-end mb-3">
              <div className="w-32">
                <label className="block text-xs text-gray-500 mb-1">Min Qty</label>
                <input type="number" min="1" value={bs.minQty} onChange={e => { const a = [...bulkSlabs]; a[i] = { ...a[i], minQty: e.target.value ? Number(e.target.value) : '' }; setBulkSlabs(a) }}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
              </div>
              <div className="w-32">
                <label className="block text-xs text-gray-500 mb-1">Max Qty <span className="text-gray-400">(blank=∞)</span></label>
                <input type="number" min="1" value={bs.maxQty ?? ''} onChange={e => { const a = [...bulkSlabs]; a[i] = { ...a[i], maxQty: e.target.value ? Number(e.target.value) : null }; setBulkSlabs(a) }}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
              </div>
              <div className="w-36">
                <label className="block text-xs text-gray-500 mb-1">Price (₹)</label>
                <input type="number" step="0.01" min="0" value={bs.price} onChange={e => { const a = [...bulkSlabs]; a[i] = { ...a[i], price: e.target.value ? Number(e.target.value) : '' }; setBulkSlabs(a) }}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
              </div>
              <button type="button" onClick={() => setBulkSlabs(bulkSlabs.filter((_, idx) => idx !== i))} className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        {/* Notes */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
          <textarea value={form.notes} onChange={e => f('notes', e.target.value)} rows={2} placeholder="Any additional notes..."
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400" />
        </div>

        {/* Info banner */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3 text-sm text-yellow-800">
          ⏳ This rate card will be submitted for approval. It will become active only after the client approves it.
        </div>

        <div className="flex gap-4 justify-end">
          <button type="button" onClick={() => navigate('/rate-cards')} className="px-4 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
          <button type="submit" disabled={saving} className="px-6 py-2 bg-yellow-400 hover:bg-yellow-500 text-black font-medium rounded-lg text-sm disabled:opacity-50">
            {saving ? 'Submitting...' : 'Submit for Approval'}
          </button>
        </div>
      </form>
    </div>
  )
}
