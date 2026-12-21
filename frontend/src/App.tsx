import {
  Bookmark,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Lightbulb,
  Moon,
  Newspaper,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArticleCard } from './components/ArticleCard'
import { BookShelfCard, makeBookKey } from './components/BookShelfCard'
import { IosInstallHint } from './components/IosInstallHint'
import { PaperMap } from './components/PaperMap'
import { ReadingListView } from './components/ReadingListView'
import { SavedArticlesView } from './components/SavedArticlesView'
import { SettingsView } from './components/SettingsView'
import { TriviaCard } from './components/TriviaCard'
import { TriviaCollectionView } from './components/TriviaCollectionView'
import { useLocalStorage } from './hooks/useLocalStorage'
import type {
  ArchiveIndex,
  Article,
  BookRecommendation,
  CategoryId,
  CategoryPreferences,
  CategoryVisibility,
  DailyBriefData,
  ReadingStatus,
  SavedArticle,
  SavedBook,
  SavedTrivia,
} from './types'

type FilterKey = 'all' | 'top3' | CategoryId
type MainTab = 'brief' | 'saved' | 'trivia' | 'books' | 'settings'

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
  const [activeTab, setActiveTab] = useState<MainTab>('brief')
  const [brief, setBrief] = useState<DailyBriefData | null>(null)
  const [archive, setArchive] = useState<ArchiveIndex | null>(null)
  const [selectedDate, setSelectedDate] = useState<string>('latest')
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all')
  const [showHiddenArticles, setShowHiddenArticles] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [refreshing, setRefreshing] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const [readIds, setReadIds] = useLocalStorage<string[]>('daily-brief-read-ids', [])
  const [savedArticles, setSavedArticles] = useLocalStorage<SavedArticle[]>('daily-brief-saved-articles', [])
  const [savedTrivias, setSavedTrivias] = useLocalStorage<SavedTrivia[]>('daily-brief-saved-trivias', [])
  const [savedBooks, setSavedBooks] = useLocalStorage<SavedBook[]>('daily-brief-saved-books', [])
  const [categoryPrefs, setCategoryPrefs] = useLocalStorage<CategoryPreferences>('daily-brief-category-prefs', {})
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

  // 旧バージョン（IDのみ保存）から新しい保存記事形式へ自動移行
  useEffect(() => {
    if (!brief) return
    try {
      const legacyRaw = window.localStorage.getItem('daily-brief-bookmarks')
      if (!legacyRaw) return
      const legacyIds = JSON.parse(legacyRaw) as string[]
      if (Array.isArray(legacyIds) && legacyIds.length > 0) {
        setSavedArticles((prev) => {
          const existingIds = new Set(prev.map((a) => a.id))
          const migrated: SavedArticle[] = brief.articles
            .filter((a) => legacyIds.includes(a.id) && !existingIds.has(a.id))
            .map((a) => ({ ...a, brief_date: brief.date, saved_at: new Date().toISOString() }))
          return migrated.length > 0 ? [...migrated, ...prev] : prev
        })
      }
      window.localStorage.removeItem('daily-brief-bookmarks')
    } catch {
      // ignore
    }
  }, [brief, setSavedArticles])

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
  const savedArticleIdSet = useMemo(() => new Set(savedArticles.map((a) => a.id)), [savedArticles])

  const toggleRead = useCallback(
    (id: string) => {
      setReadIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
    },
    [setReadIds]
  )

  const toggleBookmarkArticle = useCallback(
    (article: Article) => {
      setSavedArticles((prev) => {
        if (prev.some((a) => a.id === article.id)) {
          return prev.filter((a) => a.id !== article.id)
        }
        const entry: SavedArticle = {
          ...article,
          brief_date: brief?.date ?? article.id.slice(0, 10),
          saved_at: new Date().toISOString(),
        }
        return [entry, ...prev]
      })
    },
    [brief, setSavedArticles]
  )

  const removeSavedArticleById = useCallback(
    (id: string) => {
      setSavedArticles((prev) => prev.filter((a) => a.id !== id))
    },
    [setSavedArticles]
  )

  // 豆知識の雑学帳保存（日付＋タイトルで一意ID化）
  const currentTriviaId = brief?.daily_trivia ? `${brief.date}::${brief.daily_trivia.title}` : ''
  const isCurrentTriviaSaved = useMemo(
    () => Boolean(currentTriviaId) && savedTrivias.some((t) => t.id === currentTriviaId),
    [currentTriviaId, savedTrivias]
  )

  const toggleSaveCurrentTrivia = useCallback(() => {
    if (!brief?.daily_trivia) return
    const id = `${brief.date}::${brief.daily_trivia.title}`
    setSavedTrivias((prev) => {
      if (prev.some((t) => t.id === id)) {
        return prev.filter((t) => t.id !== id)
      }
      const entry: SavedTrivia = {
        ...brief.daily_trivia,
        id,
        brief_date: brief.date,
        saved_at: new Date().toISOString(),
      }
      return [entry, ...prev]
    })
  }, [brief, setSavedTrivias])

  const removeSavedTrivia = useCallback(
    (id: string) => {
      setSavedTrivias((prev) => prev.filter((t) => t.id !== id))
    },
    [setSavedTrivias]
  )

  // おすすめ本の積読帳保存・ステータス管理
  const savedBookKeySet = useMemo(() => new Set(savedBooks.map((b) => makeBookKey(b))), [savedBooks])

  const toggleSaveBook = useCallback(
    (book: BookRecommendation) => {
      const key = makeBookKey(book)
      setSavedBooks((prev) => {
        if (prev.some((b) => makeBookKey(b) === key)) {
          return prev.filter((b) => makeBookKey(b) !== key)
        }
        const entry: SavedBook = {
          ...book,
          id: key,
          brief_date: brief?.date ?? new Date().toISOString().slice(0, 10),
          saved_at: new Date().toISOString(),
          status: 'want',
        }
        return [entry, ...prev]
      })
    },
    [brief, setSavedBooks]
  )

  const updateBookStatus = useCallback(
    (id: string, status: ReadingStatus) => {
      setSavedBooks((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)))
    },
    [setSavedBooks]
  )

  const removeSavedBook = useCallback(
    (id: string) => {
      setSavedBooks((prev) => prev.filter((b) => b.id !== id))
    },
    [setSavedBooks]
  )

  const handleChangeCategoryPref = useCallback(
    (cat: CategoryId, visibility: CategoryVisibility) => {
      setCategoryPrefs((prev) => ({ ...prev, [cat]: visibility }))
    },
    [setCategoryPrefs]
  )

  const handleResetCategoryPrefs = useCallback(() => {
    setCategoryPrefs({})
  }, [setCategoryPrefs])

  const handleJumpToArticle = useCallback((articleId: string) => {
    setActiveFilter('all')
    setShowHiddenArticles(true)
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

  // カテゴリ表示設定（方法A）に基づく並び替えと折りたたみ分類
  const { visibleArticles, hiddenArticles } = useMemo(() => {
    if (!brief) return { visibleArticles: [] as Article[], hiddenArticles: [] as Article[] }

    if (activeFilter !== 'all') {
      const filtered =
        activeFilter === 'top3'
          ? brief.articles.filter((a) => a.is_top3)
          : brief.articles.filter((a) => a.category === activeFilter)
      return { visibleArticles: filtered, hiddenArticles: [] as Article[] }
    }

    const pinned: Article[] = []
    const normal: Article[] = []
    const hidden: Article[] = []

    for (const art of brief.articles) {
      const pref = categoryPrefs[art.category] ?? 'normal'
      if (pref === 'hide') {
        hidden.push(art)
      } else if (pref === 'pin') {
        pinned.push(art)
      } else {
        normal.push(art)
      }
    }

    // 優先設定がある場合は「TOP3 → 優先カテゴリ → 標準」の順に自然に並べる
    const top3Visible = [...pinned, ...normal].filter((a) => a.is_top3)
    const nonTop3Pinned = pinned.filter((a) => !a.is_top3)
    const nonTop3Normal = normal.filter((a) => !a.is_top3)

    return {
      visibleArticles: [...top3Visible, ...nonTop3Pinned, ...nonTop3Normal],
      hiddenArticles: hidden,
    }
  }, [brief, activeFilter, categoryPrefs])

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

  const unreadCount = useMemo(() => {
    if (!brief) return 0
    return brief.articles.filter((a) => !readSet.has(a.id)).length
  }, [brief, readSet])

  // アーカイブの前日・翌日ナビゲーション
  const currentArchiveIndex = useMemo(() => {
    if (!archive || !brief) return -1
    const key = selectedDate === 'latest' ? archive.latest : selectedDate
    return archive.dates.indexOf(key)
  }, [archive, brief, selectedDate])

  const hasOlderDate = Boolean(archive && currentArchiveIndex >= 0 && currentArchiveIndex < archive.dates.length - 1)
  const hasNewerDate = Boolean(archive && currentArchiveIndex > 0)

  const goOlderDate = () => {
    if (!archive || !hasOlderDate) return
    setSelectedDate(archive.dates[currentArchiveIndex + 1])
    setActiveFilter('all')
  }

  const goNewerDate = () => {
    if (!archive || !hasNewerDate) return
    setSelectedDate(archive.dates[currentArchiveIndex - 1])
    setActiveFilter('all')
  }

  return (
    <div className="min-h-screen bg-[#faf9f6] pb-24 text-stone-900 transition-colors dark:bg-[#111318] dark:text-stone-100">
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
            {activeTab === 'brief' && brief?.book_recommendations && brief.book_recommendations.length > 0 && (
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

      <main className="mx-auto max-w-2xl px-4 pt-4">
        {activeTab === 'saved' && (
          <SavedArticlesView
            savedArticles={savedArticles}
            readSet={readSet}
            onToggleRead={toggleRead}
            onRemoveArticle={removeSavedArticleById}
            onClearAll={() => setSavedArticles([])}
          />
        )}

        {activeTab === 'trivia' && (
          <TriviaCollectionView savedTrivias={savedTrivias} onRemoveTrivia={removeSavedTrivia} />
        )}

        {activeTab === 'books' && (
          <ReadingListView
            savedBooks={savedBooks}
            onUpdateStatus={updateBookStatus}
            onRemoveBook={removeSavedBook}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            preferences={categoryPrefs}
            onChangePreference={handleChangeCategoryPref}
            onResetPreferences={handleResetCategoryPrefs}
          />
        )}

        {activeTab === 'brief' && (
          <>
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
                {/* サマリーバー：アーカイブ切替（前日/翌日ボタン付き） & 未読ステータス */}
                <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <div className="flex items-center gap-1.5">
                    {archive && archive.dates.length > 1 ? (
                      <>
                        <button
                          type="button"
                          onClick={goOlderDate}
                          disabled={!hasOlderDate}
                          aria-label="前の日の朝刊へ"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 disabled:opacity-35 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <label className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 font-medium text-stone-700 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200">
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
                              <option
                                key={d}
                                value={d}
                                className="bg-white text-stone-900 dark:bg-stone-900 dark:text-stone-100"
                              >
                                {d}
                                {d === archive.latest ? '（最新）' : ''}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button
                          type="button"
                          onClick={goNewerDate}
                          disabled={!hasNewerDate}
                          aria-label="次の日の朝刊へ"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 disabled:opacity-35 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {brief.total_fetched}件から{brief.articles.length}件を厳選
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
                      <span>
                        残り未読 {unreadCount} / {brief.articles.length}件
                      </span>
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
                  {visibleArticles.length === 0 ? (
                    <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-[#181c24] dark:text-stone-400">
                      表示対象の記事がありません（表示設定またはカテゴリ絞り込みをご確認ください）。
                    </div>
                  ) : (
                    visibleArticles.map((article) => (
                      <ArticleCard
                        key={article.id}
                        article={article}
                        topRank={topRankMap.get(article.id)}
                        isRead={readSet.has(article.id)}
                        isBookmarked={savedArticleIdSet.has(article.id)}
                        onToggleRead={toggleRead}
                        onToggleBookmark={() => toggleBookmarkArticle(article)}
                      />
                    ))
                  )}
                </section>

                {/* 表示設定で「折畳」にしたカテゴリがある場合の展開トグル */}
                {hiddenArticles.length > 0 && (
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => setShowHiddenArticles((v) => !v)}
                      className="flex w-full items-center justify-between rounded-xl border border-stone-200 bg-white/80 px-4 py-3 text-xs font-semibold text-stone-600 transition-colors hover:bg-stone-50 dark:border-stone-800 dark:bg-[#181c24] dark:text-stone-300"
                    >
                      <span>折りたたんだ分野の記事（{hiddenArticles.length}件）</span>
                      {showHiddenArticles ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                    {showHiddenArticles && (
                      <div className="mt-3 space-y-4">
                        {hiddenArticles.map((article) => (
                          <ArticleCard
                            key={article.id}
                            article={article}
                            topRank={topRankMap.get(article.id)}
                            isRead={readSet.has(article.id)}
                            isBookmarked={savedArticleIdSet.has(article.id)}
                            onToggleRead={toggleRead}
                            onToggleBookmark={() => toggleBookmarkArticle(article)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 今日の豆知識ミニコラム（保存＆ハイブリッド深掘り対応） */}
                {brief.daily_trivia && (
                  <div className="mt-6">
                    <TriviaCard
                      trivia={brief.daily_trivia}
                      briefDate={brief.date}
                      isSaved={isCurrentTriviaSaved}
                      onToggleSave={toggleSaveCurrentTrivia}
                    />
                  </div>
                )}

                {/* 今日のおすすめ本（小説1冊＋知識系1冊・積読帳保存対応） */}
                {brief.book_recommendations && brief.book_recommendations.length > 0 && (
                  <div className="mt-6">
                    <BookShelfCard
                      books={brief.book_recommendations}
                      savedBookKeys={savedBookKeySet}
                      onToggleSaveBook={toggleSaveBook}
                    />
                  </div>
                )}

                {/* フッター */}
                <footer className="mt-8 border-t border-stone-200/80 pt-5 text-center text-xs text-stone-400 dark:border-stone-800 dark:text-stone-500">
                  <p>Daily Brief — アルゴリズムフリーの個人用朝刊</p>
                  <p className="mt-1 opacity-80">
                    Curated by {brief.model} from {brief.total_fetched} RSS items
                  </p>
                </footer>
              </>
            )}
          </>
        )}
      </main>

      {/* iPhone 片手操作向け 固定ボトムナビゲーションバー */}
      <nav
        aria-label="メインナビゲーション"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200/90 bg-[#faf9f6]/95 backdrop-blur-md dark:border-stone-800/90 dark:bg-[#111318]/95"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="mx-auto grid max-w-2xl grid-cols-5">
          <BottomNavButton
            active={activeTab === 'brief'}
            onClick={() => {
              setActiveTab('brief')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            icon={<Newspaper className="h-5 w-5" />}
            label="朝刊"
          />
          <BottomNavButton
            active={activeTab === 'saved'}
            onClick={() => {
              setActiveTab('saved')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            icon={<Bookmark className="h-5 w-5" />}
            label="保存"
            badge={savedArticles.length}
          />
          <BottomNavButton
            active={activeTab === 'trivia'}
            onClick={() => {
              setActiveTab('trivia')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            icon={<Lightbulb className="h-5 w-5" />}
            label="雑学帳"
            badge={savedTrivias.length}
          />
          <BottomNavButton
            active={activeTab === 'books'}
            onClick={() => {
              setActiveTab('books')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            icon={<BookOpen className="h-5 w-5" />}
            label="積読帳"
            badge={savedBooks.length}
          />
          <BottomNavButton
            active={activeTab === 'settings'}
            onClick={() => {
              setActiveTab('settings')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            icon={<SlidersHorizontal className="h-5 w-5" />}
            label="設定"
          />
        </div>
      </nav>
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

interface BottomNavButtonProps {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
  badge?: number
}

function BottomNavButton({ active, onClick, icon, label, badge }: BottomNavButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex flex-col items-center justify-center gap-0.5 py-2.5 text-[11px] font-medium transition-colors ${
        active
          ? 'text-stone-900 dark:text-amber-400'
          : 'text-stone-400 hover:text-stone-700 dark:text-stone-500 dark:hover:text-stone-300'
      }`}
    >
      <div className="relative">
        {icon}
        {badge !== undefined && badge > 0 && (
          <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </div>
      <span>{label}</span>
    </button>
  )
}

export default App
