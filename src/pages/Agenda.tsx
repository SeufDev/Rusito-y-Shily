import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Art } from '../components/Art'
import { Empty, Modal, PageHead, useToast } from '../components/ui'
import type { Item } from '../lib/backend'
import { dayKey, daysBetween, fmtDay, pad, parseDay } from '../lib/dates'
import { useItems, usePeople, useStore } from '../lib/store'
import { ConfirmDelete } from './Memories'

/**
 * Agenda de los dos: encuentros, citas, viajes y fechas especiales.
 * Los cumplemeses y aniversarios salen solos de la fecha en que empezamos: no se guardan.
 */
export type EventType = 'encuentro' | 'cita' | 'viaje' | 'especial' | 'otro'
export type Ev = { title: string; date: string; end?: string; time?: string; type: EventType; note?: string; tentative?: boolean }

export const EVENT_TYPES: { id: EventType; label: string; art: { lottie?: string; img?: string }; color: string }[] = [
  { id: 'encuentro', label: 'Nos vemos', art: { lottie: '1f917' }, color: '#d48f8b' },
  { id: 'cita', label: 'Cita a distancia', art: { lottie: '1f37f' }, color: '#b59bd6' },
  { id: 'viaje', label: 'Viaje', art: { lottie: '2708' }, color: '#7fb0c8' },
  { id: 'especial', label: 'Fecha especial', art: { lottie: '1f381' }, color: '#e1b866' },
  { id: 'otro', label: 'Otra cosa', art: { lottie: '2728' }, color: '#8fae96' },
]
export const typeOf = (t: EventType) => EVENT_TYPES.find((x) => x.id === t) ?? EVENT_TYPES[4]

type Entry = { key: string; date: string; end?: string; title: string; type: EventType; time?: string; note?: string; tentative?: boolean; auto?: boolean; item?: Item<Ev> }

/** Cumplemeses y aniversarios entre dos fechas (las dos incluidas). */
function anniversaries(start: string, from: string, to: string): Entry[] {
  const s = parseDay(start)
  const out: Entry[] = []
  const a = parseDay(from)
  const b = parseDay(to)
  for (let y = a.getFullYear(), m = a.getMonth(); y < b.getFullYear() || (y === b.getFullYear() && m <= b.getMonth()); m === 11 ? (y++, (m = 0)) : m++) {
    const months = (y - s.getFullYear()) * 12 + (m - s.getMonth())
    if (months < 1) continue
    const last = new Date(y, m + 1, 0).getDate()
    const day = `${y}-${pad(m + 1)}-${pad(Math.min(s.getDate(), last))}`
    if (day < from || day > to) continue
    const years = months / 12
    out.push({
      key: `auto-${day}`,
      date: day,
      type: 'especial',
      auto: true,
      title: Number.isInteger(years) ? `${years} ${years === 1 ? 'año' : 'años'} juntos` : `${months} ${months === 1 ? 'mes' : 'meses'} juntos`,
    })
  }
  return out
}

