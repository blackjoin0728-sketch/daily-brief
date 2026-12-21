import { BookOpen, CheckCircle2, Search, Sparkles, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { ReadingStatus, SavedBook } from '../types'

interface ReadingListViewProps {
  savedBooks: SavedBook[]
  onUpdateStatus: (id: string, status: ReadingStatus) => void
  onRemoveBook: (id: string) => void
}

type StatusFilter = 'all' | ReadingStatus

const STATUS_OPTIONS: { value: ReadingStatus; label: string }[] = [
  { value: 'want', label: '積読' },
  { value: 'reading', label: '読書中' },
  { value: 'done', label: '読了' },
]

export function ReadingListView({ savedBooks, onUpdateStatus, onRemoveBook }: ReadingListViewProps) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')

  const counts = useMemo(() => {
    const map: Record<ReadingStatus, number> = { want: 0, reading: 0, done: 0 }
    for (const b of savedBooks) {
      map[b.status] = (map[b.status] ?? 0) + 1
    }
    return map
  }, [savedBooks])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return savedBooks.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false
      if (!q) return true
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.theme_tag.toLowerCase().includes(q) ||
        b.connection.toLowerCase().includes(q) ||
        b.hidden_story.toLowerCase().includes(q)
      )
    })
  }, [savedBooks, query, statusFilter])

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-editorial text-lg font-bold text-stone-900 dark:text-stone-50">
          わたしの積読帳（{savedBooks.length}冊）
        </h2>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          気になったおすすめ本をストックして、読書ステータスも管理できます
        </p>
      </div>

      {savedBooks.length > 0 && (
        <>
          {/* ステータス絞り込みピル */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                statusFilter === 'all'
                  ? 'border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900'
                  : 'border-stone-200 bg-white text-stone-600 dark:border-stone-800 dark:bg-[#181c24] dark:text-stone-300'
              }`}
            >
              すべて ({savedBooks.length})
            </button>
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  statusFilter === opt.value
                    ? 'border-emerald-700 bg-emerald-700 text-white dark:border-emerald-500 dark:bg-emerald-600'
                    : 'border-stone-200 bg-white text-stone-600 dark:border-stone-800 dark:bg-[#181c24] dark:text-stone-300'
                }`}
              >
                {opt.label} ({counts[opt.value]})
              </button>
            ))}
          </div>

          {/* 検索バー */}
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="書名・著者・テーマで積読帳を検索..."
              className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pr-4 pl-10 text-sm text-stone-800 placeholder:text-stone-400 focus:border-stone-400 focus:outline-none dark:border-stone-800 dark:bg-[#181c24] dark:text-stone-100"
            />
          </div>
        </>
      )}

      {savedBooks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-emerald-300/80 bg-emerald-50/40 p-10 text-center dark:border-emerald-500/30 dark:bg-[#15201c]/60">
          <BookOpen className="mx-auto mb-3 h-8 w-8 text-emerald-500/70" />
          <p className="text-sm font-semibold text-stone-700 dark:text-stone-200">
            まだ積読帳は空です
          </p>
          <p className="mt-1 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
            朝刊の「今日のおすすめ本」にある<strong>「積読帳へ」</strong>ボタンを押すと、ここにストックされて読書状況も管理できます。
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-[#181c24] dark:text-stone-400">
          該当する本はありませんでした。
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((book) => {
            const isNovel = book.kind === 'novel'
            const searchQuery = encodeURIComponent(`${book.title} ${book.author}`)
            const googleUrl = `https://www.google.com/search?q=${searchQuery}`
            const amazonUrl = `https://www.amazon.co.jp/s?k=${searchQuery}`

            return (
              <article
                key={book.id}
                className={`rounded-2xl border bg-white p-5 shadow-xs transition-opacity dark:bg-[#181c24] ${
                  book.status === 'done'
                    ? 'border-emerald-200/80 opacity-80 dark:border-emerald-800/50'
                    : 'border-stone-200/90 dark:border-stone-800'
                }`}
              >
                {/* 上部メタ行 */}
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        isNovel
                          ? 'bg-rose-100/90 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'bg-emerald-100/90 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {isNovel ? '📖 小説' : '🧠 知識・教養'}
                    </span>
                    <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                      {book.theme_tag}
                    </span>
                    <span className="text-[11px] text-stone-400 dark:text-stone-500">
                      📅 {book.brief_date}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveBook(book.id)}
                    aria-label="積読帳から削除"
                    className="rounded-full p-1.5 text-stone-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* 書名・著者 */}
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-editorial text-lg leading-snug font-bold text-stone-900 dark:text-stone-50">
                      『{book.title}』
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-stone-500 dark:text-stone-400">
                      著：{book.author}
                    </p>
                  </div>
                  {book.status === 'done' && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      読了
                    </span>
                  )}
                </div>

                {/* 解説＆裏話 */}
                <p className="mb-3 text-[13.5px] leading-relaxed text-stone-700 dark:text-stone-300">
                  {book.connection}
                </p>
                <div className="mb-4 rounded-xl bg-stone-50 px-3.5 py-2.5 text-xs leading-relaxed text-stone-600 ring-1 ring-stone-200/70 dark:bg-stone-900/70 dark:text-stone-300 dark:ring-stone-800">
                  <span className="mb-0.5 inline-flex items-center gap-1 font-bold text-stone-700 dark:text-stone-200">
                    <Sparkles className="h-3 w-3 text-amber-500" />
                    裏話・見どころ
                  </span>
                  <p>{book.hidden_story}</p>
                </div>

                {/* ステータス切替 & 検索リンク */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-stone-100 pt-3 dark:border-stone-800">
                  <div className="inline-flex rounded-lg bg-stone-100 p-0.5 text-xs dark:bg-stone-900">
                    {STATUS_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onUpdateStatus(book.id, opt.value)}
                        className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                          book.status === opt.value
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={googleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                    >
                      <Search className="h-3 w-3 opacity-70" />
                      調べる
                    </a>
                    <a
                      href={amazonUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                    >
                      Amazon
                    </a>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
