import { Bookmark, Check, ChevronDown, ChevronUp, Copy, ExternalLink, Lightbulb, MessageCircle, Sparkles } from 'lucide-react'
import { useState } from 'react'
import type { DailyTrivia } from '../types'

interface TriviaCardProps {
  trivia: DailyTrivia
  briefDate: string
  isSaved: boolean
  onToggleSave: () => void
  compactId?: boolean
}

function buildDeepDivePrompt(trivia: DailyTrivia): string {
  const summary = trivia.hook || trivia.body || (trivia.deep_dive ? trivia.deep_dive[0] : '')
  return [
    `次の豆知識について、さらに面白く深掘りして教えてください！`,
    ``,
    `【テーマ】${trivia.title}（${trivia.category_tag}）`,
    `【概要】${summary}`,
    ``,
    `特に以下の切り口があると嬉しいです：`,
    `1. 歴史的背景や、実在の場所・制度・人物との意外な繋がり`,
    `2. 科学的なメカニズムや「なぜそうなったのか」の納得できる理由`,
    `3. 誰かに話したくなる関連トリビアや、このテーマに触れられるおすすめの本・作品`,
  ].join('\n')
}

export function TriviaCard({ trivia, briefDate, isSaved, onToggleSave, compactId }: TriviaCardProps) {
  const [openQaIndex, setOpenQaIndex] = useState<number | null>(null)
  const [copiedNotice, setCopiedNotice] = useState(false)

  const paragraphs =
    trivia.deep_dive && trivia.deep_dive.length > 0
      ? trivia.deep_dive
      : trivia.body
        ? [trivia.body]
        : []

  const qaList = trivia.deep_questions ?? []

  const handleDeepDiveWithGemini = async () => {
    const prompt = buildDeepDivePrompt(trivia)
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(prompt)
      }
    } catch {
      // iOSの一部環境でクリップボードが制限された場合はそのままGeminiを開く
    }
    setCopiedNotice(true)
    setTimeout(() => setCopiedNotice(false), 3500)
    window.open('https://gemini.google.com/app', '_blank', 'noopener,noreferrer')
  }

  const handleCopyPromptOnly = async () => {
    const prompt = buildDeepDivePrompt(trivia)
    try {
      await navigator.clipboard.writeText(prompt)
      setCopiedNotice(true)
      setTimeout(() => setCopiedNotice(false), 2500)
    } catch {
      // ignore
    }
  }

  return (
    <section
      id={compactId ? undefined : 'daily-trivia'}
      className="relative scroll-mt-24 overflow-hidden rounded-2xl border border-amber-200/90 bg-gradient-to-br from-amber-50/90 via-orange-50/40 to-white p-5 shadow-xs sm:p-6 dark:border-amber-500/30 dark:from-[#231f17] dark:via-[#1b1c22] dark:to-[#181c24]"
    >
      {/* 上部バー：タグ & 保存ボタン */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-amber-700 dark:text-amber-400">
            <Lightbulb className="h-4 w-4" />
            <span>{compactId ? `${briefDate} の豆知識` : '今日の豆知識ミニコラム'}</span>
          </span>
          <span className="rounded-full bg-amber-100/90 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
            {trivia.category_tag}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleSave}
          aria-label={isSaved ? '雑学帳から外す' : '雑学帳に保存する'}
          className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-all active:scale-95 ${
            isSaved
              ? 'border-amber-400 bg-amber-500 text-white shadow-xs dark:border-amber-500 dark:bg-amber-600'
              : 'border-amber-300/80 bg-white/80 text-amber-800 hover:bg-amber-100/80 dark:border-amber-500/40 dark:bg-stone-900/60 dark:text-amber-300'
          }`}
        >
          <Bookmark className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
          <span>{isSaved ? '保存済み' : '雑学帳へ'}</span>
        </button>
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
        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-white/85 px-4 py-3 text-[13.5px] leading-relaxed text-amber-950 ring-1 ring-amber-200/80 dark:bg-stone-900/70 dark:text-amber-100 dark:ring-amber-500/20">
          <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <span className="mb-0.5 block text-[11px] font-bold tracking-wider text-amber-700 dark:text-amber-400">
              今日だれかに話すなら
            </span>
            <p>{trivia.conversation_tip}</p>
          </div>
        </div>
      )}

      {/* ハイブリッド深掘り①：あらかじめ生成された深掘りQ&Aアコーディオン */}
      {qaList.length > 0 && (
        <div className="mt-4 border-t border-amber-200/70 pt-4 dark:border-amber-500/20">
          <p className="mb-2 text-[11px] font-bold tracking-wider text-amber-800 dark:text-amber-400">
            さらに深掘りQ&A（タップして読む）
          </p>
          <div className="space-y-2">
            {qaList.map((qa, idx) => {
              const isOpen = openQaIndex === idx
              return (
                <div
                  key={idx}
                  className="overflow-hidden rounded-xl border border-amber-200/80 bg-white/80 dark:border-stone-700/80 dark:bg-stone-900/60"
                >
                  <button
                    type="button"
                    onClick={() => setOpenQaIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-[13.5px] font-semibold text-stone-800 transition-colors hover:bg-amber-50/70 dark:text-stone-100 dark:hover:bg-stone-800/60"
                  >
                    <span>Q. {qa.question}</span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-amber-600" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-stone-400" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="border-t border-amber-100 px-3.5 py-3 text-[13.5px] leading-relaxed text-stone-700 dark:border-stone-800 dark:text-stone-300">
                      {qa.answer}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ハイブリッド深掘り②：Geminiへ深掘りプロンプトを渡してチャット開始 */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-amber-200/70 pt-3.5 dark:border-amber-500/20">
        <button
          type="button"
          onClick={handleDeepDiveWithGemini}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-stone-800 active:scale-[0.98] dark:bg-amber-500 dark:text-stone-950 dark:hover:bg-amber-400"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Geminiでさらに深掘りする</span>
          <ExternalLink className="h-3 w-3 opacity-75" />
        </button>
        <button
          type="button"
          onClick={handleCopyPromptOnly}
          aria-label="深掘り質問をコピー"
          className="inline-flex items-center gap-1 rounded-xl border border-stone-300/90 bg-white/90 px-3 py-2.5 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-50 active:scale-95 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
        >
          {copiedNotice ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copiedNotice ? 'コピー済み' : '質問コピー'}</span>
        </button>
      </div>

      {copiedNotice && (
        <p className="mt-2 text-center text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
          深掘り用プロンプトをコピーしました！開いたGeminiにそのまま貼り付けて送信してください。
        </p>
      )}
    </section>
  )
}