export function useAgenda() {
  const { settings } = useStore()
  const events = useItems<Ev>('event')
  return useMemo(() => {
    const today = dayKey()
    const until = dayKey(new Date(Date.now() + 400 * 86400000))
    const own: Entry[] = events.map((e) => ({ key: e.id, ...e.data, item: e }))
    const all = [...own, ...anniversaries(settings.start, settings.start, until)].sort((x, y) => (x.date + (x.time ?? '') < y.date + (y.time ?? '') ? -1 : 1))
    // En “lo que viene” los cumplemeses no tapan todo: solo el próximo, y los aniversarios.
    let firstAuto = true
    const upcoming = all.filter((e) => {
      if ((e.end ?? e.date) < today) return false
      if (!e.auto) return true
      const keep = firstAuto || e.title.includes('año')
      firstAuto = false
      return keep
    })
    const nextMeet = upcoming.find((e) => e.type === 'encuentro')
    return { all, upcoming, nextMeet, past: own.filter((e) => (e.end ?? e.date) < today).reverse() }
  }, [events, settings.start])
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const WEEK = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

export default function Agenda() {
  const { all, upcoming, past } = useAgenda()
  const [month, setMonth] = useState(() => dayKey().slice(0, 7))
  const [picked, setPicked] = useState<string | null>(null)
  const [adding, setAdding] = useState<string | null>(null)
  const [showPast, setShowPast] = useState(false)

  const byDay = useMemo(() => {
    const m = new Map<string, Entry[]>()
    for (const e of all) {
      const last = e.end && e.end > e.date ? e.end : e.date
      for (let d = parseDay(e.date); dayKey(d) <= last; d.setDate(d.getDate() + 1)) {
        const k = dayKey(d)
        if (!m.has(k)) m.set(k, [])
        m.get(k)!.push(e)
        if (m.size > 5000) break
      }
    }
    return m
  }, [all])

  const [y, mo] = month.split('-').map(Number)
  const first = new Date(y, mo - 1, 1)
  const offset = (first.getDay() + 6) % 7
  const days = new Date(y, mo, 0).getDate()
  const cells = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${pad(i + 1)}`)]
  const move = (n: number) => {
    const d = new Date(y, mo - 1 + n, 1)
    setMonth(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`)
    setPicked(null)
  }
  const today = dayKey()
  const dayList = picked ? byDay.get(picked) ?? [] : []

  return (
    <div className="stack-l">
      <PageHead
        art={{ lottie: '1f39f' }}
        title="Agenda"
        sub="Cuándo nos vemos, las citas a distancia, los viajes y las fechas que importan."
        right={<button className="btn primary" onClick={() => setAdding(picked ?? today)}><Plus size={16} /> Agregar</button>}
      />

      <div className="ag-layout">
        <section className="card ag-cal">
          <div className="row between">
            <button className="icon-btn" onClick={() => move(-1)} aria-label="Mes anterior"><ChevronLeft size={18} /></button>
            <h2 className="display ag-month">{cap(first.toLocaleDateString('es-AR', { month: 'long' }))} {y}</h2>
            <button className="icon-btn" onClick={() => move(1)} aria-label="Mes siguiente"><ChevronRight size={18} /></button>
          </div>
          <div className="ag-grid" role="grid">
            {WEEK.map((w, i) => <span key={i} className="ag-wd">{w}</span>)}
            {cells.map((k, i) =>
              k ? (
                <button
                  key={k}
                  className={`ag-day ${k === today ? 'today' : ''} ${k === picked ? 'on' : ''} ${k < today ? 'past' : ''}`}
                  onClick={() => setPicked(k === picked ? null : k)}
                  aria-label={fmtDay(k, { weekday: 'long', day: 'numeric', month: 'long' })}
                >
                  <span>{Number(k.slice(8))}</span>
                  <i className="ag-dots">
                    {(byDay.get(k) ?? []).slice(0, 3).map((e) => <b key={e.key} style={{ background: typeOf(e.type).color }} />)}
                  </i>
                </button>
              ) : <span key={`x${i}`} />,
            )}
          </div>
          <AnimatePresence mode="wait">
            {picked && (
              <motion.div key={picked} className="ag-picked" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <p className="eyebrow">{fmtDay(picked, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                {dayList.length ? dayList.map((e) => <EventRow key={e.key} e={e} compact />) : <p className="muted small">Nada anotado.</p>}
                <button className="btn ghost small" onClick={() => setAdding(picked)}><Plus size={14} /> Anotar algo este día</button>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <section className="stack-m">
          <h3 className="section-t">Lo que viene</h3>
          {upcoming.length ? upcoming.slice(0, 12).map((e) => <EventRow key={e.key} e={e} />) : <Empty art={{ lottie: '2708' }}>Cuando sepan cuándo se ven, anótenlo acá y lo contamos juntos desde el inicio.</Empty>}
          {past.length > 0 && (
            <>
              <button className="btn ghost small" onClick={() => setShowPast((s) => !s)}>{showPast ? 'Ocultar lo que ya pasó' : `Ver lo que ya pasó (${past.length})`}</button>
              {showPast && past.map((e) => <EventRow key={e.key} e={e} />)}
            </>
          )}
        </section>
      </div>

      <AddEvent day={adding} onClose={() => setAdding(null)} />
    </div>
  )
}

function EventRow({ e, compact }: { e: Entry; compact?: boolean }) {
  const { remove, me } = useStore()
  const { name } = usePeople()
  const t = typeOf(e.type)
  const d = daysBetween(new Date(), parseDay(e.date))
  const when = d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : d > 1 && d < 60 ? `En ${d} días` : null
  return (
    <motion.article layout className={`ag-ev ${compact ? 'compact' : ''}`} style={{ ['--ev' as string]: t.color }}>
      {!compact && <Art {...t.art} size={38} play="still" />}
      <div className="grow">
        <p className="eyebrow">
          {fmtDay(e.date, { weekday: compact ? undefined : 'short', day: 'numeric', month: 'short' })}
          {e.end && e.end !== e.date ? ` al ${fmtDay(e.end, { day: 'numeric', month: 'short' })}` : ''}
          {e.time ? ` · ${e.time}` : ''} · {t.label}
          {e.tentative ? ' · a confirmar' : ''}
        </p>
        <b>{e.title}</b>
        {e.note && !compact && <p className="small muted">{e.note}</p>}
      </div>
      {when && !compact && <span className="pill on">{when}</span>}
      {e.item && !e.auto && !compact && <span className="small muted">{name(e.item.author)}</span>}
      {e.item && e.item.author === me && <ConfirmDelete onYes={() => remove(e.item!.id)} />}
    </motion.article>
  )
}

function AddEvent({ day, onClose }: { day: string | null; onClose: () => void }) {
  const { add } = useStore()
  const toast = useToast()
  const blank = (date: string): Ev => ({ title: '', date, type: 'encuentro' })
  const [d, setD] = useState<Ev>(blank(dayKey()))
  const [lastDay, setLastDay] = useState<string | null>(null)
  if (day && day !== lastDay) {
    setLastDay(day)
    setD(blank(day))
  }
  const save = async () => {
    const ev: Ev = { ...d, title: d.title.trim() || typeOf(d.type).label }
    if (!ev.end || ev.end <= ev.date) delete ev.end
    if (!ev.time) delete ev.time
    await add<Ev>('event', ev)
    toast({ text: 'Anotado en la agenda', art: typeOf(ev.type).art })
    setLastDay(null)
    onClose()
  }
  return (
    <Modal open={!!day} onClose={() => { setLastDay(null); onClose() }} label="Anotar en la agenda">
      <h2 className="display">Anotar en la agenda</h2>
      <div className="stack-m mt-m">
        <div className="chips">
          {EVENT_TYPES.map((t) => (
            <button key={t.id} className={`chip ${d.type === t.id ? 'on' : ''}`} onClick={() => setD({ ...d, type: t.id })}>{t.label}</button>
          ))}
        </div>
        <input className="input" placeholder={d.type === 'encuentro' ? '¿Dónde nos vemos? (opcional)' : '¿Qué es?'} value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} />
        <div className="ag-dates">
          <label className="field">Desde<input className="input" type="date" value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} /></label>
          <label className="field">Hasta (opcional)<input className="input" type="date" min={d.date} value={d.end ?? ''} onChange={(e) => setD({ ...d, end: e.target.value || undefined })} /></label>
          <label className="field">Hora<input className="input" type="time" value={d.time ?? ''} onChange={(e) => setD({ ...d, time: e.target.value || undefined })} /></label>
        </div>
        <textarea className="input" rows={2} placeholder="Una nota (opcional)" value={d.note ?? ''} onChange={(e) => setD({ ...d, note: e.target.value || undefined })} />
        <label className="row gap-s small"><input type="checkbox" checked={!!d.tentative} onChange={(e) => setD({ ...d, tentative: e.target.checked })} /> Todavía es a confirmar</label>
        <button className="btn primary" disabled={!d.date} onClick={save}>Guardar</button>
      </div>
    </Modal>
  )
}
