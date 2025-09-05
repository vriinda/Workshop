import React, { useEffect, useMemo, useState } from 'react'

type AssetItem = {
  id: string
  title: string
  description?: string
  asset_category?: string
  product_name?: string
  date_created?: string
  file: string
}

const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL as string
const ASSETS_URL = import.meta.env.VITE_ASSETS_URL as string
const TEAM_API_TOKEN = import.meta.env.VITE_TEAM_API_TOKEN as string

const categories = ['Deck','Brochure','One Pager','Case Study','Video','GIF']
const products = ['StudioAI','RetailAI','ConverseAI']

export const App: React.FC = () => {
  const [items, setItems] = useState<AssetItem[]>([])
  const [qCategory, setQCategory] = useState<string>('')
  const [qProduct, setQProduct] = useState<string>('')
  const [qDate, setQDate] = useState<string>('')
  const [qText, setQText] = useState<string>('')
  const [loading, setLoading] = useState<boolean>(false)

  const filterParams = useMemo(() => {
    const filter: Record<string, any> = {}
    if (qCategory) filter['asset_category'] = { _eq: qCategory }
    if (qProduct) filter['product_name'] = { _eq: qProduct }
    if (qDate) filter['date_created'] = { _gte: qDate }
    if (qText) filter['_or'] = [
      { title: { _contains: qText } },
      { description: { _contains: qText } }
    ]
    return filter
  }, [qCategory, qProduct, qDate, qText])

  useEffect(() => {
    const controller = new AbortController()
    const fetchData = async () => {
      setLoading(true)
      try {
        const params = new URLSearchParams()
        params.set('fields', '*,file.id,file.type,file.filename_download,file.width,file.height,file.duration')
        params.set('sort', '-date_created')
        params.set('limit', '100')
        if (Object.keys(filterParams).length > 0) {
          params.set('filter', JSON.stringify(filterParams))
        }
        const res = await fetch(`${DIRECTUS_URL}/items/assets?${params.toString()}`, {
          headers: {
            Authorization: `Bearer ${TEAM_API_TOKEN}`
          },
          signal: controller.signal
        })
        const json = await res.json()
        setItems(json.data || [])
      } catch (e) {
        if (!(e instanceof DOMException)) console.error(e)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
    return () => controller.abort()
  }, [filterParams])

  return (
    <div className="container" style={{ paddingTop: 16, paddingBottom: 32 }}>
      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div className="filters">
          <select value={qCategory} onChange={e => setQCategory(e.target.value)}>
            <option value="">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={qProduct} onChange={e => setQProduct(e.target.value)}>
            <option value="">All Products</option>
            {products.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <input type="date" value={qDate} onChange={e => setQDate(e.target.value)} />
          <input placeholder="Search title/description" value={qText} onChange={e => setQText(e.target.value)} />
          <div></div>
          <div></div>
        </div>
      </div>

      {loading && <p>Loading…</p>}

      <div className="grid">
        {items.map((it) => (
          <AssetCard key={it.id} item={it} />
        ))}
      </div>
    </div>
  )
}

const AssetCard: React.FC<{ item: AssetItem }> = ({ item }) => {
  const fileId = (item as any).file?.id || item.file
  const fileType = (item as any).file?.type as string | undefined
  const thumbUrl = `${ASSETS_URL}/assets/${fileId}?key=system-large-cover`
  const viewUrl = `${ASSETS_URL}/assets/${fileId}`

  const isVideo = fileType?.startsWith('video/')
  const isImage = fileType?.startsWith('image/')
  const isPdf = fileType === 'application/pdf'

  return (
    <div className="card">
      {isImage ? (
        <img className="preview" src={thumbUrl} alt={item.title} draggable={false} />
      ) : isVideo ? (
        <video className="preview" src={viewUrl} muted playsInline controls={false} preload="metadata" />
      ) : isPdf ? (
        <iframe className="preview-frame" src={`${viewUrl}#toolbar=0&navpanes=0`} />
      ) : (
        <div className="preview" />
      )}
      <div className="card-body">
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
          {item.asset_category && <span className="badge">{item.asset_category}</span>}
          {item.product_name && <span className="badge">{item.product_name}</span>}
          {item.date_created && <span className="badge">{new Date(item.date_created).toLocaleDateString()}</span>}
        </div>
        <div style={{ fontWeight: 600 }}>{item.title}</div>
        {item.description && <div className="muted" style={{ marginTop: 4 }}>{item.description}</div>}
      </div>
    </div>
  )
}

