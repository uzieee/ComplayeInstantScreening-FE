import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Ship, Search, Anchor, Globe, AlertTriangle, ChevronDown, ChevronRight, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import { maritimeApi, extractError } from '@/services/api'
import { cn } from '@/utils/cn'

// ─── Vessel search result card ───────────────────────────────────────────────
function VesselCard({ vessel }: { vessel: any }) {
  const [expanded, setExpanded] = useState(false)
  const [owners, setOwners] = useState<any[] | null>(null)
  const [loadingOwners, setLoadingOwners] = useState(false)

  const loadOwners = async () => {
    if (owners !== null) { setExpanded(!expanded); return }
    setLoadingOwners(true)
    try {
      const res = await maritimeApi.getOwners(vessel.id)
      setOwners(res.data.owners)
      setExpanded(true)
    } catch {
      setOwners([])
      setExpanded(true)
    } finally {
      setLoadingOwners(false)
    }
  }

  const openAIS = async () => {
    try {
      const res = await maritimeApi.getAIS(vessel.vessel_imo || vessel.id)
      if (res.data?.marinetraffic_url) {
        window.open(res.data.marinetraffic_url, '_blank')
      }
    } catch {
      toast.error('AIS data not available for this vessel')
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="flex items-start gap-3 p-4">
        <div className="w-9 h-9 rounded-lg bg-red-50 flex items-center justify-center shrink-0 mt-0.5">
          <Ship size={16} className="text-red-500" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div>
              <p className="font-semibold text-gray-900 text-sm">{vessel.name}</p>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                {vessel.vessel_imo && (
                  <span className="text-xs text-gray-500">IMO: <span className="font-mono font-medium">{vessel.vessel_imo}</span></span>
                )}
                {vessel.vessel_flag && (
                  <span className="text-xs text-gray-500">Flag: <span className="font-medium">{vessel.vessel_flag}</span></span>
                )}
                {vessel.vessel_type && (
                  <span className="text-xs text-gray-500 capitalize">{vessel.vessel_type}</span>
                )}
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-50 px-2 py-0.5 rounded-full shrink-0">
              <AlertTriangle size={10} />
              SANCTIONED — {vessel.source}
            </span>
          </div>

          {vessel.program && (
            <p className="mt-1.5 text-xs text-gray-500">
              <span className="font-medium">Program:</span> {vessel.program}
            </p>
          )}

          <div className="mt-3 flex items-center gap-2 flex-wrap">
            {vessel.vessel_imo && (
              <button
                onClick={openAIS}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
              >
                <Globe size={11} />
                View AIS Position
              </button>
            )}
            <button
              onClick={loadOwners}
              disabled={loadingOwners}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              <Anchor size={11} />
              {loadingOwners ? 'Loading…' : 'Beneficial Owners'}
              {expanded ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
            </button>
          </div>
        </div>
      </div>

      {/* Owners panel */}
      {expanded && owners !== null && (
        <div className="border-t border-gray-100 bg-gray-50 px-4 py-3">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Linked Beneficial Owners ({owners.length})
          </p>
          {owners.length === 0 ? (
            <p className="text-xs text-gray-400">No linked owner entities found in sanctions database.</p>
          ) : (
            <div className="space-y-1.5">
              {owners.map((o: any, i: number) => (
                <div key={i} className="flex items-center gap-2 text-xs text-gray-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-400 shrink-0" />
                  <span className="font-medium">{o.name}</span>
                  <span className="text-gray-400">· {o.entity_type} · {o.source}</span>
                  {o.country && <span className="text-gray-400">· {o.country}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Provider card ────────────────────────────────────────────────────────────
function ProviderCard({ p }: { p: any }) {
  const statusColors: Record<string, string> = {
    integrated: 'bg-green-50 text-green-700',
    configured: 'bg-blue-50 text-blue-700',
    public: 'bg-gray-100 text-gray-600',
    link_only: 'bg-amber-50 text-amber-700',
    added: 'bg-purple-50 text-purple-700',
  }
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-gray-900 text-sm">{p.name}</p>
          <p className="text-xs text-gray-500 mt-0.5">{p.description}</p>
        </div>
        <span className={cn('text-xs font-medium px-2 py-0.5 rounded-full shrink-0 capitalize', statusColors[p.status] || 'bg-gray-100 text-gray-600')}>
          {p.status?.replace('_', ' ')}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-3 flex-wrap">
        <a href={p.url} target="_blank" rel="noopener noreferrer"
          className="text-xs text-blue-600 hover:underline truncate max-w-[200px]">
          {p.url}
        </a>
        {p.auth_required && (
          <span className="text-xs text-gray-400">Auth: {p.auth_type}</span>
        )}
      </div>
      {p.data_types?.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {p.data_types.map((dt: string) => (
            <span key={dt} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{dt}</span>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Add provider modal ───────────────────────────────────────────────────────
function AddProviderModal({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [form, setForm] = useState({ key: '', name: '', description: '', url: '', auth_required: false, auth_type: '', data_types: '' })
  const mutation = useMutation({
    mutationFn: () => maritimeApi.addProvider({
      ...form,
      data_types: form.data_types.split(',').map(s => s.trim()).filter(Boolean),
    }),
    onSuccess: () => { toast.success('Provider added'); onAdded(); onClose() },
    onError: (err) => toast.error(extractError(err)),
  })
  const f = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(p => ({ ...p, [field]: e.target.value }))

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <h3 className="font-bold text-gray-900 mb-4">Add Maritime Data Provider</h3>
        <div className="space-y-3">
          {[
            { label: 'Key (unique)', field: 'key', placeholder: 'e.g. vessel_finder' },
            { label: 'Name', field: 'name', placeholder: 'e.g. VesselFinder' },
            { label: 'Description', field: 'description', placeholder: 'What data it provides…' },
            { label: 'URL', field: 'url', placeholder: 'https://…' },
            { label: 'Auth type (optional)', field: 'auth_type', placeholder: 'api_key / user_password' },
            { label: 'Data types (comma-separated)', field: 'data_types', placeholder: 'ais_position, port_calls' },
          ].map(({ label, field, placeholder }) => (
            <div key={field}>
              <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
              <input value={(form as any)[field]} onChange={f(field)} placeholder={placeholder}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#F75835]/20 focus:border-[#F75835]" />
            </div>
          ))}
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.auth_required}
              onChange={e => setForm(p => ({ ...p, auth_required: e.target.checked }))}
              className="rounded accent-[#F75835]" />
            <span className="text-sm text-gray-700">Requires authentication</span>
          </label>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer">Cancel</button>
          <button onClick={() => mutation.mutate()} disabled={!form.key || !form.name || mutation.isPending}
            className="px-4 py-2 text-sm font-semibold bg-[#F75835] text-white rounded-lg hover:bg-[#e04e2d] disabled:opacity-50 transition-colors cursor-pointer">
            {mutation.isPending ? 'Adding…' : 'Add Provider'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function MaritimePage() {
  const [tab, setTab] = useState<'search' | 'providers'>('search')
  const [query, setQuery] = useState('')
  const [searchType, setSearchType] = useState<'name' | 'imo'>('name')
  const [submitted, setSubmitted] = useState('')
  const [showAddProvider, setShowAddProvider] = useState(false)

  const searchQuery = useQuery({
    queryKey: ['maritime-vessels', submitted, searchType],
    queryFn: async () => {
      if (!submitted) return { vessels: [], total: 0 }
      const params = searchType === 'imo' ? { imo: submitted } : { name: submitted }
      const res = await maritimeApi.searchVessels(params)
      return res.data
    },
    enabled: !!submitted,
  })

  const providersQuery = useQuery({
    queryKey: ['maritime-providers'],
    queryFn: async () => {
      const res = await maritimeApi.listProviders()
      return res.data.providers
    },
  })

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) setSubmitted(query.trim())
  }

  return (
    <div className="max-w-4xl space-y-4 md:space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg md:text-xl font-bold text-gray-900 flex items-center gap-2">
            <Ship size={20} className="text-[#F75835]" />
            Maritime Screening
          </h2>
          <p className="text-xs md:text-sm text-gray-500 mt-0.5">
            Search sanctioned vessels by name or IMO number across all integrated sanctions lists
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        {(['search', 'providers'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={cn('px-4 py-1.5 text-sm font-medium rounded-lg transition-colors capitalize cursor-pointer',
              tab === t ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700')}>
            {t === 'search' ? 'Vessel Search' : 'Data Providers'}
          </button>
        ))}
      </div>

      {/* ── Vessel Search tab ── */}
      {tab === 'search' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
            <form onSubmit={handleSearch} className="space-y-3">
              <div className="flex gap-2">
                <select value={searchType} onChange={e => setSearchType(e.target.value as 'name' | 'imo')}
                  className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#F75835]/20 focus:border-[#F75835] shrink-0">
                  <option value="name">By Name</option>
                  <option value="imo">By IMO</option>
                </select>
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder={searchType === 'imo' ? 'Enter IMO number (e.g. 9166807)' : 'Enter vessel name…'}
                  className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#F75835]/20 focus:border-[#F75835]"
                />
                <button type="submit" disabled={!query.trim() || searchQuery.isFetching}
                  className="px-5 py-2.5 bg-[#F75835] text-white text-sm font-semibold rounded-xl hover:bg-[#e04e2d] disabled:opacity-50 transition-colors flex items-center gap-2 cursor-pointer shrink-0">
                  <Search size={15} />
                  {searchQuery.isFetching ? 'Searching…' : 'Search'}
                </button>
              </div>
            </form>

            {/* Result summary */}
            {submitted && !searchQuery.isFetching && searchQuery.data && (
              <p className="mt-3 text-xs text-gray-500">
                {searchQuery.data.total === 0
                  ? `No sanctioned vessels found for "${submitted}"`
                  : `${searchQuery.data.total} sanctioned vessel${searchQuery.data.total !== 1 ? 's' : ''} found`}
              </p>
            )}
          </div>

          {/* Results */}
          {searchQuery.isFetching && (
            <div className="flex justify-center py-10">
              <div className="w-8 h-8 rounded-full border-4 border-[#F75835]/20 border-t-[#F75835] animate-spin" />
            </div>
          )}

          {!searchQuery.isFetching && searchQuery.data?.vessels?.length > 0 && (
            <div className="space-y-3">
              {searchQuery.data.vessels.map((v: any) => (
                <VesselCard key={v.id} vessel={v} />
              ))}
            </div>
          )}

          {/* Empty state before first search */}
          {!submitted && (
            <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#F75835]/8 flex items-center justify-center mx-auto mb-4">
                <Ship size={24} className="text-[#F75835]" />
              </div>
              <p className="font-semibold text-gray-900">Search sanctioned vessels</p>
              <p className="text-sm text-gray-400 mt-1 max-w-xs mx-auto">
                Enter a vessel name or IMO number to check against OFAC, EU, UN, UK and other sanctions lists.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ── Providers tab ── */}
      {tab === 'providers' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-gray-500">
              {providersQuery.data?.length ?? 0} data providers configured
            </p>
            <button onClick={() => setShowAddProvider(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium bg-[#F75835] text-white rounded-xl hover:bg-[#e04e2d] transition-colors cursor-pointer">
              <Plus size={14} />
              Add Provider
            </button>
          </div>

          {providersQuery.isLoading ? (
            <div className="flex justify-center py-10">
              <div className="w-8 h-8 rounded-full border-4 border-[#F75835]/20 border-t-[#F75835] animate-spin" />
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {(providersQuery.data || []).map((p: any) => (
                <ProviderCard key={p.name} p={p} />
              ))}
            </div>
          )}
        </div>
      )}

      {showAddProvider && (
        <AddProviderModal
          onClose={() => setShowAddProvider(false)}
          onAdded={() => providersQuery.refetch()}
        />
      )}
    </div>
  )
}
