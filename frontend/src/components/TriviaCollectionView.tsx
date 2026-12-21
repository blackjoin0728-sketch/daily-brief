import { Lightbulb, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { SavedTrivia } from '../types'
import { TriviaCard } from './TriviaCard'

interface TriviaCollectionViewProps {
  savedTrivias: SavedTrivia[]
  onRemoveTrivia: (id: string) => void
}

export function TriviaCollectionView({ savedTrivias, onRemoveTrivia }: TriviaCollectionViewProps) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return savedTrivias
    return savedTrivias.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.category_tag.toLowerCase().includes(q) ||
        (t.hook ?? '').toLowerCase().includes(q) ||
        (t.deep_dive ?? []).some((p) => p.toLowerCase().includes(q)) ||
        (t.conversation_tip ?? '').toLowerCase().includes(q)
    )
  }, [savedTrivias, query])

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-editorial text-lg font-bold text-stone-900 dark:text-stone-50">
          わたしの雑学帳（{savedTrivias.length}件）
        </h2>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          保存したお気に入りの豆知識をいつでも読み返し・深掘りできます
        </p>
      </div>

      {savedTrivias.length > 0 && (
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="テーマやキーワードで雑学を検索..."
            className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pr-4 pl-10 text-sm text-stone-800 placeholder:text-stone-400 focus:border-stone-400 focus:outline-none dark:border-stone-800 dark:bg-[#181c24] dark:text-stone-100"
          />
        </div>
      )}

      {savedTrivias.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-amber-300/80 bg-amber-50/40 p-10 text-center dark:border-amber-500/30 dark:bg-[#1e1b15]/60">
          <Lightbulb className="mx-auto mb-3 h-8 w-8 text-amber-400/80" />
          <p className="text-sm font-semibold text-stone-700 dark:text-stone-200">
            まだ雑学帳は空です
          </p>
          <p className="mt-1 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
            朝刊の「今日の豆知識ミニコラム」にある<strong>「雑学帳へ」</strong>ボタンを押すと、ここにコレクションされて後から深掘りできます。
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-[#181c24] dark:text-stone-400">
          「{query}」に一致する豆知識はありませんでした。
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <TriviaCard
              key={item.id}
              trivia={item}
              briefDate={item.brief_date}
              isSaved={true}
              compactId={true}
              onToggleSave={() => onRemoveTrivia(item.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
