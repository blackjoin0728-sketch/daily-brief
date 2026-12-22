import { BookOpen, Check, ChevronDown, ChevronUp, Lightbulb, Map as MapIcon, Sparkles } from 'lucide-react'
import { useState } from 'react'
import type { Article, BookRecommendation, CategoryId, DailyTrivia } from '../types'

interface PaperMapProps {
  articles: Article[]
  trivia?: DailyTrivia
  books?: BookRecommendation[]
  readSet: Set<string>
  onJumpToArticle: (articleId: string) => void
}

const SEGMENT_COLORS: Record<CategoryId, string> = {
  japan: 'bg-rose-500',
  world: 'bg-sky-500',
  economy: 'bg-emerald-500',
  ai_gadget: 'bg-violet-500',
  science: 'bg-cyan-500',
  culture: 'bg-amber-500',
  entertainment: 'bg-pink-500',
  sports: 'bg-orange-500',
  discovery: 'bg-indigo-500',
}

/**
 * 朝刊の一面のように、今日の全体構成を「配分バー（図）＋ワンタップ目次」で一望できるマップ。
 */
export function PaperMap({ articles, trivia, books, readSet, onJumpToArticle }: PaperMapProps) {
  const [expanded, setExpanded] = useState(true)

  // カテゴリごとの件数を集計（バランス図用）
  const categoryCounts: { id: CategoryId; label: string; emoji: string; count: number }[] = []
  const countMap = new Map<CategoryId, number>()
  for (const art of articles) {
    if (!countMap.has(art.category)) {
      categoryCounts.push({ id: art.category, label: art.category_label, emoji: art.category_emoji, count: 1 })
      countMap.set(art.category, categoryCounts.length - 1)
    } else {
      const idx = countMap.get(art.category)!
      categoryCounts[idx].count += 1
    }
  }

  return (
    <section
      aria-label="今日の紙面マップ"
      className="mb-5 overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-[0_1px_6px_rgba(24,34,50,0.04)] dark:border-stone-800 dark:bg-[#171b23]"
    >
      {/* ヘッダー */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-stone-50/80 dark:hover:bg-stone-800/40"
      >
        <div className="flex items-center gap-2">
          <MapIcon className="h-4 w-4 text-stone-700 dark:text-stone-300" />
          <span className="text-xs font-bold tracking-wider text-stone-800 dark:text-stone-100">
            今日の紙面マップ（目次）
          </span>
          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-500 dark:bg-stone-800 dark:text-stone-400">
            ニュース{articles.length}本
            {books && books.length > 0 ? ` ＋ 本${books.length}冊` : ''}
          </span>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 text-stone-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-stone-400" />
        )}
      </button>

      {/* カテゴリ配分バー（閉じていても常に一目でバランスがわかる図） */}
      <div className="px-4 pb-3">
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
          {categoryCounts.map((cat) => (
            <div
              key={cat.id}
              style={{ width: `${(cat.count / Math.max(articles.length, 1)) * 100}%` }}
              title={`${cat.label}: ${cat.count}件`}
              className={`${SEGMENT_COLORS[cat.id]} transition-all first:rounded-l-full last:rounded-r-full`}
            />
          ))}
        </div>

        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-stone-500 dark:text-stone-400">
          {categoryCounts.map((cat) => (
            <span key={cat.id} className="inline-flex items-center gap-1">
              <span className={`h-2 w-2 rounded-full ${SEGMENT_COLORS[cat.id]}`} />
              <span>
                {cat.label}
                {cat.count > 1 ? `×${cat.count}` : ''}
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* 展開時：ワンタップ目次リスト */}
      {expanded && (
        <div className="border-t border-stone-100 px-3 py-2.5 dark:border-stone-800/80">
          <ul className="space-y-0.5">
            {articles.map((art, index) => {
              const isRead = readSet.has(art.id)
              return (
                <li key={art.id}>
                  <button
                    type="button"
                    onClick={() => onJumpToArticle(art.id)}
                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12.5px] transition-colors hover:bg-stone-100/80 active:bg-stone-200/60 dark:hover:bg-stone-800/60 ${
                      isRead ? 'text-stone-400 line-through dark:text-stone-500' : 'text-stone-700 dark:text-stone-200'
                    }`}
                  >
                    <span className="flex w-5 shrink-0 items-center justify-center">
                      {isRead ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : art.is_top3 ? (
                        <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                      ) : (
                        <span className="text-[11px] font-semibold text-stone-400">{index + 1}</span>
                      )}
                    </span>
                    <span className="shrink-0 text-xs">{art.category_emoji}</span>
                    <span className="truncate font-medium">{art.title}</span>
                  </button>
                </li>
              )
            })}
          </ul>

          {/* 豆知識・おすすめ本へのショートカット */}
          {(trivia || (books && books.length > 0)) && (
            <div className="mt-2 grid grid-cols-1 gap-1.5 border-t border-stone-100 pt-2 sm:grid-cols-2 dark:border-stone-800/80">
              {trivia && (
                <a
                  href="#daily-trivia"
                  className="flex items-center gap-2 rounded-lg bg-amber-50/70 px-2.5 py-1.5 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100/70 dark:bg-amber-950/30 dark:text-amber-200 dark:hover:bg-amber-900/40"
                >
                  <Lightbulb className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span className="truncate">豆知識：{trivia.title}</span>
                </a>
              )}
              {books && books.length > 0 && (
                <a
                  href="#book-recommendations"
                  className="flex items-center gap-2 rounded-lg bg-emerald-50/70 px-2.5 py-1.5 text-xs font-medium text-emerald-900 transition-colors hover:bg-emerald-100/70 dark:bg-emerald-950/30 dark:text-emerald-200 dark:hover:bg-emerald-900/40"
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="truncate">
                    本：{books.map((b) => `『${b.title}』`).join(' / ')}
                  </span>
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
