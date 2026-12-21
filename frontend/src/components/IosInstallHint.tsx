import { Share, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'

/**
 * iPhone の Safari で通常ブラウザ表示している時だけ、
 * 控えめに「ホーム画面に追加」のヒントを表示するコンポーネント。
 */
export function IosInstallHint() {
  const [dismissed, setDismissed] = useLocalStorage('daily-brief-ios-hint-dismissed', false)
  const [shouldShow, setShouldShow] = useState(false)

  useEffect(() => {
    if (dismissed) return
    const ua = window.navigator.userAgent
    const isIos = /iPad|iPhone|iPod/.test(ua)
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      ('standalone' in window.navigator && (window.navigator as { standalone?: boolean }).standalone === true)

    if (isIos && !isStandalone) {
      setShouldShow(true)
    }
  }, [dismissed])

  if (!shouldShow) return null

  return (
    <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white/90 px-3.5 py-2.5 text-xs text-stone-600 shadow-xs dark:border-stone-800 dark:bg-stone-900/90 dark:text-stone-300">
      <div className="flex items-center gap-2 leading-snug">
        <Share className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
        <span>
          Safariの<strong>共有ボタン</strong> → <strong>「ホーム画面に追加」</strong>でアプリのように読めます
        </span>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="ヒントを閉じる"
        className="rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
