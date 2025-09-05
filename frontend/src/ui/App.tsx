import React, { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import dayjs from 'dayjs'

const API_URL = (import.meta as any).env.VITE_API_URL || window.location.origin + '/admin'

type Asset = {
  id: string
  title: string
  description?: string
  asset_category: 'Deck' | 'Brochure' | 'One Pager' | 'Case Study' | 'Video' | 'GIF'
  product_name: 'StudioAI' | 'RetailAI' | 'ConverseAI'
  date_created: string
  file: string
}

const categories = ['Deck','Brochure','One Pager','Case Study','Video','GIF'] as const
const products = ['StudioAI','RetailAI','ConverseAI'] as const

export function App() {
  const [assets, setAssets] = useState<Asset[]>([])
  const [loading, setLoading] = useState(true)
  const [qCategory, setQCategory] = useState<string>('')
  const [qProduct, setQProduct] = useState<string>('')
  const [qDate, setQDate] = useState<string>('')

  useEffect(() => {
    const fetchAssets = async () => {
      setLoading(true)
      try {
        const params: any = { fields: '*,file.*', sort: '-date_created' }
        const filters: any = {}
        if (qCategory) filters.asset_category = { _eq: qCategory }
        if (qProduct) filters.product_name = { _eq: qProduct }
        if (qDate) filters.date_created = { _gte: qDate, _lt: dayjs(qDate).add(1,'day').format('YYYY-MM-DD') }
        if (Object.keys(filters).length > 0) params.filter = JSON.stringify(filters)
        const { data } = await axios.get(`${API_URL}/items/assets`, { params })
        setAssets(data.data)
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    fetchAssets()
  }, [qCategory, qProduct, qDate])

  const openAdmin = () => {
    window.open(`${API_URL}/admin`, '_blank')
  }

  return (
    <div className="container">
      <header>
        <h2>Marketing Asset Library</h2>
        <div style={{display:'flex', gap:8}}>
          <a className="admin-link" href={`${API_URL}`} target="_blank" rel="noreferrer">Open Admin</a>
        </div>
      </header>

      <div className="filters">
        <select value={qCategory} onChange={e=>setQCategory(e.target.value)}>
          <option value="">All Categories</option>
          {categories.map(c=> <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={qProduct} onChange={e=>setQProduct(e.target.value)}>
          <option value="">All Products</option>
          {products.map(p=> <option key={p} value={p}>{p}</option>)}
        </select>
        <input type="date" value={qDate} onChange={e=>setQDate(e.target.value)} />
      </div>

      {loading ? <div className="empty">Loading...</div> : (
        assets.length === 0 ? <div className="empty">No assets found</div> : (
          <div className="card-grid">
            {assets.map(a => (
              <div key={a.id} className="card">
                <div className="thumb">
                  <span>{a.asset_category}</span>
                </div>
                <div className="content">
                  <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                    <div style={{fontWeight:600}}>{a.title}</div>
                    <span className="badge">{a.product_name}</span>
                  </div>
                  <div style={{opacity:0.8, fontSize:12, marginTop:4}}>
                    {dayjs(a.date_created).format('YYYY-MM-DD')}
                  </div>
                  {a.file && (
                    <div style={{marginTop:8}}>
                      <iframe title={a.title} className="preview" src={`${API_URL}/assets/${a.file}?key=preview`} />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  )
}

