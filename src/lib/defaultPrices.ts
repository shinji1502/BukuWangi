const STORAGE_KEY = 'bukuwangi:default_selling_prices:v1'

export function loadDefaultPrices(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return {}

    const sanitized: Record<string, number> = {}
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      const numeric = Number(value)
      if (Number.isFinite(numeric) && numeric > 0) {
        sanitized[id] = Math.round(numeric)
      }
    }
    return sanitized
  } catch {
    return {}
  }
}

export function persistDefaultPrices(map: Record<string, number>): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map))
  } catch {
    // Abaikan apabila storage penuh atau diblokir mode privat
  }
}

export function setDefaultPriceInStorage(
  perfumeId: string,
  price: number | null,
): Record<string, number> {
  const current = loadDefaultPrices()
  if (price !== null && Number.isFinite(price) && price > 0) {
    current[perfumeId] = Math.round(price)
  } else {
    delete current[perfumeId]
  }
  persistDefaultPrices(current)
  return current
}

export function removeDefaultPriceFromStorage(
  perfumeId: string,
): Record<string, number> {
  const current = loadDefaultPrices()
  if (perfumeId in current) {
    delete current[perfumeId]
    persistDefaultPrices(current)
  }
  return current
}
