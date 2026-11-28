// Clima con Open-Meteo: gratis, sin clave, y solo con la ciudad (nunca la ubicación exacta).
// Se pide de nuevo cada vez que alguien entra a la web; dentro de la misma visita se reusa 15 minutos.

export type Place = { name: string; lat: number; lon: number; region?: string; country?: string }
export type Weather = { temp: number; feels: number; code: number; isDay: boolean; max?: number; min?: number; at: number }

export async function searchCity(q: string): Promise<Place[]> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=es&format=json`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`búsqueda ${res.status}`)
  const data = await res.json()
  return (data.results ?? []).map((r: { name: string; latitude: number; longitude: number; admin1?: string; country?: string }) => ({
    name: r.name,
    lat: Math.round(r.latitude * 100) / 100,
    lon: Math.round(r.longitude * 100) / 100,
    region: r.admin1,
    country: r.country,
  }))
}

const TTL = 15 * 60_000
export async function getWeather(p: Place): Promise<Weather> {
  const key = `nl-weather-${p.lat},${p.lon}`
  try {
    const hit = JSON.parse(sessionStorage.getItem(key) ?? 'null') as Weather | null
    if (hit && Date.now() - hit.at < TTL) return hit
  } catch { /* sin caché */ }
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,apparent_temperature,is_day,weather_code&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`clima ${res.status}`)
  const d = await res.json()
  const w: Weather = {
    temp: Math.round(d.current.temperature_2m),
    feels: Math.round(d.current.apparent_temperature),
    code: d.current.weather_code,
    isDay: d.current.is_day === 1,
    max: d.daily?.temperature_2m_max?.[0] != null ? Math.round(d.daily.temperature_2m_max[0]) : undefined,
    min: d.daily?.temperature_2m_min?.[0] != null ? Math.round(d.daily.temperature_2m_min[0]) : undefined,
    at: Date.now(),
  }
  try { sessionStorage.setItem(key, JSON.stringify(w)) } catch { /* ok */ }
  return w
}

/** Códigos WMO → palabras y dibujito. */
export function describe(code: number, isDay: boolean): { label: string; lottie: string } {
  if (code === 0) return { label: isDay ? 'Despejado' : 'Noche despejada', lottie: isDay ? '1f31e' : '1f31c' }
  if (code <= 2) return { label: 'Algo nublado', lottie: isDay ? '26c5' : '1f31c' }
  if (code === 3) return { label: 'Nublado', lottie: '2601' }
  if (code === 45 || code === 48) return { label: 'Niebla', lottie: '2601' }
  if (code >= 51 && code <= 57) return { label: 'Llovizna', lottie: '1f327' }
  if (code >= 61 && code <= 67) return { label: 'Lluvia', lottie: '1f327' }
  if (code >= 71 && code <= 77) return { label: 'Nieve', lottie: '2744' }
  if (code >= 80 && code <= 82) return { label: 'Chaparrones', lottie: '1f327' }
  if (code === 85 || code === 86) return { label: 'Nevadas', lottie: '2744' }
  if (code >= 95) return { label: 'Tormenta', lottie: '1f329' }
  return { label: 'Variable', lottie: '26c5' }
}

/** Distancia aproximada en km entre dos ciudades. */
export function distanceKm(a: Place, b: Place) {
  const R = 6371
  const toRad = (x: number) => (x * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2
  return Math.round(2 * R * Math.asin(Math.sqrt(h)))
}
