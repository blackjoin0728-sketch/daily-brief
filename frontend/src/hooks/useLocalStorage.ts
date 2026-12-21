import { useEffect, useState } from 'react'

/**
 * 端末内（localStorage）に状態を永続化するカスタムフック。
 * DB不要で既読管理・ブックマーク・テーマ設定を保持する。
 */
export function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T | ((prev: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key)
      return item ? (JSON.parse(item) as T) : initialValue
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue))
    } catch {
      // プライベートブラウズ等で保存できない場合は無視
    }
  }, [key, storedValue])

  return [storedValue, setStoredValue]
}
