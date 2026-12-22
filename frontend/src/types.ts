export type CategoryId =
  | 'japan'
  | 'world'
  | 'economy'
  | 'ai_gadget'
  | 'science'
  | 'culture'
  | 'entertainment'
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

export interface SavedArticle extends Article {
  brief_date: string
  saved_at: string
}

export interface TriviaQAItem {
  question: string
  answer: string
}

export interface DailyTrivia {
  title: string
  category_tag: string
  hook?: string
  deep_dive?: string[]
  conversation_tip?: string
  deep_questions?: TriviaQAItem[]
  /** 旧データ互換用 */
  body?: string
}

export interface SavedTrivia extends DailyTrivia {
  id: string
  brief_date: string
  saved_at: string
}

export interface BookRecommendation {
  kind: 'novel' | 'nonfiction'
  title: string
  author: string
  theme_tag: string
  connection: string
  hidden_story: string
}

export type ReadingStatus = 'want' | 'reading' | 'done'

export interface SavedBook extends BookRecommendation {
  id: string
  brief_date: string
  saved_at: string
  status: ReadingStatus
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

export type CategoryVisibility = 'pin' | 'normal' | 'hide'

export type CategoryPreferences = Partial<Record<CategoryId, CategoryVisibility>>

export const ALL_CATEGORIES: { id: CategoryId; label: string; emoji: string }[] = [
  { id: 'japan', label: '日本時事', emoji: '🇯🇵' },
  { id: 'world', label: '世界時事', emoji: '🌍' },
  { id: 'economy', label: '経済・ビジネス', emoji: '💹' },
  { id: 'ai_gadget', label: 'AI・ガジェット', emoji: '🤖' },
  { id: 'science', label: '科学・技術', emoji: '🔬' },
  { id: 'culture', label: 'アート・カルチャー', emoji: '🎨' },
  { id: 'entertainment', label: 'エンタメ', emoji: '🎬' },
  { id: 'sports', label: 'スポーツ', emoji: '🏅' },
  { id: 'discovery', label: '未知の扉', emoji: '🧭' },
]
