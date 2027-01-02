const LOCAL_PIN_HASH_KEY = 'bukuwangi:pin_hash:v1'
const SESSION_UNLOCKED_KEY = 'bukuwangi:pin_unlocked:v1'
const PIN_SALT = 'bukuwangi-pin-v1:'

function getEnvPin(): string {
  const raw = (import.meta.env.VITE_APP_PIN as string | undefined)?.trim() ?? ''
  return /^\d{4,6}$/.test(raw) ? raw : ''
}

export function isEnvPinConfigured(): boolean {
  return getEnvPin().length >= 4
}

export function hasLocalPinConfigured(): boolean {
  try {
    return Boolean(window.localStorage.getItem(LOCAL_PIN_HASH_KEY))
  } catch {
    return false
  }
}

export function hasPinConfigured(): boolean {
  return isEnvPinConfigured() || hasLocalPinConfigured()
}

export function isSessionUnlocked(): boolean {
  if (!hasPinConfigured()) return true
  try {
    return window.sessionStorage.getItem(SESSION_UNLOCKED_KEY) === '1'
  } catch {
    return false
  }
}

export function markSessionUnlocked(): void {
  try {
    window.sessionStorage.setItem(SESSION_UNLOCKED_KEY, '1')
  } catch {
    // Abaikan apabila sessionStorage tidak tersedia
  }
}

export function lockSession(): void {
  try {
    window.sessionStorage.removeItem(SESSION_UNLOCKED_KEY)
  } catch {
    // Abaikan
  }
}

function fallbackHash(input: string): string {
  let hash = 2166136261
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return `fnv1a:${(hash >>> 0).toString(16).padStart(8, '0')}`
}

async function hashPin(pin: string): Promise<string> {
  const payload = `${PIN_SALT}${pin}`
  if (
    typeof crypto !== 'undefined' &&
    crypto.subtle &&
    typeof TextEncoder !== 'undefined'
  ) {
    try {
      const data = new TextEncoder().encode(payload)
      const digest = await crypto.subtle.digest('SHA-256', data)
      const bytes = Array.from(new Uint8Array(digest))
      return `sha256:${bytes.map((b) => b.toString(16).padStart(2, '0')).join('')}`
    } catch {
      return fallbackHash(payload)
    }
  }
  return fallbackHash(payload)
}

export function isValidPinFormat(pin: string): boolean {
  return /^\d{4,6}$/.test(pin)
}

export async function setLocalPin(pin: string): Promise<void> {
  if (!isValidPinFormat(pin)) {
    throw new Error('PIN harus terdiri dari 4 sampai 6 angka.')
  }
  const hashed = await hashPin(pin)
  window.localStorage.setItem(LOCAL_PIN_HASH_KEY, hashed)
  markSessionUnlocked()
}

export function clearLocalPin(): void {
  try {
    window.localStorage.removeItem(LOCAL_PIN_HASH_KEY)
    window.sessionStorage.removeItem(SESSION_UNLOCKED_KEY)
  } catch {
    // Abaikan
  }
}

export async function verifyPin(pin: string): Promise<boolean> {
  const envPin = getEnvPin()
  if (envPin) {
    return pin === envPin
  }

  try {
    const storedHash = window.localStorage.getItem(LOCAL_PIN_HASH_KEY)
    if (!storedHash) return true
    const inputHash = await hashPin(pin)
    return inputHash === storedHash
  } catch {
    return false
  }
}
