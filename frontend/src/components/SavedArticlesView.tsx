import { Bookmark, Search, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { SavedArticle } from '../types'
import { ArticleCard } from './ArticleCard'

interface SavedArticlesViewProps {
  savedArticles: SavedArticle[]
  readSet: Set<string>
  onToggleRead: (id: string) => void
  onRemoveArticle: (id: string) => void
  onClearAll: () => void
}

export function SavedArticlesView({
  savedArticles,
  readSet,
  onToggleRead,
  onRemoveArticle,
  onClearAll,
}: SavedArticlesViewProps) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return savedArticles
    return savedArticles.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.category_label.toLowerCase().includes(q) ||
        a.why_it_matters.toLowerCase().includes(q) ||
        a.keywords.some((k) => k.toLowerCase().includes(q)) ||
        a.summary_points.some((p) => p.toLowerCase().includes(q))
    )
  }, [savedArticles, query])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-editorial text-lg font-bold text-stone-900 dark:text-stone-50">
            保存した記事（{savedArticles.length}件）
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            過去の日付をまたいでブックマークした記事をまとめて見返せます
          </p>
        </div>
        {savedArticles.length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm('保存した記事をすべて削除しますか？')) {
                onClearAll()
              }
            }}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            全削除
          </button>
        )}
      </div>

      {savedArticles.length > 0 && (
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="キーワード・ジャンルで保存記事を検索..."
            className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pr-4 pl-10 text-sm text-stone-800 placeholder:text-stone-400 focus:border-stone-400 focus:outline-none dark:border-stone-800 dark:bg-[#181c24] dark:text-stone-100"
          />
        </div>
      )}

      {savedArticles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white/70 p-10 text-center dark:border-stone-700 dark:bg-[#181c24]/60">
          <Bookmark className="mx-auto mb-3 h-8 w-8 text-stone-300 dark:text-stone-600" />
          <p className="text-sm font-semibold text-stone-700 dark:text-stone-300">
            まだ保存した記事はありません
          </p>
          <p className="mt-1 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
            朝刊の記事カード右上にあるブックマークアイコンをタップすると、ここに日付を超えて保存されます。
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-[#181c24] dark:text-stone-400">
          「{query}」に一致する保存記事はありませんでした。
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((art) => (
            <div key={art.id} className="space-y-1">
              <div className="px-1 text-[11px] font-medium text-stone-400 dark:text-stone-500">
                📅 {art.brief_date} の朝刊より保存
              </div>
              <ArticleCard
                article={art}
                isRead={readSet.has(art.id)}
                isBookmarked={true}
                onToggleRead={onToggleRead}
                onToggleBookmark={onRemoveArticle}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
