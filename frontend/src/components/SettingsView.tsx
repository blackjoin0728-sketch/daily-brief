import { EyeOff, Pin, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { ALL_CATEGORIES, type CategoryId, type CategoryPreferences, type CategoryVisibility } from '../types'

interface SettingsViewProps {
  preferences: CategoryPreferences
  onChangePreference: (category: CategoryId, visibility: CategoryVisibility) => void
  onResetPreferences: () => void
}

export function SettingsView({ preferences, onChangePreference, onResetPreferences }: SettingsViewProps) {
  const hasCustom = Object.values(preferences).some((v) => v && v !== 'normal')

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-editorial flex items-center gap-2 text-lg font-bold text-stone-900 dark:text-stone-50">
            <SlidersHorizontal className="h-4 w-4" />
            表示カスタマイズ（この端末専用）
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
            興味のある分野を上に優先表示したり、あまり見ない分野を下部に折りたたんだりできます。
            ニュース選定自体はアルゴリズム排除のままフラットに維持されます。
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-xs dark:border-stone-800 dark:bg-[#181c24]">
        <ul className="divide-y divide-stone-100 dark:divide-stone-800/80">
          {ALL_CATEGORIES.map((cat) => {
            const current: CategoryVisibility = preferences[cat.id] ?? 'normal'
            return (
              <li
                key={cat.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5"
              >
                <div className="flex items-center gap-2 text-sm font-medium text-stone-800 dark:text-stone-100">
                  <span className="text-base">{cat.emoji}</span>
                  <span>{cat.label}</span>
                </div>

                <div className="inline-flex rounded-lg bg-stone-100 p-0.5 text-xs dark:bg-stone-900">
                  <button
                    type="button"
                    onClick={() => onChangePreference(cat.id, 'pin')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-medium transition-colors ${
                      current === 'pin'
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200'
                    }`}
                  >
                    <Pin className="h-3 w-3" />
                    優先
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangePreference(cat.id, 'normal')}
                    className={`rounded-md px-2.5 py-1.5 font-medium transition-colors ${
                      current === 'normal'
                        ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-50'
                        : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200'
                    }`}
                  >
                    標準
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangePreference(cat.id, 'hide')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-medium transition-colors ${
                      current === 'hide'
                        ? 'bg-stone-700 text-white shadow-xs dark:bg-stone-600'
                        : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200'
                    }`}
                  >
                    <EyeOff className="h-3 w-3" />
                    折畳
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      {hasCustom && (
        <button
          type="button"
          onClick={onResetPreferences}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-50 dark:border-stone-800 dark:bg-[#181c24] dark:text-stone-200 dark:hover:bg-stone-800"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          すべて「標準（フラット）」に戻す
        </button>
      )}

      <div className="rounded-xl bg-stone-100/80 px-4 py-3 text-xs leading-relaxed text-stone-600 dark:bg-stone-900/70 dark:text-stone-400">
        💡 この設定はお使いのスマホ・ブラウザ内（localStorage）にのみ保存されるため、他の人にアプリURLを共有してもお互いの設定に影響しません。
      </div>
    </div>
  )
}
