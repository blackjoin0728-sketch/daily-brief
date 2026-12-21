export type CategoryId =
  | 'japan'
  | 'world'
  | 'economy'
  | 'ai_gadget'
  | 'science'
  | 'culture'
  | 'sports'
  | 'discovery'

export interface SourceLink {
  name: string
  url: string
  lang: 'ja' | 'en' | string
  original_title?: string
}

export interface Article {
  id: string
  category: CategoryId
  category_label: string
  category_emoji: string
  is_top3: boolean
  title: string
  summary_points: string[]
  why_it_matters: string
  keywords: string[]
  image_url?: string
  sources: SourceLink[]
}

export interface DailyTrivia {
  title: string
  category_tag: string
  hook?: string
  deep_dive?: string[]
  conversation_tip?: string
  /** 旧データ互換用 */
  body?: string
}

export interface BookRecommendation {
  kind: 'novel' | 'nonfiction'
  title: string
  author: string
  theme_tag: string
  connection: string
  hidden_story: string
}

export interface DailyBriefData {
  date: string
  generated_at: string
  model: string
  total_fetched: number
  editor_note: string
  articles: Article[]
  daily_trivia: DailyTrivia
  book_recommendations?: BookRecommendation[]
}

export interface ArchiveIndex {
  latest: string
  dates: string[]
}
