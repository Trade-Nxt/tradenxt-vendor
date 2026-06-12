import { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Package, CheckCircle, ChevronDown, ChevronUp, Search, Plus, X } from 'lucide-react';
import axios from 'axios';

const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
  'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
  'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh',
  'Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir',
  'Ladakh','Lakshadweep','Puducherry',
];

const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

const schema = z.object({
  companyInfo: z.object({
    companyName:     z.string().min(1, 'Company name is required'),
    brandName:       z.string().optional(),
    gstNumber:       z.string().optional(),
    panNumber:       z.string().optional(),
    businessType:    z.enum(['manufacturer','trader','distributor','service_provider'], {
      error: 'Business type is required',
    }),
    yearEstablished: z.coerce.number().optional(),
    website:         z.string().optional(),
  }).superRefine((d, ctx) => {
    if (d.gstNumber && !GST_REGEX.test(d.gstNumber)) {
      ctx.addIssue({ code: 'custom', path: ['gstNumber'], message: 'Invalid GST format (e.g. 22AAAAA0000A1Z5)' });
    }
    if (d.panNumber && !PAN_REGEX.test(d.panNumber)) {
      ctx.addIssue({ code: 'custom', path: ['panNumber'], message: 'Invalid PAN format (e.g. AAAAA0000A)' });
    }
  }),
  contactDetails: z.object({
    primaryContact: z.string().min(1, 'Contact name is required'),
    email:          z.string().email('Invalid email address'),
    phone:          z.string().regex(/^[0-9]{10}$/, 'Phone must be exactly 10 digits'),
    alternatePhone: z.string().optional(),
    designation:    z.string().optional(),
  }),
  warehouseAddress: z.object({
    street:          z.string().min(1, 'Street is required'),
    city:            z.string().min(1, 'City is required'),
    state:           z.string().min(1, 'State is required'),
    pincode:         z.string().regex(/^[0-9]{6}$/, 'Pincode must be 6 digits'),
    country:         z.string().default('India'),
    additionalNotes: z.string().optional(),
  }),
  selectedCategories: z.array(z.object({
    categoryId:   z.string(),
    categoryName: z.string(),
    monthlyCapacity: z.object({
      value: z.coerce.number().min(0),
      unit:  z.enum(['units','kg','litres']),
    }),
    leadTimeDays: z.coerce.number().min(1),
  })).optional().default([]),
  customCategories: z.string().optional(),
  additionalInfo: z.object({
    shortBio:          z.string().max(500, 'Max 500 characters').optional(),
    averageOrderValue: z.coerce.number().optional(),
    references:        z.string().optional(),
  }),
  confirmed: z.boolean().refine(v => v === true, 'You must confirm the information is accurate'),
});

interface Category { _id: string; name: string; }

const API_BASE = import.meta.env.DEV
  ? 'http://localhost:5000/api/v1'
  : (import.meta.env.VITE_API_BASE_URL || 'https://tradenxt-server.azurewebsites.net/api/v1');

const inputCls = 'w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent text-sm';
const errInputCls = 'w-full px-3 py-2 border border-red-400 rounded-lg focus:ring-2 focus:ring-red-400 focus:border-transparent text-sm';

// ── helpers defined OUTSIDE component so React doesn't remount them ──

