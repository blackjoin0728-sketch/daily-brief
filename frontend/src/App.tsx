import { Bookmark, BookOpen, Calendar, CheckCircle2, Lightbulb, Moon, RefreshCw, Sparkles, Sun } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArticleCard } from './components/ArticleCard'
import { BookShelfCard } from './components/BookShelfCard'
import { IosInstallHint } from './components/IosInstallHint'
import { PaperMap } from './components/PaperMap'
import { TriviaCard } from './components/TriviaCard'
import { useLocalStorage } from './hooks/useLocalStorage'
import type { ArchiveIndex, CategoryId, DailyBriefData } from './types'

type FilterKey = 'all' | 'top3' | 'bookmarked' | CategoryId

function formatDisplayDate(dateStr: string): string {
  const parts = dateStr.split('-').map(Number)
  if (parts.length !== 3) return dateStr
  const d = new Date(parts[0], parts[1] - 1, parts[2])
  const weekdays = ['日', '月', '火', '水', '木', '金', '土']
  return `${parts[0]}年${parts[1]}月${parts[2]}日（${weekdays[d.getDay()]}）`
}

function formatTime(isoStr: string): string {
  try {
    const d = new Date(isoStr)
    return d.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

export function App() {
  const [brief, setBrief] = useState<DailyBriefData | null>(null)
  const [archive, setArchive] = useState<ArchiveIndex | null>(null)
  const [selectedDate, setSelectedDate] = useState<string>('latest')
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all')
  const [loading, setLoading] = useState<boolean>(true)
  const [refreshing, setRefreshing] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const [readIds, setReadIds] = useLocalStorage<string[]>('daily-brief-read-ids', [])
  const [bookmarkedIds, setBookmarkedIds] = useLocalStorage<string[]>('daily-brief-bookmarks', [])
  const [theme, setTheme] = useLocalStorage<'light' | 'dark'>(
    'daily-brief-theme',
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  )

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }, [theme])

  const loadData = useCallback(async (targetDate: string, isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }
    setError(null)

    const cacheBust = `?t=${Date.now()}`
    try {
      const [briefRes, indexRes] = await Promise.all([
        fetch(`./data/${targetDate}.json${cacheBust}`, { cache: 'no-store' }),
        fetch(`./data/index.json${cacheBust}`, { cache: 'no-store' }).catch(() => null),
      ])

      if (!briefRes.ok) {
        throw new Error(`データの読み込みに失敗しました (${briefRes.status})`)
      }
      const briefJson = (await briefRes.json()) as DailyBriefData
      setBrief(briefJson)

      if (indexRes && indexRes.ok) {
        const indexJson = (await indexRes.json()) as ArchiveIndex
        setArchive(indexJson)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ニュースデータの取得中にエラーが発生しました。')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadData(selectedDate)
  }, [selectedDate, loadData])

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && selectedDate === 'latest') {
        loadData('latest', true)
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [selectedDate, loadData])

  const readSet = useMemo(() => new Set(readIds), [readIds])
  const bookmarkSet = useMemo(() => new Set(bookmarkedIds), [bookmarkedIds])

  const toggleRead = useCallback(
    (id: string) => {
      setReadIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
    },
    [setReadIds]
  )

  const toggleBookmark = useCallback(
    (id: string) => {
      setBookmarkedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
    },
    [setBookmarkedIds]
  )

  // 目次から記事へジャンプ（絞り込み中なら全表示に戻してからスクロール）
  const handleJumpToArticle = useCallback((articleId: string) => {
    setActiveFilter('all')
    requestAnimationFrame(() => {
      const el = document.getElementById(`article-${articleId}`)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    })
  }, [])

  const topRankMap = useMemo(() => {
    const map = new Map<string, number>()
    if (!brief) return map
    let rank = 1
    for (const art of brief.articles) {
      if (art.is_top3 && rank <= 3) {
        map.set(art.id, rank++)
      }
    }
    return map
  }, [brief])

  const categoryTabs = useMemo(() => {
    if (!brief) return []
    const seen = new Map<CategoryId, { label: string; emoji: string; count: number }>()
    for (const art of brief.articles) {
      const existing = seen.get(art.category)
      if (existing) {
        existing.count += 1
      } else {
        seen.set(art.category, { label: art.category_label, emoji: art.category_emoji, count: 1 })
      }
    }
    return Array.from(seen.entries()).map(([id, meta]) => ({ id, ...meta }))
  }, [brief])

  const filteredArticles = useMemo(() => {
    if (!brief) return []
    if (activeFilter === 'all') return brief.articles
    if (activeFilter === 'top3') return brief.articles.filter((a) => a.is_top3)
    if (activeFilter === 'bookmarked') return brief.articles.filter((a) => bookmarkSet.has(a.id))
    return brief.articles.filter((a) => a.category === activeFilter)
  }, [brief, activeFilter, bookmarkSet])

  const unreadCount = useMemo(() => {
    if (!brief) return 0
    return brief.articles.filter((a) => !readSet.has(a.id)).length
  }, [brief, readSet])

  const bookmarkedInCurrentCount = useMemo(() => {
    if (!brief) return 0
    return brief.articles.filter((a) => bookmarkSet.has(a.id)).length
  }, [brief, bookmarkSet])

  return (
    <div className="min-h-screen bg-[#faf9f6] text-stone-900 transition-colors dark:bg-[#111318] dark:text-stone-100">
      {/* 固定ヘッダー（朝刊マストヘッド） */}
      <header className="safe-top sticky top-0 z-30 border-b border-stone-200/80 bg-[#faf9f6]/92 backdrop-blur-md dark:border-stone-800/80 dark:bg-[#111318]/92">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 pb-3">
          <div>
            <div className="flex items-baseline gap-2">
              <h1 className="font-editorial text-xl font-bold tracking-tight text-stone-900 sm:text-2xl dark:text-stone-50">
                Daily Brief
              </h1>
              <span className="text-[11px] font-medium tracking-widest text-stone-400 uppercase dark:text-stone-500">
                Morning Edition
              </span>
            </div>
            {brief && (
              <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                {formatDisplayDate(brief.date)}
                {brief.generated_at && <span className="ml-2 opacity-80">{formatTime(brief.generated_at)} 更新</span>}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1">
            {brief?.daily_trivia && (
              <a
                href="#daily-trivia"
                aria-label="今日の豆知識へ移動"
                className="flex h-9 w-9 items-center justify-center rounded-full text-amber-600 transition-colors hover:bg-amber-100/70 dark:text-amber-400 dark:hover:bg-amber-900/30"
              >
                <Lightbulb className="h-4 w-4" />
              </a>
            )}

            {brief?.book_recommendations && brief.book_recommendations.length > 0 && (
              <a
                href="#book-recommendations"
                aria-label="今日のおすすめ本へ移動"
                className="flex h-9 w-9 items-center justify-center rounded-full text-emerald-600 transition-colors hover:bg-emerald-100/70 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
              >
                <BookOpen className="h-4 w-4" />
              </a>
            )}

            <button
              type="button"
              onClick={() => loadData(selectedDate, true)}
              disabled={refreshing}
              aria-label="最新ニュースを再読み込み"
              className="flex h-9 w-9 items-center justify-center rounded-full text-stone-600 transition-colors hover:bg-stone-200/70 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label="テーマを切り替え"
              className="flex h-9 w-9 items-center justify-center rounded-full text-stone-600 transition-colors hover:bg-stone-200/70 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="safe-bottom mx-auto max-w-2xl px-4 pt-4">
        <IosInstallHint />

        {loading && (
          <div className="space-y-4 py-8">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-48 animate-pulse rounded-2xl border border-stone-200 bg-white/70 dark:border-stone-800 dark:bg-stone-900/50"
              />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-900/60 dark:bg-rose-950/30">
            <p className="mb-3 text-sm font-medium text-rose-700 dark:text-rose-300">{error}</p>
            <button
              type="button"
              onClick={() => loadData(selectedDate)}
              className="rounded-full bg-stone-900 px-4 py-2 text-xs font-medium text-white dark:bg-stone-100 dark:text-stone-900"
            >
              再試行する
            </button>
          </div>
        )}

        {!loading && !error && brief && (
          <>
            {/* サマリーバー：アーカイブ切替 & 未読ステータス */}
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
              <div className="flex items-center gap-2">
                {archive && archive.dates.length > 1 ? (
                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 font-medium text-stone-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200">
                    <Calendar className="h-3.5 w-3.5 text-stone-400" />
                    <select
                      value={selectedDate === 'latest' ? archive.latest : selectedDate}
                      onChange={(e) => {
                        setSelectedDate(e.target.value)
                        setActiveFilter('all')
                      }}
                      className="bg-transparent focus:outline-none"
                    >
                      {archive.dates.map((d) => (
                        <option key={d} value={d} className="bg-white text-stone-900 dark:bg-stone-900 dark:text-stone-100">
                          {d}{d === archive.latest ? '（最新）' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {brief.total_fetched}件の国内外記事から{brief.articles.length}件を厳選
                  </span>
                )}
              </div>

              <div className="inline-flex items-center gap-1.5 font-medium">
                {unreadCount === 0 ? (
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    今日の朝刊を読了！
                  </span>
                ) : (
                  <span>残り未読 {unreadCount} / {brief.articles.length}件</span>
                )}
              </div>
            </div>

            {/* 編集長のひとこと */}
            {brief.editor_note && (
              <div className="mb-4 rounded-2xl border border-stone-200/80 bg-white/80 px-4 py-3 text-[13.5px] leading-relaxed text-stone-700 dark:border-stone-800 dark:bg-[#161a22] dark:text-stone-300">
                <span className="mr-1.5 font-bold text-stone-900 dark:text-stone-100">今朝のまとめ：</span>
                {brief.editor_note}
              </div>
            )}

            {/* 図解付き紙面マップ（ビジュアル目次） */}
            <PaperMap
              articles={brief.articles}
              trivia={brief.daily_trivia}
              books={brief.book_recommendations}
              readSet={readSet}
              onJumpToArticle={handleJumpToArticle}
            />

            {/* カテゴリフィルタ（横スクロール） */}
            <nav
              aria-label="カテゴリ絞り込み"
              className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1"
            >
              <FilterPill
                active={activeFilter === 'all'}
                onClick={() => setActiveFilter('all')}
                label={`すべて (${brief.articles.length})`}
              />
              <FilterPill
                active={activeFilter === 'top3'}
                onClick={() => setActiveFilter('top3')}
                icon={<Sparkles className="h-3.5 w-3.5 text-amber-500" />}
                label="TOP 3"
              />
              {bookmarkedInCurrentCount > 0 && (
                <FilterPill
                  active={activeFilter === 'bookmarked'}
                  onClick={() => setActiveFilter('bookmarked')}
                  icon={<Bookmark className="h-3.5 w-3.5 text-amber-500" />}
                  label={`保存 (${bookmarkedInCurrentCount})`}
                />
              )}
              {categoryTabs.map((cat) => (
                <FilterPill
                  key={cat.id}
                  active={activeFilter === cat.id}
                  onClick={() => setActiveFilter(cat.id)}
                  label={`${cat.emoji} ${cat.label}`}
                />
              ))}
            </nav>

            {/* ニュースカード一覧 */}
            <section className="space-y-4">
              {filteredArticles.length === 0 ? (
                <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-[#181c24] dark:text-stone-400">
                  該当する記事がありません。
                </div>
              ) : (
                filteredArticles.map((article) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    topRank={topRankMap.get(article.id)}
                    isRead={readSet.has(article.id)}
                    isBookmarked={bookmarkSet.has(article.id)}
                    onToggleRead={toggleRead}
                    onToggleBookmark={toggleBookmark}
                  />
                ))
              )}
            </section>

            {/* 今日の豆知識ミニコラム */}
            {brief.daily_trivia && (
              <div className="mt-6">
                <TriviaCard trivia={brief.daily_trivia} />
              </div>
            )}

            {/* 今日のおすすめ本（小説1冊＋知識系1冊） */}
            {brief.book_recommendations && brief.book_recommendations.length > 0 && (
              <div className="mt-6">
                <BookShelfCard books={brief.book_recommendations} />
              </div>
            )}

            {/* フッター */}
            <footer className="mt-8 border-t border-stone-200/80 pt-5 text-center text-xs text-stone-400 dark:border-stone-800 dark:text-stone-500">
              <p>Daily Brief — アルゴリズムフリーの個人用朝刊</p>
              <p className="mt-1 opacity-80">Curated by {brief.model} from {brief.total_fetched} RSS items</p>
            </footer>
          </>
        )}
      </main>
    </div>
  )
}

interface FilterPillProps {
  active: boolean
  onClick: () => void
  label: string
  icon?: React.ReactNode
}

function FilterPill({ active, onClick, label, icon }: FilterPillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all active:scale-95 ${
        active
          ? 'border-stone-900 bg-stone-900 text-white shadow-xs dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900'
          : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:bg-stone-50 dark:border-stone-800 dark:bg-[#181c24] dark:text-stone-300 dark:hover:border-stone-700'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}

export default App
