import { strToU8, zipSync } from 'fflate'
import { backend } from './backend'
import type { Who } from './config'
import type { Item } from './backend'

/**
 * Descarga un .zip con todo lo que podés ver: datos.json (con manifiesto) y la carpeta fotos/.
 * Lo privado del otro nunca entra (ni siquiera llega a este dispositivo).
 */
export async function exportAll(items: Item[], me: Who, people: unknown, onProgress?: (t: string) => void) {
  const visible = items.filter((i) => !(i.data?.private && i.author !== me))
  const photoRefs = new Set<string>()
  const walk = (v: unknown) => {
    if (!v || typeof v !== 'object') return
    for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
      if ((k === 'photo' || k === 'photos') && typeof x === 'string') photoRefs.add(x)
      else if (k === 'photos' && Array.isArray(x)) x.forEach((p) => typeof p === 'string' && photoRefs.add(p))
      else walk(x)
    }
  }
  visible.forEach((i) => walk(i.data))
  const files: Record<string, Uint8Array> = {}
  const photos: Record<string, string> = {}
  let n = 0
  for (const ref of photoRefs) {
    n++
    onProgress?.(`Bajando fotos ${n}/${photoRefs.size}…`)
    try {
      const url = await backend.photoUrl(ref)
      const res = await fetch(url)
      const blob = await res.blob()
      const ext = (blob.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg')
      const name = `fotos/${String(n).padStart(4, '0')}.${ext}`
      files[name] = new Uint8Array(await blob.arrayBuffer())
      photos[ref] = name
    } catch {
      /* si una foto falla, sigue con las demás */
    }
  }
  const byKind: Record<string, number> = {}
  visible.forEach((i) => (byKind[i.kind] = (byKind[i.kind] ?? 0) + 1))
  const data = {
    manifest: { exportedAt: new Date().toISOString(), by: me, count: visible.length, byKind, photos: Object.keys(photos).length, note: 'Cada item tiene kind (qué es), data (el contenido), author (a = Shil, b = Rusito) y fechas. "photos" dice en qué archivo quedó cada foto.' },
    people,
    photos,
    items: visible.sort((a, b) => (a.created_at < b.created_at ? -1 : 1)),
  }
  files['datos.json'] = strToU8(JSON.stringify(data, null, 2))
  onProgress?.('Armando el archivo…')
  const zip = zipSync(files, { level: 0 })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([zip as BlobPart], { type: 'application/zip' }))
  a.download = `nuestro-lugar-${new Date().toISOString().slice(0, 10)}.zip`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}
