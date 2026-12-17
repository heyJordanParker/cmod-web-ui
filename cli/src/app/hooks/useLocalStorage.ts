import type { z } from 'zod'

export function getLocalStorageItem<T>(key: string, schema: z.ZodType<T>): T | null {
  const stored = window.localStorage.getItem(key)
  return stored === null ? null : schema.parse(JSON.parse(stored))
}

export function setLocalStorageItem<T>(key: string, value: T, schema: z.ZodType<T>): void {
  window.localStorage.setItem(key, JSON.stringify(schema.parse(value)))
}

export function writeLocalStorageValue<T>(key: string, value: T, defaultValue: T, schema: z.ZodType<T>): void {
  if (value === defaultValue) window.localStorage.removeItem(key)
  else setLocalStorageItem(key, value, schema)
}
