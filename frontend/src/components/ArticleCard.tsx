import { Bookmark, Check, ExternalLink, Sparkles } from 'lucide-react'
import { useState } from 'react'
import type { Article } from '../types'

interface ArticleCardProps {
  article: Article
  topRank?: number // TOP3の場合は 1, 2, 3
  isRead: boolean
  isBookmarked: boolean
  onToggleRead: (id: string) => void
  onToggleBookmark: (id: string) => void
}

const CATEGORY_BADGE_STYLES: Record<string, string> = {
  japan: 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
  world: 'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60',
  economy: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  ai_gadget: 'bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/60',
  science: 'bg-cyan-50 text-cyan-700 border-cyan-200/80 dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800/60',
  culture: 'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  entertainment: 'bg-pink-50 text-pink-700 border-pink-200/80 dark:bg-pink-950/50 dark:text-pink-300 dark:border-pink-800/60',
  sports: 'bg-orange-50 text-orange-700 border-orange-200/80 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800/60',
  discovery: 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60',
}

export function ArticleCard({
  article,
  topRank,
  isRead,
  isBookmarked,
  onToggleRead,
  onToggleBookmark,
}: ArticleCardProps) {
  const [imgFailed, setImgFailed] = useState(false)
  const hasValidImage = Boolean(article.image_url) && !imgFailed

  const badgeStyle =
    CATEGORY_BADGE_STYLES[article.category] ??
    'bg-stone-100 text-stone-700 border-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:border-stone-700'

  return (
    <article
      id={`article-${article.id}`}
      className={`group relative scroll-mt-24 overflow-hidden rounded-2xl border transition-all duration-200 ${
        article.is_top3
          ? 'border-amber-300/70 bg-white shadow-[0_2px_12px_rgba(24,34,50,0.05)] dark:border-amber-500/30 dark:bg-[#181c24]'
          : 'border-stone-200/90 bg-white shadow-[0_1px_4px_rgba(24,34,50,0.03)] dark:border-stone-800 dark:bg-[#181c24]'
      } ${isRead ? 'opacity-65' : 'opacity-100'}`}
    >
      {/* TOP3用の左アクセントバー（画像がない時のみ表示） */}
      {article.is_top3 && !hasValidImage && (
        <div
          className="absolute top-4 bottom-4 left-0 w-1 rounded-r-full bg-gradient-to-b from-amber-400 to-amber-600"
          aria-hidden="true"
        />
      )}

      {/* TOP3かつ画像がある場合は、上部にすっきりした横長カバー写真を表示 */}
      {article.is_top3 && hasValidImage && (
        <div className="relative h-44 w-full overflow-hidden bg-stone-100 sm:h-52 dark:bg-stone-900">
          <img
            src={article.image_url}
            alt={article.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/50 to-transparent" />
          {topRank && (
            <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-amber-500/95 px-2.5 py-1 text-[11px] font-bold tracking-wider text-white shadow-sm backdrop-blur-xs">
              <Sparkles className="h-3 w-3" />
              TOP {topRank}
            </span>
          )}
        </div>
      )}

      <div className="p-5 sm:p-6">
        {/* 上部メタ行：TOPバッジ・カテゴリ・アクション */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {topRank && !hasValidImage && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-white shadow-xs">
                <Sparkles className="h-3 w-3" />
                TOP {topRank}
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeStyle}`}
            >
              <span>{article.category_emoji}</span>
              <span>{article.category_label}</span>
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleBookmark(article.id)}
              aria-label={isBookmarked ? 'ブックマークを解除' : 'あとで読むに追加'}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                isBookmarked
                  ? 'bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-400'
                  : 'text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => onToggleRead(article.id)}
              aria-label={isRead ? '未読に戻す' : '既読にする'}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                isRead
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
                  : 'text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200'
              }`}
            >
              <Check className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 見出し（4件目以降で画像がある場合は、右側にコンパクトサムネイルを配置） */}
        <div className="mb-3.5 flex items-start justify-between gap-3.5">
          <h2 className="font-editorial flex-1 text-[1.12rem] leading-snug font-bold tracking-tight text-stone-900 sm:text-xl dark:text-stone-50">
            {article.title}
          </h2>
          {!article.is_top3 && hasValidImage && (
            <img
              src={article.image_url}
              alt={article.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-20 w-20 shrink-0 rounded-xl border border-stone-200/70 object-cover dark:border-stone-700/70"
            />
          )}
        </div>

        {/* 3行要約 */}
        <ul className="mb-4 space-y-2 text-[14.5px] leading-relaxed text-stone-700 dark:text-stone-300">
          {article.summary_points.map((point, idx) => (
            <li key={idx} className="flex items-start gap-2.5">
              <span
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-stone-400 dark:bg-stone-500"
                aria-hidden="true"
              />
              <span>{point}</span>
            </li>
          ))}
        </ul>

        {/* なぜ重要か（背景・視点ボックス） */}
        <div className="mb-4 rounded-xl bg-stone-50 px-4 py-3 text-[13.5px] leading-relaxed text-stone-700 ring-1 ring-stone-200/70 dark:bg-stone-900/70 dark:text-stone-300 dark:ring-stone-800">
          <p className="mb-1 text-[11px] font-bold tracking-wider text-stone-500 uppercase dark:text-stone-400">
            なぜ重要か・背景
          </p>
          <p>{article.why_it_matters}</p>
        </div>

        {/* キーワード & 元記事リンク */}
        <div className="flex flex-col gap-3 border-t border-stone-100 pt-3.5 dark:border-stone-800/80">
          {article.keywords.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {article.keywords.map((kw) => (
                <span
                  key={kw}
                  className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-400"
                >
                  #{kw}
                </span>
              ))}
            </div>
          )}

          {article.sources.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {article.sources.map((src) => (
                <a
                  key={src.url}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (!isRead) onToggleRead(article.id)
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:border-stone-400 hover:bg-stone-50 active:scale-[0.98] dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:border-stone-500"
                >
                  <span className="max-w-[180px] truncate">{src.name}</span>
                  {src.lang === 'en' && (
                    <span className="rounded bg-sky-100 px-1 py-0.2 text-[10px] font-bold text-sky-700 dark:bg-sky-900/50 dark:text-sky-300">
                      EN
                    </span>
                  )}
                  <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
