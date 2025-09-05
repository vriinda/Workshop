import { useMemo, useState } from 'react'
import './App.css'
import type { AssetFilters, AssetCategory, ProductName, MarketingAsset } from './types'
import { marketingAssets } from './assets'

const categories: (AssetCategory | 'All')[] = [
  'All',
  'Deck',
  'Brochure',
  'One Pager',
  'Case Study',
  'Video',
  'GiF',
]

const products: (ProductName | 'All')[] = ['All', 'StudioAI', 'RetailAI', 'ConverseAI']

function formatDate(isoDate: string): string {
  const date = new Date(isoDate)
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  })
}

function App() {
  const [filters, setFilters] = useState<AssetFilters>({
    category: 'All',
    product: 'All',
    startDate: '',
    endDate: '',
    query: '',
  })

  const filtered: MarketingAsset[] = useMemo(() => {
    return marketingAssets.filter((asset) => {
      if (filters.category && filters.category !== 'All' && asset.category !== filters.category) {
        return false
      }
      if (filters.product && filters.product !== 'All' && asset.product !== filters.product) {
        return false
      }
      if (filters.startDate && new Date(asset.createdAt) < new Date(filters.startDate)) {
        return false
      }
      if (filters.endDate && new Date(asset.createdAt) > new Date(filters.endDate)) {
        return false
      }
      if (filters.query) {
        const q = filters.query.toLowerCase()
        const haystack = `${asset.title} ${asset.description ?? ''}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }, [filters])

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto', padding: '2rem', textAlign: 'left' }}>
      <h1 style={{ marginBottom: '1rem' }}>Marketing DAM</h1>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '0.75rem',
          marginBottom: '1rem',
          alignItems: 'end',
        }}
      >
        <div>
          <label htmlFor="category" style={{ display: 'block', fontWeight: 600 }}>Category</label>
          <select
            id="category"
            value={filters.category ?? 'All'}
            onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value as AssetCategory | 'All' }))}
            style={{ width: '100%', padding: '0.5rem' }}
          >
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="product" style={{ display: 'block', fontWeight: 600 }}>Product</label>
          <select
            id="product"
            value={filters.product ?? 'All'}
            onChange={(e) => setFilters((f) => ({ ...f, product: e.target.value as ProductName | 'All' }))}
            style={{ width: '100%', padding: '0.5rem' }}
          >
            {products.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="startDate" style={{ display: 'block', fontWeight: 600 }}>Created After</label>
          <input
            id="startDate"
            type="date"
            value={filters.startDate ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
            style={{ width: '100%', padding: '0.5rem' }}
          />
        </div>

        <div>
          <label htmlFor="endDate" style={{ display: 'block', fontWeight: 600 }}>Created Before</label>
          <input
            id="endDate"
            type="date"
            value={filters.endDate ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
            style={{ width: '100%', padding: '0.5rem' }}
          />
        </div>

        <div>
          <label htmlFor="query" style={{ display: 'block', fontWeight: 600 }}>Search</label>
          <input
            id="query"
            placeholder="Title or description..."
            value={filters.query ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
            style={{ width: '100%', padding: '0.5rem' }}
          />
        </div>

        <button
          onClick={() => setFilters({ category: 'All', product: 'All', startDate: '', endDate: '', query: '' })}
          style={{ padding: '0.65rem 0.8rem', height: 40 }}
        >
          Reset
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
        <div>
          <strong>{filtered.length}</strong> result{filtered.length === 1 ? '' : 's'}
        </div>
      </div>

      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.75rem' }}>
        {filtered.map((asset) => (
          <li
            key={asset.id}
            style={{
              border: '1px solid #e2e8f0',
              borderRadius: 8,
              padding: '0.9rem 1rem',
              display: 'grid',
              gridTemplateColumns: '1fr auto',
              gap: '0.5rem',
              alignItems: 'center',
              background: '#fff',
            }}
          >
            <div>
              <div style={{ fontWeight: 700 }}>{asset.title}</div>
              <div style={{ color: '#475569', fontSize: 14 }}>
                {asset.category} • {asset.product} • {formatDate(asset.createdAt)}
              </div>
              {asset.description && (
                <div style={{ color: '#334155', fontSize: 14, marginTop: 4 }}>{asset.description}</div>
              )}
            </div>
            <div>
              <a
                href={asset.url}
                target="_blank"
                rel="noreferrer noopener"
                style={{
                  textDecoration: 'none',
                  background: '#111827',
                  color: 'white',
                  padding: '0.5rem 0.75rem',
                  borderRadius: 6,
                  fontWeight: 600,
                }}
              >
                Open Asset
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default App