function FieldWrap({ label, error, required, children }: {
  label: string; error?: string; required?: boolean; children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}

function SectionHeader({ title, open, onToggle, required }: {
  title: string; open: boolean; onToggle: () => void; required?: boolean;
}) {
  return (
    <button type="button" onClick={onToggle}
      className="w-full flex items-center justify-between py-3 border-b border-gray-200 mb-4">
      <h2 className="text-lg font-semibold text-gray-900">
        {title}{required && <span className="text-red-500 text-sm font-normal ml-1">*</span>}
      </h2>
      {open ? <ChevronUp className="h-5 w-5 text-gray-400" /> : <ChevronDown className="h-5 w-5 text-gray-400" />}
    </button>
  );
}

// ────────────────────────────────────────────────────────────────────

export default function RequestOnboardingPage() {
  const [submitted, setSubmitted] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [submittedCode, setSubmittedCode] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [catSearch, setCatSearch] = useState('');
  const [selectedCatIds, setSelectedCatIds] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState({ company: true, contact: true, address: true, categories: true, additional: true });
  const [clients, setClients] = useState<{ _id: string; companyName: string; isActive?: boolean; byvEnabled?: boolean }[]>([]);
  const [ownerClientId, setOwnerClientId] = useState('');

  const { register, handleSubmit, watch, formState: { errors, isSubmitting }, control } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      companyInfo: {},
      contactDetails: {},
      warehouseAddress: { country: 'India' },
      selectedCategories: [],
      customCategories: '',
      additionalInfo: {},
      confirmed: false,
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'selectedCategories' });

  useEffect(() => {
    axios.get(`${API_BASE}/categories/public`, { params: { limit: 200 } })
      .then(r => {
        const cats = r.data?.data?.categories || r.data?.categories || [];
        setAllCategories(cats.map((c: any) => ({
          _id: c._id,
          name: [c.level1MainCategory, c.level2SubCategory, c.level3ProductType].filter(Boolean).join(' > '),
        })));
      })
      .catch(() => setAllCategories([]));

    axios.get(`${API_BASE}/customers/public-list`)
      .then(r => setClients(r.data?.data || []))
      .catch(() => setClients([]));  // full list fetched; dropdown filters to active only
  }, []);

  const toggleCat = (cat: Category) => {
    const next = new Set(selectedCatIds);
    if (next.has(cat._id)) {
      next.delete(cat._id);
      const idx = fields.findIndex(f => f.categoryId === cat._id);
      if (idx !== -1) remove(idx);
    } else {
      next.add(cat._id);
      append({ categoryId: cat._id, categoryName: cat.name, monthlyCapacity: { value: 0, unit: 'units' }, leadTimeDays: 7 });
    }
    setSelectedCatIds(next);
  };

  const filteredCats = catSearch.trim()
    ? allCategories.filter(c => c.name.toLowerCase().includes(catSearch.toLowerCase()))
    : allCategories;

  const toggle = (k: keyof typeof open) => setOpen(p => ({ ...p, [k]: !p[k] }));

  const onSubmit = async (data: any) => {
    setSubmitError('');
    // Must have at least one category (selected or custom)
    if ((!data.selectedCategories || data.selectedCategories.length === 0) && !data.customCategories?.trim()) {
      setSubmitError('Please select at least one category or describe the categories you sell.');
      return;
    }
    try {
      const payload = {
        companyInfo:      data.companyInfo,
        contactDetails:   data.contactDetails,
        warehouseAddress: data.warehouseAddress,
        categories:       data.selectedCategories || [],
        customCategories: data.customCategories || '',
        additionalInfo:   data.additionalInfo,
        ownerClientId:    ownerClientId || null,
      };
      const res = await axios.post(`${API_BASE}/vendor-requests`, payload);
      setSubmittedEmail(data.contactDetails.email);
      setSubmittedCode(res.data.requestCode);
      setSubmitted(true);
    } catch (err: any) {
      setSubmitError(err.response?.data?.error || 'Submission failed. Please try again.');
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-10 max-w-lg w-full text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-9 h-9 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Request Submitted!</h2>
          <p className="text-gray-600 mb-4">
            Your request <span className="font-semibold text-gray-900">{submittedCode}</span> has been submitted.
            Our team will review it within <strong>2–3 business days</strong>.
            You'll receive an email at <strong>{submittedEmail}</strong> with next steps.
          </p>
          <a href="/login" className="inline-block mt-2 px-6 py-2 bg-yellow-500 text-black rounded-lg font-semibold hover:bg-yellow-600 transition-colors">
            Back to Login
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-black text-white py-4 px-6 flex items-center gap-3">
        <div className="w-9 h-9 bg-yellow-500 rounded-lg flex items-center justify-center">
          <Package className="w-5 h-5 text-black" />
        </div>
        <div>
          <h1 className="font-bold text-lg leading-tight">TradeNXT</h1>
          <p className="text-yellow-400 text-xs">Vendor Onboarding Request</p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto py-8 px-4">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Request to Onboard as a Vendor</h1>
          <p className="text-gray-600 mt-1">Fill in the details below. Our team will review and get back to you within 2–3 business days.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

          {/* Client Association */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-3 mb-4">Client Association</h2>
            <p className="text-sm text-gray-500 mb-4">
              Select the client you are applying to onboard as a vendor for.
            </p>
            <FieldWrap label="Client" required>
              <select
                value={ownerClientId}
                onChange={e => setOwnerClientId(e.target.value)}
                className={inputCls}
                required
              >
                <option value="">-- Select a Client --</option>
                {clients.filter(c => c.isActive !== false).map(c => (
                  <option key={c._id} value={c._id}>{c.companyName}</option>
                ))}
              </select>
            </FieldWrap>
            {ownerClientId && (() => {
              const selected = clients.find(c => c._id === ownerClientId);
              if (selected?.byvEnabled) {
                return (
                  <div className="mt-3 bg-purple-50 border border-purple-200 rounded-lg px-4 py-3">
                    <p className="text-sm text-purple-800 font-medium">Your request will be reviewed by {selected.companyName}'s team.</p>
                    <p className="text-xs text-purple-600 mt-1">Once approved, you'll receive portal credentials from the client's admin.</p>
                  </div>
                );
              } else {
                return (
                  <div className="mt-3 bg-blue-50 border border-blue-200 rounded-lg px-4 py-3">
                    <p className="text-sm text-blue-800 font-medium">Your request will be reviewed by the TradeNXT team.</p>
                    <p className="text-xs text-blue-600 mt-1">Once approved, you'll receive portal credentials within 2–3 business days.</p>
                  </div>
                );
              }
            })()}
          </div>

          {/* Section 1 — Company Information */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <SectionHeader title="Company Information" open={open.company} onToggle={() => toggle('company')} required />
            {open.company && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <FieldWrap label="Company Name" required error={errors.companyInfo?.companyName?.message}>
                    <input {...register('companyInfo.companyName')} placeholder="e.g. Acme Suppliers Pvt Ltd"
                      className={errors.companyInfo?.companyName ? errInputCls : inputCls} />
                  </FieldWrap>
                </div>
                <div className="md:col-span-2">
                  <FieldWrap label="Brand name">
                    <input {...register('companyInfo.brandName')} placeholder="Enter brand or trade name (optional)"
                      className={inputCls} />
                  </FieldWrap>
                </div>
                <FieldWrap label="Business Type" required error={errors.companyInfo?.businessType?.message}>
                  <select {...register('companyInfo.businessType')}
                    className={errors.companyInfo?.businessType ? errInputCls : inputCls}>
                    <option value="">Select type</option>
                    <option value="manufacturer">Manufacturer</option>
                    <option value="trader">Trader</option>
                    <option value="distributor">Distributor</option>
                    <option value="service_provider">Service Provider</option>
                  </select>
                </FieldWrap>
                <FieldWrap label="Year Established" error={errors.companyInfo?.yearEstablished?.message}>
                  <input {...register('companyInfo.yearEstablished')} type="number" placeholder="e.g. 2010" className={inputCls} />
                </FieldWrap>
                <FieldWrap label="GST Number" error={errors.companyInfo?.gstNumber?.message}>
                  <input {...register('companyInfo.gstNumber')} placeholder="22AAAAA0000A1Z5"
                    className={errors.companyInfo?.gstNumber ? errInputCls : inputCls} />
                </FieldWrap>
                <FieldWrap label="PAN Number" error={errors.companyInfo?.panNumber?.message}>
                  <input {...register('companyInfo.panNumber')} placeholder="AAAAA0000A"
                    className={errors.companyInfo?.panNumber ? errInputCls : inputCls} />
                </FieldWrap>
                <div className="md:col-span-2">
                  <FieldWrap label="Website" error={errors.companyInfo?.website?.message}>
                    <input {...register('companyInfo.website')} placeholder="https://yourcompany.com" className={inputCls} />
                  </FieldWrap>
                </div>
              </div>
            )}
          </div>

          {/* Section 2 — Contact Details */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <SectionHeader title="Primary Contact Details" open={open.contact} onToggle={() => toggle('contact')} required />
            {open.contact && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FieldWrap label="Full Name" required error={errors.contactDetails?.primaryContact?.message}>
                  <input {...register('contactDetails.primaryContact')} placeholder="e.g. Rajesh Kumar"
                    className={errors.contactDetails?.primaryContact ? errInputCls : inputCls} />
                </FieldWrap>
                <FieldWrap label="Designation" error={errors.contactDetails?.designation?.message}>
                  <input {...register('contactDetails.designation')} placeholder="e.g. Director" className={inputCls} />
                </FieldWrap>
                <FieldWrap label="Email Address" required error={errors.contactDetails?.email?.message}>
                  <input {...register('contactDetails.email')} type="email" placeholder="vendor@company.com"
                    className={errors.contactDetails?.email ? errInputCls : inputCls} />
                </FieldWrap>
                <FieldWrap label="Phone Number" required error={errors.contactDetails?.phone?.message}>
                  <input {...register('contactDetails.phone')} placeholder="9876543210"
                    maxLength={10} inputMode="numeric"
                    className={errors.contactDetails?.phone ? errInputCls : inputCls} />
                </FieldWrap>
                <FieldWrap label="Alternate Phone" error={errors.contactDetails?.alternatePhone?.message}>
                  <input {...register('contactDetails.alternatePhone')} placeholder="9876543210"
                    maxLength={10} inputMode="numeric"
                    className={inputCls} />
                </FieldWrap>
              </div>
            )}
          </div>

          {/* Section 3 — Warehouse Address */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <SectionHeader title="Warehouse / Pickup Address" open={open.address} onToggle={() => toggle('address')} required />
            {open.address && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <FieldWrap label="Street Address" required error={errors.warehouseAddress?.street?.message}>
                    <input {...register('warehouseAddress.street')} placeholder="Building, Street, Area"
                      className={errors.warehouseAddress?.street ? errInputCls : inputCls} />
                  </FieldWrap>
                </div>
                <FieldWrap label="City" required error={errors.warehouseAddress?.city?.message}>
                  <input {...register('warehouseAddress.city')} placeholder="e.g. Mumbai"
                    className={errors.warehouseAddress?.city ? errInputCls : inputCls} />
                </FieldWrap>
                <FieldWrap label="State" required error={errors.warehouseAddress?.state?.message}>
                  <select {...register('warehouseAddress.state')}
                    className={errors.warehouseAddress?.state ? errInputCls : inputCls}>
                    <option value="">Select state</option>
                    {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </FieldWrap>
                <FieldWrap label="Pincode" required error={errors.warehouseAddress?.pincode?.message}>
                  <input {...register('warehouseAddress.pincode')} placeholder="400001" maxLength={6}
                    className={errors.warehouseAddress?.pincode ? errInputCls : inputCls} />
                </FieldWrap>
                <FieldWrap label="Country">
                  <input value="India" readOnly className={`${inputCls} bg-gray-50 text-gray-500`} />
                </FieldWrap>
                <div className="md:col-span-2">
                  <FieldWrap label="Additional Notes">
                    <input {...register('warehouseAddress.additionalNotes')} placeholder="e.g. Near NH-48, Gate 2" className={inputCls} />
                  </FieldWrap>
                </div>
              </div>
            )}
          </div>

          {/* Section 4 — Categories */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <SectionHeader title="Categories You Sell" open={open.categories} onToggle={() => toggle('categories')} />
            {open.categories && (
              <div>
                <p className="text-sm text-gray-500 mb-4">
                  Select from the list below, or describe your categories in the text box if they're not listed. Both are optional but at least one is required.
                </p>

                {/* Search + checkbox list */}
                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <input type="text" placeholder="Search categories..." value={catSearch}
                    onChange={e => setCatSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-yellow-500 focus:border-transparent" />
                </div>
                <div className="border border-gray-200 rounded-lg max-h-56 overflow-y-auto mb-4">
                  {allCategories.length === 0 ? (
                    <p className="text-gray-400 text-sm text-center py-6">Loading categories...</p>
                  ) : filteredCats.length === 0 ? (
                    <p className="text-gray-400 text-sm text-center py-6">No categories match your search</p>
                  ) : filteredCats.map(cat => (
                    <label key={cat._id}
                      className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-gray-50 border-b border-gray-100 last:border-0 ${selectedCatIds.has(cat._id) ? 'bg-yellow-50' : ''}`}>
                      <input type="checkbox" checked={selectedCatIds.has(cat._id)}
                        onChange={() => toggleCat(cat)}
                        className="rounded border-gray-300 text-yellow-500 focus:ring-yellow-500" />
                      <span className="text-sm text-gray-800">{cat.name}</span>
                    </label>
                  ))}
                </div>

                {/* Supply details for selected categories */}
                {fields.length > 0 && (
                  <div className="space-y-3 mb-5">
                    <p className="text-sm font-medium text-gray-700">Supply details for selected categories:</p>
                    {fields.map((field, idx) => (
                      <div key={field.id} className="bg-gray-50 rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-3 relative">
                        <div className="md:col-span-3 flex items-center justify-between">
                          <p className="text-sm font-semibold text-gray-800">{field.categoryName}</p>
                          <button type="button"
                            onClick={() => { toggleCat({ _id: field.categoryId, name: field.categoryName }); }}
                            className="text-gray-400 hover:text-red-500 transition-colors">
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <FieldWrap label="Monthly Capacity">
                          <input {...register(`selectedCategories.${idx}.monthlyCapacity.value`)}
                            type="number" min={0} placeholder="e.g. 500"
                            className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-yellow-500 focus:border-transparent" />
                        </FieldWrap>
                        <FieldWrap label="Unit">
                          <select {...register(`selectedCategories.${idx}.monthlyCapacity.unit`)}
                            className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-yellow-500 focus:border-transparent">
                            <option value="units">Units</option>
                            <option value="kg">Kg</option>
                            <option value="litres">Litres</option>
                          </select>
                        </FieldWrap>
                        <FieldWrap label="Lead Time (days)">
                          <input {...register(`selectedCategories.${idx}.leadTimeDays`)}
                            type="number" min={1} defaultValue={7}
                            className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-yellow-500 focus:border-transparent" />
                        </FieldWrap>
                      </div>
                    ))}
                  </div>
                )}

                {/* Custom / unlisted categories */}
                <div className="border-t border-gray-100 pt-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Plus className="h-4 w-4 text-yellow-600" />
                    <p className="text-sm font-medium text-gray-700">Don't see your category in the list?</p>
                  </div>
                  <textarea
                    {...register('customCategories')}
                    rows={2}
                    placeholder="e.g. Industrial Fasteners, Organic Spices, Custom Packaging Materials..."
                    className={`${inputCls} resize-none`}
                  />
                  <p className="text-xs text-gray-400 mt-1">Describe any categories not available in the list above. Our team will map them appropriately.</p>
                </div>
              </div>
            )}
          </div>

          {/* Section 5 — Additional Info */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <SectionHeader title="Additional Information" open={open.additional} onToggle={() => toggle('additional')} />
            {open.additional && (
              <div className="space-y-4">
                <FieldWrap label="About Your Business" error={errors.additionalInfo?.shortBio?.message}>
                  <textarea {...register('additionalInfo.shortBio')} rows={3}
                    placeholder="Brief description of your business (max 500 characters)"
                    className={`${inputCls} resize-none`} />
                  <p className="text-xs text-gray-400 mt-1">{watch('additionalInfo.shortBio')?.length || 0}/500</p>
                </FieldWrap>
                <FieldWrap label="Average Order Value (₹)">
                  <input {...register('additionalInfo.averageOrderValue')} type="number" min={0}
                    placeholder="e.g. 50000" className={inputCls} />
                </FieldWrap>
                <FieldWrap label="References / Existing Clients">
                  <textarea {...register('additionalInfo.references')} rows={2}
                    placeholder="Any existing clients or references you'd like to mention"
                    className={`${inputCls} resize-none`} />
                </FieldWrap>
              </div>
            )}
          </div>

          {/* Confirmation + Submit */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <label className="flex items-start gap-3 cursor-pointer">
              <input {...register('confirmed')} type="checkbox"
                className="mt-0.5 rounded border-gray-300 text-yellow-500 focus:ring-yellow-500 h-4 w-4 flex-shrink-0" />
              <span className="text-sm text-gray-700">
                I confirm that all information provided above is accurate and complete to the best of my knowledge.
              </span>
            </label>
            {errors.confirmed && <p className="text-red-500 text-xs mt-2">{errors.confirmed.message}</p>}

            {submitError && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-700 text-sm">{submitError}</p>
              </div>
            )}

            <button type="submit" disabled={isSubmitting}
              className="mt-5 w-full py-3 bg-yellow-500 text-black font-semibold rounded-lg hover:bg-yellow-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
              {isSubmitting
                ? <><div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" /> Submitting...</>
                : 'Submit Onboarding Request'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
