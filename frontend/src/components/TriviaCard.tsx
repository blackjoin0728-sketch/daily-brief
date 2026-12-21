import { Lightbulb, MessageCircle } from 'lucide-react'
import type { DailyTrivia } from '../types'

interface TriviaCardProps {
  trivia: DailyTrivia
}

export function TriviaCard({ trivia }: TriviaCardProps) {
  const paragraphs =
    trivia.deep_dive && trivia.deep_dive.length > 0
      ? trivia.deep_dive
      : trivia.body
        ? [trivia.body]
        : []

  return (
    <section
      id="daily-trivia"
      className="relative scroll-mt-24 overflow-hidden rounded-2xl border border-amber-200/90 bg-gradient-to-br from-amber-50/90 via-orange-50/40 to-white p-5 shadow-xs sm:p-6 dark:border-amber-500/30 dark:from-[#231f17] dark:via-[#1b1c22] dark:to-[#181c24]"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-amber-700 dark:text-amber-400">
          <Lightbulb className="h-4 w-4" />
          <span>今日の豆知識ミニコラム</span>
        </div>
        <span className="rounded-full bg-amber-100/90 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
          {trivia.category_tag}
        </span>
      </div>

      <h3 className="font-editorial mb-3 text-lg leading-snug font-bold text-stone-900 sm:text-xl dark:text-stone-50">
        {trivia.title}
      </h3>

      {trivia.hook && (
        <p className="mb-3.5 border-l-2 border-amber-400 pl-3 text-[14.5px] leading-relaxed font-medium text-stone-800 dark:border-amber-500 dark:text-stone-200">
          {trivia.hook}
        </p>
      )}

      <div className="space-y-3 text-[14.5px] leading-[1.8] text-stone-700 dark:text-stone-300">
        {paragraphs.map((p, idx) => (
          <p key={idx}>{p}</p>
        ))}
      </div>

      {trivia.conversation_tip && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-white/80 px-4 py-3 text-[13.5px] leading-relaxed text-amber-950 ring-1 ring-amber-200/80 dark:bg-stone-900/70 dark:text-amber-100 dark:ring-amber-500/20">
          <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <span className="mb-0.5 block text-[11px] font-bold tracking-wider text-amber-700 dark:text-amber-400">
              今日だれかに話すなら
            </span>
            <p>{trivia.conversation_tip}</p>
          </div>
        </div>
      )}
    </section>
  )
}
