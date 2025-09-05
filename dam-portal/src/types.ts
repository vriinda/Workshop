export type AssetCategory =
  | 'Deck'
  | 'Brochure'
  | 'One Pager'
  | 'Case Study'
  | 'Video'
  | 'GiF'

export type ProductName = 'StudioAI' | 'RetailAI' | 'ConverseAI'

export interface MarketingAsset {
  id: string
  title: string
  category: AssetCategory
  product: ProductName
  createdAt: string
  url: string
  description?: string
}

export interface AssetFilters {
  category?: AssetCategory | 'All'
  product?: ProductName | 'All'
  startDate?: string
  endDate?: string
  query?: string
}

