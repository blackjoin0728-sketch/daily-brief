import { Bookmark, BookOpen, Search, Sparkles } from 'lucide-react'
import type { BookRecommendation } from '../types'

interface BookShelfCardProps {
  books: BookRecommendation[]
  savedBookKeys: Set<string>
  onToggleSaveBook: (book: BookRecommendation) => void
}

export function makeBookKey(book: Pick<BookRecommendation, 'title' | 'author'>): string {
  return `${book.title.trim()}::${book.author.trim()}`
}

export function BookShelfCard({ books, savedBookKeys, onToggleSaveBook }: BookShelfCardProps) {
  if (!books || books.length === 0) return null

  return (
    <section
      id="book-recommendations"
      className="scroll-mt-24 rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/60 via-white to-stone-50/70 p-5 shadow-xs sm:p-6 dark:border-emerald-500/25 dark:from-[#15201c] dark:via-[#181c24] dark:to-[#161920]"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-emerald-800 dark:text-emerald-400">
          <BookOpen className="h-4 w-4" />
          <span>今日のおすすめ本</span>
        </div>
        <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
          小説 1冊 ＋ 知識系 1冊
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {books.map((book) => {
          const isNovel = book.kind === 'novel'
          const key = makeBookKey(book)
          const isSaved = savedBookKeys.has(key)
          const query = encodeURIComponent(`${book.title} ${book.author}`)
          const googleUrl = `https://www.google.com/search?q=${query}`
          const amazonUrl = `https://www.amazon.co.jp/s?k=${query}`

          return (
            <div
              key={`${book.kind}-${book.title}`}
              className="flex flex-col justify-between rounded-xl border border-stone-200/80 bg-white/95 p-4 shadow-[0_1px_4px_rgba(24,34,50,0.03)] dark:border-stone-800 dark:bg-[#1a1f28]"
            >
              <div>
                {/* ジャンル & 積読帳保存ボタン */}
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
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleSaveBook(book)}
                    aria-label={isSaved ? '積読帳から外す' : '積読帳に保存する'}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all active:scale-95 ${
                      isSaved
                        ? 'border-emerald-500 bg-emerald-600 text-white shadow-xs dark:border-emerald-500 dark:bg-emerald-600'
                        : 'border-emerald-300/80 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100/80 dark:border-emerald-500/40 dark:bg-stone-900/60 dark:text-emerald-300'
                    }`}
                  >
                    <Bookmark className={`h-3 w-3 ${isSaved ? 'fill-current' : ''}`} />
                    <span>{isSaved ? '保存済み' : '積読帳へ'}</span>
                  </button>
                </div>

                {/* 書名・著者 */}
                <h3 className="font-editorial text-base leading-snug font-bold text-stone-900 dark:text-stone-50">
                  『{book.title}』
                </h3>
                <p className="mt-0.5 mb-3 text-xs font-medium text-stone-500 dark:text-stone-400">
                  著：{book.author}
                </p>

                {/* 歴史・場所・制度・裏話との繋がり */}
                <p className="mb-3 text-[13.5px] leading-relaxed text-stone-700 dark:text-stone-300">
                  {book.connection}
                </p>

                {/* 見どころ・豆知識 */}
                <div className="mb-3.5 rounded-lg bg-stone-50 px-3 py-2 text-xs leading-relaxed text-stone-600 ring-1 ring-stone-200/60 dark:bg-stone-900/70 dark:text-stone-300 dark:ring-stone-800">
                  <span className="mb-0.5 inline-flex items-center gap-1 font-bold text-stone-700 dark:text-stone-200">
                    <Sparkles className="h-3 w-3 text-amber-500" />
                    裏話・見どころ
                  </span>
                  <p>{book.hidden_story}</p>
                </div>
              </div>

              {/* 検索リンク */}
              <div className="flex items-center gap-2 border-t border-stone-100 pt-2.5 dark:border-stone-800">
                <a
                  href={googleUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                >
                  <Search className="h-3 w-3 opacity-70" />
                  詳しく調べる
                </a>
                <a
                  href={amazonUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                >
                  Amazon
                </a>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
