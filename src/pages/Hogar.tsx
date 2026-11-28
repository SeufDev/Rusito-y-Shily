import { AnimatePresence, motion } from 'motion/react'
import { Coffee, Heart, Mail, Moon, Plus, Send, Sparkles, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Art } from '../components/Art'
import { Photo, PhotoPicker } from '../components/Photo'
import { Sounds } from '../components/calm/Sounds'
import { useSpace } from '../components/HogarFx'
import { celebrate, Empty, Modal, PageHead, Segmented, useToast } from '../components/ui'
import { backend, type Item } from '../lib/backend'
import type { Who } from '../lib/config'
import { ago, dayKey, daysBetween, fmtDay, hash, parseDay } from '../lib/dates'
import { animalOfDay, nightKey, NUDGES, sundayOf, type CalmLib, type Corner, type First, type Goodnight, type Helps, type JarSlip, type Morning, type RealPlant, type Reminders, type Window } from '../lib/hogar'
import { useCalmMotion } from '../lib/motion'
import { useItems, usePeople, useStore } from '../lib/store'
import '../styles/hogar.css'


const addDays = (k: string, n: number) => { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d) }
/** Lunes de la semana (clave del frasco). */
const weekKey = (d = new Date()) => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return dayKey(x) }
/** El frasco se abre de viernes a domingo. */
const jarOpen = (d = new Date()) => [5, 6, 0].includes(d.getDay())

type Tab = 'rituales' | 'cuidado' | 'suyo'
export default function Hogar() {
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) || 'rituales'
  return (
    <div className="stack-l hogar">
      <PageHead art={{ img: 'house_with_garden' }} title="Hogar" sub="Rituales chiquitos, cuidado y lo de cada uno. Nada exige nada: está para cuando haga falta." />
      <Segmented value={tab} onChange={(t) => setParams({ tab: t }, { replace: true })} options={[{ id: 'rituales', label: 'Rituales' }, { id: 'cuidado', label: 'Cuidado' }, { id: 'suyo', label: 'Lo de cada uno' }]} />
      {tab === 'rituales' && <div className="hogar-grid"><MorningLetters /><DayWindow /><NightSky /><MomentJar /><SlowSunday /><Firsts /></div>}
      {tab === 'cuidado' && <div className="hogar-grid"><FarHug /><SpaceCard /><HelpsMe /><RemindersCard /><section className="card stack-m span-2"><h2 className="section-t">Sonido de fondo</h2><p className="small muted">Bajito, solo si querés. Sigue sonando mientras recorrés la web.</p><Sounds /></section></div>}
      {tab === 'suyo' && <div className="hogar-grid"><AnimalToday /><CornerBoard /><RealPlants /><CalmLibrary /></div>}
    </div>
  )
}

/* =================== RITUALES =================== */

/** Carta del buen día: se deja escrita y aparece a la mañana del día elegido. */
function MorningLetters() {
  const { add, remove, me } = useStore()
  const { other, P } = usePeople()
  const toast = useToast()
  const all = useItems<Morning>('morning')
  const today = dayKey()
  const [text, setText] = useState('')
  const [day, setDay] = useState(addDays(today, 1))
  const [open, setOpen] = useState<Item<Morning> | null>(null)
  const mineScheduled = all.filter((m) => m.author === me && m.data.day > today)
  const forMe = all.filter((m) => m.data.to === me && m.data.day <= today).reverse()
  return (
    <section className="card stack-m">
      <div className="row gap-s"><Art lottie="1f31e" size={40} /><div><h2 className="section-t">Carta del buen día</h2><p className="small muted">Dejala escrita hoy y {P[other].name} la encuentra al abrir la web esa mañana.</p></div></div>
      <textarea className="input" rows={3} placeholder={`Buen día, ${P[other].name}…`} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row gap-s wrap">
        <label className="small muted row gap-s">Para el <input type="date" className="input" min={addDays(today, 1)} value={day} onChange={(e) => setDay(e.target.value)} /></label>
        <button className="btn primary small" disabled={!text.trim() || day <= today} onClick={async () => { await add<Morning>('morning', { to: other, day, text: text.trim() }); setText(''); toast({ text: `Guardada para el ${fmtDay(day)}`, art: { lottie: '1f48c' } }) }}><Send size={14} /> Dejarla lista</button>
      </div>
      {mineScheduled.length > 0 && (
        <div className="stack-xs">
          {mineScheduled.map((m) => <div key={m.id} className="bucket-item small"><Mail size={14} /><span className="grow">Para el {fmtDay(m.data.day)} · “{m.data.text.slice(0, 40)}{m.data.text.length > 40 ? '…' : ''}”</span><button className="icon-btn" onClick={() => remove(m.id)} aria-label="Borrar"><Trash2 size={14} /></button></div>)}
        </div>
      )}
      {forMe.length > 0 && (
        <details className="stack-xs">
          <summary className="small muted">Las que te dejó {P[other].name} ({forMe.length})</summary>
          {forMe.map((m) => <button key={m.id} className="bucket-item small hogar-row" onClick={() => setOpen(m)}><Mail size={14} /><span className="grow">{fmtDay(m.data.day)}</span><span className="muted">{m.data.text.slice(0, 30)}…</span></button>)}
        </details>
      )}
      <MorningModal letter={open} onClose={() => setOpen(null)} />
    </section>
  )
}
export function MorningModal({ letter, onClose }: { letter: Item<Morning> | null; onClose: () => void }) {
  const { update } = useStore()
  const { name } = usePeople()
  useEffect(() => { if (letter && !letter.data.readAt) update<Morning>(letter.id, { ...letter.data, readAt: new Date().toISOString() }) }, [letter?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Modal open={!!letter} onClose={onClose} label="Carta del buen día">
      {letter && (
        <div className="stack-m morning-paper">
          <Art lottie="1f31e" size={56} />
          <p className="eyebrow">Buen día · {fmtDay(letter.data.day, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <p className="paper-body">{letter.data.text}</p>
          <p className="small muted right">— {name(letter.author)}</p>
        </div>
      )}
    </Modal>
  )
}

/** El cielo de las buenas noches: cada uno prende su estrella; si están las dos, se unen. */
function NightSky() {
  const { add, me } = useStore()
  const { other, P } = usePeople()
  const calm = useCalmMotion()
  const all = useItems<Goodnight>('goodnight')
  const tonight = nightKey()
  const lit = (w: Who, k: string) => all.some((g) => g.author === w && g.data.day === k)
  const days = useMemo(() => Array.from({ length: 30 }, (_, i) => addDays(tonight, -29 + i)), [tonight])
  const both = days.filter((k) => lit('a', k) && lit('b', k)).length
  // cada noche tiene su lugar fijo en el cielo (repartido parejo, sin amontonarse)
  const pos = (k: string) => { const n = Math.round(parseDay(k).getTime() / 86400000); return { x: 6 + ((n * 0.6180339887) % 1) * 148, y: 8 + ((n * 0.7548776662) % 1) * 44 } }
  const mine = lit(me, tonight), theirs = lit(other, tonight)
  return (
    <section className="card stack-m span-2">
      <div className="row between wrap gap-s">
        <div className="row gap-s"><Moon size={22} /><div><h2 className="section-t">El cielo de las buenas noches</h2><p className="small muted">Antes de dormir, prendé tu estrella. Si el otro no la prende, no pasa nada: queda una estrella esperando.</p></div></div>
        <button className="btn primary small" disabled={mine} onClick={async () => { await add<Goodnight>('goodnight', { day: tonight }); if (theirs) celebrate(calm, { particleCount: 30, colors: ['#fff6c8', '#e5a3b2'] }) }}>{mine ? 'Tu estrella ya brilla' : 'Prender mi estrella'}</button>
      </div>
      <div className="night-sky">
        <svg viewBox="0 0 160 60" preserveAspectRatio="xMidYMid slice">
          {days.map((k, i) => {
            const p = pos(k), a = lit('a', k), b = lit('b', k)
            const prev = i > 0 && lit('a', days[i - 1]) && lit('b', days[i - 1]) && a && b ? pos(days[i - 1]) : null
            return (
              <g key={k}>
                {!a && !b && <circle cx={p.x} cy={p.y} r={0.35} className="ns-dim" />}
                {prev && <line x1={prev.x} y1={prev.y} x2={p.x} y2={p.y} className="ns-line" />}
                {a && <circle cx={p.x - 2} cy={p.y} r={a && b ? 1.5 : 1.2} className={`ns-star ${k === tonight ? 'now' : ''}`} style={{ fill: P.a.color }} />}
                {b && <circle cx={p.x + 2} cy={p.y} r={a && b ? 1.5 : 1.2} className={`ns-star ${k === tonight ? 'now' : ''}`} style={{ fill: P.b.color }} />}
                {a && b && <line x1={p.x - 2} y1={p.y} x2={p.x + 2} y2={p.y} className="ns-pair" />}
              </g>
            )
          })}
        </svg>
      </div>
      <p className="small muted center">{theirs && mine ? 'Esta noche brillan las dos. Que descansen.' : theirs ? `${P[other].name} ya prendió la suya.` : mine ? `Tu estrella espera la de ${P[other].name}.` : 'Todavía no hay estrellas esta noche.'} · {both} {both === 1 ? 'noche' : 'noches'} con las dos en el último mes</p>
    </section>
  )
}

/** La ventana al día del otro: una foto, una canción y una palabra. Se renueva sola cada día. */
function DayWindow() {
  const { add, update, me } = useStore()
  const { other, P } = usePeople()
  const all = useItems<Window>('window')
  const today = dayKey()
  const mine = all.find((w) => w.author === me && w.data.day === today)
  const theirs = all.find((w) => w.author === other && w.data.day === today)
  const [d, setD] = useState<Window>(mine?.data ?? { day: today })
  useEffect(() => { if (mine) setD(mine.data) }, [mine?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const save = (patch: Partial<Window>) => {
    const next = { ...d, ...patch, day: today }
    setD(next)
    return mine ? update(mine.id, next) : add('window', next)
  }
  return (
    <section className="card stack-m">
      <div className="row gap-s"><Art img="framed_picture" size={40} /><div><h2 className="section-t">La ventana a tu día</h2><p className="small muted">Mañana se renueva sola: no se acumula nada.</p></div></div>
      {theirs ? (
        <div className="window-other">
          {theirs.data.photo && <Photo path={theirs.data.photo} className="window-photo" />}
          <div className="stack-xs">
            <p className="eyebrow">El día de {P[other].name}</p>
            {theirs.data.word && <p className="display window-word">{theirs.data.word}</p>}
            {theirs.data.song && <p className="small">♪ {theirs.data.song}</p>}
          </div>
        </div>
      ) : <p className="small muted">{P[other].name} todavía no abrió su ventana hoy.</p>}
      <div className="stack-s">
        <p className="eyebrow">La tuya</p>
        <input className="input" placeholder="Una palabra de cómo viene tu día" maxLength={30} defaultValue={d.word} onBlur={(e) => e.target.value !== (d.word ?? '') && save({ word: e.target.value.trim() || undefined })} />
        <input className="input" placeholder="Una canción que te acompaña hoy" maxLength={80} defaultValue={d.song} onBlur={(e) => e.target.value !== (d.song ?? '') && save({ song: e.target.value.trim() || undefined })} />
        <PhotoPicker value={d.photo} onChange={(photo) => save({ photo })} />
      </div>
    </section>
  )
}

/** El frasco de los momentos: papelitos doblados durante la semana; se abren juntos el viernes. */
function MomentJar() {
  const { add } = useStore()
  const { name } = usePeople()
  const calm = useCalmMotion()
  const all = useItems<JarSlip>('jarslip')
  const wk = weekKey()
  const now = all.filter((s) => s.data.week === wk)
  const [text, setText] = useState('')
  const [opened, setOpened] = useState(false)
  const canOpen = jarOpen()
  const past = useMemo(() => {
    const m = new Map<string, Item<JarSlip>[]>()
    for (const s of all) if (s.data.week < wk) m.set(s.data.week, [...(m.get(s.data.week) ?? []), s])
    return [...m.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1))
  }, [all, wk])
  return (
    <section className="card stack-m">
      <div className="row gap-s"><Art img="honey_pot" size={40} /><div><h2 className="section-t">El frasco de los momentos</h2><p className="small muted">Tiren papelitos con cosas lindas de la semana. Se abren el viernes.</p></div></div>
      <div className="mjar">
        <div className="jar-in">
          {now.map((s, i) => <motion.i key={s.id} className="slip" initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} style={{ left: `${10 + hash(s.id) * 70}%`, bottom: `${4 + Math.floor(i / 4) * 12}%`, rotate: `${-25 + hash(s.id + 'r') * 50}deg` }} />)}
        </div>
      </div>
      <p className="small muted center">{now.length ? `${now.length} ${now.length === 1 ? 'papelito' : 'papelitos'} esta semana` : 'El frasco está vacío esta semana'}</p>
      <form className="row gap-s" onSubmit={async (e) => { e.preventDefault(); if (!text.trim()) return; await add<JarSlip>('jarslip', { week: wk, text: text.trim() }); setText('') }}>
        <input className="input grow" placeholder="Algo lindo que pasó…" maxLength={200} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn ghost" disabled={!text.trim()}><Plus size={15} /></button>
      </form>
      {canOpen && now.length > 0 && !opened && <button className="btn primary" onClick={() => { setOpened(true); celebrate(calm, { particleCount: 30 }) }}>Abrir el frasco</button>}
      <AnimatePresence>
        {opened && (
          <motion.div className="stack-s" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {now.map((s, i) => <motion.p key={s.id} className="slip-open" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.25 }}>{s.data.text}<span className="small muted"> · {name(s.author)}</span></motion.p>)}
          </motion.div>
        )}
      </AnimatePresence>
      {!canOpen && now.length > 0 && <p className="small muted center">Se puede abrir de viernes a domingo.</p>}
      {past.length > 0 && (
        <details>
          <summary className="small muted">Frascos de otras semanas</summary>
          <div className="stack-s">{past.map(([w, l]) => <div key={w} className="stack-xs"><p className="eyebrow">Semana del {fmtDay(w)}</p>{l.map((s) => <p key={s.id} className="slip-open small">{s.data.text}<span className="muted"> · {name(s.author)}</span></p>)}</div>)}</div>
        </details>
      )}
    </section>
  )
}

/** Domingo lento: una propuesta chiquita cada domingo. */
function SlowSunday() {
  const today = new Date()
  const sunday = new Date(today); sunday.setDate(today.getDate() + ((7 - today.getDay()) % 7))
  const k = dayKey(sunday)
  const [n, setN] = useState(0)
  const idea = sundayOf(k + (n ? ':' + n : ''))
  const isSunday = today.getDay() === 0
  return (
    <section className="card stack-m">
      <div className="row gap-s"><Art img="teapot" size={40} /><div><h2 className="section-t">Domingo lento</h2><p className="small muted">{isSunday ? 'Hoy es domingo. Si tienen ganas:' : `Para el domingo ${fmtDay(k)}, si tienen ganas:`}</p></div></div>
      <p className="display sunday-idea">{idea}</p>
      <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} onClick={() => setN(n + 1)}>Otra idea</button>
    </section>
  )
}

/** Aniversarios chiquitos: los primeros de todo. La web los recuerda el día que cumplen. */
function Firsts() {
  const { add, remove, me } = useStore()
  const { name } = usePeople()
  const list = useItems<First>('first').slice().sort((a, b) => (a.data.date < b.data.date ? -1 : 1))
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const today = dayKey()
  const nextOf = (d: string) => { const p = parseDay(d); const n = new Date(new Date().getFullYear(), p.getMonth(), p.getDate()); if (dayKey(n) < today) n.setFullYear(n.getFullYear() + 1); return n }
  return (
    <section className="card stack-m span-2">
      <div className="row gap-s"><Art lottie="1f496" size={40} /><div><h2 className="section-t">Aniversarios chiquitos</h2><p className="small muted">El primer “te quiero”, la primera llamada larga, el primer regalo… Cuando se cumplen, aparecen en Hoy. Sin presión.</p></div></div>
      <div className="stack-xs">
        {list.length === 0 && <p className="small muted">Todavía no hay ninguno. Ideas: el primer mensaje, la primera vez que se vieron, la primera canción que se dedicaron.</p>}
        {list.map((f) => {
          const n = nextOf(f.data.date)
          const left = daysBetween(new Date(), n)
          return (
            <div key={f.id} className="bucket-item small">
              <Heart size={14} />
              <span className="grow"><b>{f.data.title}</b> · {fmtDay(f.data.date, { day: 'numeric', month: 'long', year: 'numeric' })}</span>
              <span className="muted">{left === 0 ? '¡hoy!' : `en ${left} días`}</span>
              {f.author === me && <button className="icon-btn" onClick={() => remove(f.id)} aria-label={`Borrar (lo cargó ${name(f.author)})`}><Trash2 size={14} /></button>}
            </div>
          )
        })}
      </div>
      <form className="row gap-s wrap" onSubmit={async (e) => { e.preventDefault(); if (!title.trim() || !date) return; await add<First>('first', { title: title.trim(), date }); setTitle(''); setDate('') }}>
        <input className="input grow" placeholder="El primer…" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input className="input" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
        <button className="btn primary small" disabled={!title.trim() || !date}><Plus size={14} /> Sumar</button>
      </form>
    </section>
  )
}

/* =================== CUIDADO =================== */

/** Abrazo a la distancia: los dos mantienen apretado a la vez y la pantalla se llena de calor. */
function FarHug() {
  const { add } = useStore()
  const { other, P } = usePeople()
  const calm = useCalmMotion()
  const [mine, setMine] = useState(false)
  const [theirs, setTheirs] = useState(false)
  const [warm, setWarm] = useState(0)
  const live = useRef<ReturnType<typeof backend.live> | null>(null)
  const lastSeen = useRef(0)
  const saved = useRef(false)
  useEffect(() => {
    const ch = backend.live('abrazo', (m) => { if (m.t === 'hold') { lastSeen.current = Date.now(); setTheirs(true) } if (m.t === 'free') setTheirs(false) })
    live.current = ch
    const t = setInterval(() => { if (Date.now() - lastSeen.current > 1200) setTheirs(false) }, 500)
    return () => { clearInterval(t); ch.send({ t: 'free' }); ch.close() }
  }, [])
  useEffect(() => {
    if (!mine) { live.current?.send({ t: 'free' }); return }
    live.current?.send({ t: 'hold' })
    const t = setInterval(() => live.current?.send({ t: 'hold' }), 400)
    return () => clearInterval(t)
  }, [mine])
  useEffect(() => {
    const t = setInterval(() => setWarm((w) => (mine ? Math.min(1, w + (theirs ? 0.06 : 0.02)) : Math.max(0, w - 0.05))), 100)
    return () => clearInterval(t)
  }, [mine, theirs])
  useEffect(() => {
    if (mine && theirs && warm > 0.95 && !saved.current) { saved.current = true; add('hug', { far: true }); celebrate(calm, { particleCount: 40, colors: ['#f3b8a6', '#e5a3b2', '#ffe1b0'] }) }
    if (!mine) saved.current = false
  }, [mine, theirs, warm]) // eslint-disable-line react-hooks/exhaustive-deps
  const both = mine && theirs
  return (
    <section className="card stack-m span-2 farhug" style={{ ['--warm' as string]: warm }}>
      <div className="farhug-glow" aria-hidden />
      <div className="row gap-s"><Art lottie="1f917" size={40} /><div><h2 className="section-t">Abrazo a la distancia</h2><p className="small muted">Mantené apretado el corazón. Si {P[other].name} lo aprieta al mismo tiempo, se juntan los dos calores.</p></div></div>
      <button
        className={`farhug-btn ${mine ? 'on' : ''} ${both ? 'both' : ''}`}
        onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); setMine(true) }}
        onPointerUp={() => setMine(false)}
        onPointerCancel={() => setMine(false)}
        onContextMenu={(e) => e.preventDefault()}
        aria-label="Mantener apretado para abrazar"
      >
        <Heart size={56} fill="currentColor" strokeWidth={0} />
      </button>
      <p className="center strong">{both ? `Se están abrazando con ${P[other].name}` : mine ? (theirs ? '' : `Abrazando… si ${P[other].name} se suma, se siente más`) : theirs ? `${P[other].name} te está abrazando. Apretá vos también.` : 'Mantené apretado'}</p>
    </section>
  )
}

function SpaceCard() {
  const space = useSpace()
  const { P, other } = usePeople()
  return (
    <section className="card stack-m">
      <div className="row gap-s"><Art lottie="1f54a_fe0f" size={40} /><div><h2 className="section-t">Hoy necesito espacio</h2><p className="small muted">Le avisa a {P[other].name} sin explicar nada, y por hoy la web no te manda avisos. Mañana se apaga solo.</p></div></div>
      <label className="row between gap-m toggle-row">
        <span>{space.mine ? 'Hoy estás con tu espacio' : 'Pedir un poco de espacio hoy'}</span>
        <input type="checkbox" className="switch" checked={space.mine} onChange={(e) => space.set(e.target.checked)} />
      </label>
      {space.theirs && <p className="small soft-note">{P[other].name} pidió un poco de espacio hoy. No hace falta hacer nada: con saber que estás, alcanza.</p>}
    </section>
  )
}

/** Lo que me ayuda: cada uno escribe lo suyo, el otro lo lee para saber cómo acompañar. */
const HELP_FIELDS: { id: keyof Helps; label: string; ph: string }[] = [
  { id: 'comer', label: 'Algo rico que me hace bien', ph: 'Un té con miel, galletitas de limón…' },
  { id: 'escuchar', label: 'Música o cosas para escuchar', ph: 'Un disco, un podcast, tu voz…' },
  { id: 'hablar', label: '¿Que me hablen o que no?', ph: 'Que me escribas cositas cortas, sin preguntas…' },
  { id: 'hacer', label: 'Cosas que me ayudan a bajar', ph: 'Bañarme, ordenar, salir a caminar…' },
  { id: 'evitar', label: 'Lo que mejor no', ph: 'Que me pregunten mucho qué me pasa…' },
]
function HelpsMe() {
  const { add, update, me } = useStore()
  const { other, P } = usePeople()
  const all = useItems<Helps>('helps')
  const mine = all.find((h) => h.author === me)
  const theirs = all.find((h) => h.author === other)
  const [view, setView] = useState<'yo' | 'otro'>(theirs && !mine ? 'otro' : 'yo')
  const save = (patch: Helps) => (mine ? update(mine.id, { ...mine.data, ...patch }) : add('helps', patch))
  return (
    <section className="card stack-m span-2">
      <div className="row between wrap gap-s">
        <div className="row gap-s"><Art lottie="1fac2" size={40} /><div><h2 className="section-t">Lo que me ayuda</h2><p className="small muted">Para los días difíciles: así el otro sabe cómo acompañar sin tener que adivinar.</p></div></div>
        <Segmented value={view} onChange={setView} options={[{ id: 'yo', label: 'Lo mío' }, { id: 'otro', label: `Lo de ${P[other].name}` }]} />
      </div>
      {view === 'yo' ? (
        <div className="helps-grid">
          {HELP_FIELDS.map((f) => (
            <label key={f.id} className="stack-xs"><span className="small strong">{f.label}</span>
              <textarea className="input" rows={2} placeholder={f.ph} defaultValue={mine?.data[f.id]} onBlur={(e) => e.target.value !== (mine?.data[f.id] ?? '') && save({ [f.id]: e.target.value.trim() || undefined })} />
            </label>
          ))}
        </div>
      ) : theirs && HELP_FIELDS.some((f) => theirs.data[f.id]) ? (
        <div className="helps-grid">
          {HELP_FIELDS.filter((f) => theirs.data[f.id]).map((f) => <div key={f.id} className="help-read"><p className="eyebrow">{f.label}</p><p>{theirs.data[f.id]}</p></div>)}
        </div>
      ) : <p className="small muted">{P[other].name} todavía no escribió lo suyo.</p>}
    </section>
  )
}

function RemindersCard() {
  const { me, update } = useStore()
  const profiles = useItems<{ who: Who; reminders?: Reminders }>('profile')
  const mine = profiles.find((p) => p.data.who === me)
  const rem: Reminders = mine?.data.reminders ?? { ids: [], every: 120 }
  const save = (r: Reminders) => mine && update(mine.id, { ...mine.data, reminders: r })
  return (
    <section className="card stack-m">
      <div className="row gap-s"><Art lottie="1f4a7" size={40} /><div><h2 className="section-t">Recordatorios amables</h2><p className="small muted">Solo los que elijas, solo mientras la web está abierta, y nunca de noche. Se cierran con un toque.</p></div></div>
      <div className="chips">{NUDGES.map((n) => <button key={n.id} className={`chip ${rem.ids.includes(n.id) ? 'on' : ''}`} onClick={() => save({ ...rem, ids: rem.ids.includes(n.id) ? rem.ids.filter((x) => x !== n.id) : [...rem.ids, n.id] })}>{n.label}</button>)}</div>
      {rem.ids.length > 0 && (
        <div className="row gap-s wrap"><span className="small muted">Cada</span>{[60, 120, 180].map((m) => <button key={m} className={`chip ${rem.every === m ? 'on' : ''}`} onClick={() => save({ ...rem, every: m })}>{m / 60} {m === 60 ? 'hora' : 'horas'}</button>)}</div>
      )}
    </section>
  )
}

/* =================== LO DE CADA UNO =================== */

function AnimalToday() {
  const a = animalOfDay()
  return (
    <section className="card stack-s center animal-day">
      <p className="eyebrow">El animal de hoy</p>
      <Art {...a.art} size={96} play="loop" />
      <h2 className="display">{a.name}</h2>
      <p>{a.fact}</p>
      <p className="small muted">Mañana viene otro.</p>
    </section>
  )
}

/** Su rincón: un moodboard propio. Cada uno decora el suyo; el del otro se mira. */
const TONES = ['#f3d6cf', '#dce8d5', '#f2e3c3', '#e3d8f0', '#d6e6f2', '#f6e0ea']
const THINGS = ['potted_plant', 'cactus', 'sunflower', 'hibiscus', 'cat', 'dog', 'rabbit', 'turtle', 'penguin', 'dress', 'scarf', 'womans_hat', 'handbag', 'ballet_shoes', 'teapot', 'hot_beverage', 'books', 'candle', 'yarn', 'teddy_bear', 'crescent_moon', 'sparkles', 'ribbon', 'mirror_ball']
function CornerBoard() {
  const { add, remove, me } = useStore()
  const { other, P } = usePeople()
  const all = useItems<Corner>('corner')
  const [who, setWho] = useState<Who>(me)
  const [adding, setAdding] = useState(false)
  const list = all.filter((c) => c.author === who)
  const own = who === me
  return (
    <section className="card stack-m span-2">
      <div className="row between wrap gap-s">
        <div className="row gap-s"><Art img="framed_picture" size={40} /><div><h2 className="section-t">{own ? 'Tu rincón' : `El rincón de ${P[other].name}`}</h2><p className="small muted">{own ? 'Fotos, frases y cositas que te gustan. Solo vos lo decorás.' : 'Solo para mirar: lo decora el otro.'}</p></div></div>
        <Segmented value={who} onChange={setWho} options={[{ id: me, label: 'El mío' }, { id: other, label: `El de ${P[other].name}` }]} />
      </div>
      {list.length === 0 ? (
        <Empty art={{ img: 'potted_plant' }}>{own ? 'Tu rincón está vacío. Sumale lo primero que te guste.' : `${P[other].name} todavía no decoró su rincón.`}</Empty>
      ) : (
        <div className="corner-board">
          {list.map((c) => (
            <motion.div key={c.id} layout className={`corner-tile t-${c.data.type}`} style={{ background: c.data.tone }}>
              {c.data.photo && <Photo path={c.data.photo} className="corner-photo" />}
              {c.data.art && <Art img={c.data.art} size={64} />}
              {c.data.text && <p className={c.data.type === 'nota' ? 'display corner-note' : 'small'}>{c.data.text}</p>}
              {own && <button className="icon-btn corner-x" onClick={() => remove(c.id)} aria-label="Sacar"><Trash2 size={13} /></button>}
            </motion.div>
          ))}
        </div>
      )}
      {own && <button className="btn primary small" style={{ alignSelf: 'flex-start' }} onClick={() => setAdding(true)}><Plus size={14} /> Sumar algo</button>}
      <CornerAdd open={adding} onClose={() => setAdding(false)} onAdd={(c) => add<Corner>('corner', c)} />
    </section>
  )
}
function CornerAdd({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (c: Corner) => Promise<unknown> }) {
  const [type, setType] = useState<Corner['type']>('cosa')
  const [d, setD] = useState<Corner>({ type: 'cosa', tone: TONES[0] })
  useEffect(() => { if (open) { setType('cosa'); setD({ type: 'cosa', tone: TONES[Math.floor(Math.random() * TONES.length)] }) } }, [open])
  const ok = type === 'foto' ? !!d.photo : type === 'nota' ? !!d.text?.trim() : !!d.art
  return (
    <Modal open={open} onClose={onClose} label="Sumar al rincón">
      <div className="stack-m">
        <h3 className="section-t">Sumar a tu rincón</h3>
        <Segmented value={type} onChange={(t) => { setType(t); setD({ ...d, type: t }) }} options={[{ id: 'cosa', label: 'Una cosita' }, { id: 'foto', label: 'Una foto' }, { id: 'nota', label: 'Una frase' }]} />
        {type === 'cosa' && <div className="corner-things">{THINGS.map((t) => <button key={t} className={`corner-thing ${d.art === t ? 'on' : ''}`} onClick={() => setD({ ...d, art: t })}><Art img={t} size={40} /></button>)}</div>}
        {type === 'foto' && <PhotoPicker value={d.photo} onChange={(photo) => setD({ ...d, photo })} />}
        {(type === 'nota' || type === 'foto' || type === 'cosa') && <input className="input" placeholder={type === 'nota' ? 'Una frase que te guste' : 'Un textito (opcional)'} value={d.text ?? ''} onChange={(e) => setD({ ...d, text: e.target.value })} />}
        <div className="row gap-s">{TONES.map((t) => <button key={t} className={`ink-dot ${d.tone === t ? 'on' : ''}`} style={{ background: t }} onClick={() => setD({ ...d, tone: t })} aria-label="Color" />)}</div>
        <button className="btn primary" disabled={!ok} onClick={async () => { await onAdd({ ...d, type, text: d.text?.trim() || undefined }); onClose() }}>Sumar</button>
      </div>
    </Modal>
  )
}

/** Sus plantas reales: una foto de vez en cuando, para ver cómo crecen. Sin alertas. */
function RealPlants() {
  const { add, update, me } = useStore()
  const { name } = usePeople()
  const all = useItems<RealPlant>('realplant')
  const [name_, setName] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const cur = all.find((p) => p.id === open)
  return (
    <section className="card stack-m">
      <div className="row gap-s"><Art img="potted_plant" size={40} /><div><h2 className="section-t">Las plantas de verdad</h2><p className="small muted">Una foto de vez en cuando para ver cómo crecen. Nadie avisa nada, nadie se siente culpable.</p></div></div>
      {all.length > 0 && (
        <div className="plants-row">
          {all.map((p) => (
            <button key={p.id} className="plant-chip" onClick={() => setOpen(p.id)}>
              {p.data.photos.at(-1) ? <Photo path={p.data.photos.at(-1)!.ref} className="plant-thumb" /> : <Art img="seedling" size={44} />}
              <b className="small">{p.data.name}</b>
              <span className="small muted">de {name(p.author)}</span>
            </button>
          ))}
        </div>
      )}
      <form className="row gap-s" onSubmit={async (e) => { e.preventDefault(); if (!name_.trim()) return; await add<RealPlant>('realplant', { name: name_.trim(), photos: [] }); setName('') }}>
        <input className="input grow" placeholder="Nombre de una planta (Pothos, Doña Rosa…)" value={name_} onChange={(e) => setName(e.target.value)} />
        <button className="btn ghost" disabled={!name_.trim()}><Plus size={15} /></button>
      </form>
      <Modal open={!!cur} onClose={() => setOpen(null)} label="Planta">
        {cur && (
          <div className="stack-m">
            <h3 className="section-t">{cur.data.name}</h3>
            {cur.data.photos.length === 0 && <p className="small muted">Todavía sin fotos.</p>}
            <div className="plant-timeline">
              {cur.data.photos.map((ph, i) => <figure key={i}><Photo path={ph.ref} className="plant-photo" /><figcaption className="small muted">{fmtDay(ph.day)}{i > 0 ? ` · ${daysBetween(parseDay(cur.data.photos[0].day), parseDay(ph.day))} días después` : ''}</figcaption></figure>)}
            </div>
            {cur.author === me && <PhotoPicker onChange={(ref) => ref && update<RealPlant>(cur.id, { ...cur.data, photos: [...cur.data.photos, { ref, day: dayKey() }] })} />}
          </div>
        )}
      </Modal>
    </section>
  )
}

/** La biblioteca de calma: frases, canciones y videos que tranquilizan, en un solo lugar. */
const LIB_TYPES: { id: CalmLib['type']; label: string; art: string }[] = [
  { id: 'frase', label: 'Frase', art: '1f4ac' },
  { id: 'cancion', label: 'Canción', art: '1f3b6' },
  { id: 'video', label: 'Video', art: '1f4fa' },
  { id: 'cosa', label: 'Otra cosa', art: '2728' },
]
function CalmLibrary() {
  const { add, remove, me } = useStore()
  const { other, P } = usePeople()
  const all = useItems<CalmLib>('calmlib')
  const [who, setWho] = useState<Who>(me)
  const [type, setType] = useState<CalmLib['type']>('frase')
  const [text, setText] = useState('')
  const [url, setUrl] = useState('')
  const list = all.filter((x) => x.author === who).reverse()
  const own = who === me
  return (
    <section className="card stack-m">
      <div className="row between wrap gap-s">
        <div className="row gap-s"><Art lottie="1f4da" size={40} /><div><h2 className="section-t">Biblioteca de calma</h2><p className="small muted">Lo que tranquiliza, a mano para los días feos.</p></div></div>
        <Segmented value={who} onChange={setWho} options={[{ id: me, label: 'La mía' }, { id: other, label: `La de ${P[other].name}` }]} />
      </div>
      <div className="stack-xs">
        {list.length === 0 && <p className="small muted">{own ? 'Vacía por ahora.' : `${P[other].name} todavía no sumó nada.`}</p>}
        {list.map((x) => (
          <div key={x.id} className="bucket-item small calm-lib-item">
            <Art lottie={LIB_TYPES.find((t) => t.id === x.data.type)?.art} size={22} play="still" />
            <span className="grow">{x.data.url ? <a href={x.data.url} target="_blank" rel="noreferrer">{x.data.text}</a> : x.data.type === 'frase' ? <i>“{x.data.text}”</i> : x.data.text}</span>
            {own && <button className="icon-btn" onClick={() => remove(x.id)} aria-label="Sacar"><Trash2 size={13} /></button>}
          </div>
        ))}
      </div>
      {own && (
        <form className="stack-s" onSubmit={async (e) => { e.preventDefault(); if (!text.trim()) return; const u = url.trim(); await add<CalmLib>('calmlib', { type, text: text.trim(), url: /^https?:\/\//.test(u) ? u : undefined }); setText(''); setUrl('') }}>
          <div className="chips">{LIB_TYPES.map((t) => <button type="button" key={t.id} className={`chip ${type === t.id ? 'on' : ''}`} onClick={() => setType(t.id)}>{t.label}</button>)}</div>
          <input className="input" placeholder={type === 'frase' ? 'Una frase que te calme' : type === 'cancion' ? 'Canción y artista' : type === 'video' ? 'Qué video es' : 'Qué es'} value={text} onChange={(e) => setText(e.target.value)} />
          {type !== 'frase' && <input className="input" placeholder="Link (opcional)" value={url} onChange={(e) => setUrl(e.target.value)} />}
          <button className="btn ghost small" style={{ alignSelf: 'flex-start' }} disabled={!text.trim()}><Plus size={14} /> Guardar</button>
        </form>
      )}
      <Link to="/casita?tab=placard" className="small muted link-soft">¿Y el placard soñado? Está en la Casita →</Link>
    </section>
  )
}

/* =================== EN "HOY" =================== */

/** Lo del hogar que toca hoy, en Hoy: la carta del buen día, la ventana del otro, la estrella, el frasco… */
export function HomeHogar() {
  const { add, me } = useStore()
  const { other, P } = usePeople()
  const toast = useToast()
  const space = useSpace()
  const mornings = useItems<Morning>('morning')
  const windows = useItems<Window>('window')
  const nights = useItems<Goodnight>('goodnight')
  const firsts = useItems<First>('first')
  const jar = useItems<JarSlip>('jarslip')
  const mates = useItems('mate')
  const [open, setOpen] = useState<Item<Morning> | null>(null)
  const today = dayKey()
  const now = new Date()
  const h = now.getHours()
  const letter = mornings.filter((m) => m.data.to === me && m.data.day <= today && !m.data.readAt && (m.data.day < today || h >= 5)).at(-1)
  const theirWindow = windows.find((w) => w.author === other && w.data.day === today)
  const tonight = nightKey()
  const starMine = nights.some((g) => g.author === me && g.data.day === tonight)
  const starTheirs = nights.some((g) => g.author === other && g.data.day === tonight)
  const md = today.slice(5)
  const anniv = firsts.filter((f) => f.data.date.slice(5) === md && f.data.date < today)
  const jarCount = jar.filter((s) => s.data.week === weekKey()).length
  const lastMate = mates.filter((m) => m.author === me).at(-1)
  const theirMate = mates.filter((m) => m.author === other && Date.now() - Date.parse(m.created_at) < 40 * 60_000).at(-1)
  const cards: ReactNode[] = []
  if (space.theirs) cards.push(<div key="space" className="hh-item soft"><Art lottie="1f54a_fe0f" size={34} /><span>{P[other].name} pidió un poco de espacio hoy. No hace falta hacer nada.</span></div>)
  if (letter) cards.push(<button key="morning" className="hh-item glow" onClick={() => setOpen(letter)}><Art lottie="1f48c" size={34} /><span><b>{P[other].name} te dejó una carta del buen día</b><span className="small muted"> · tocá para abrirla</span></span></button>)
  for (const f of anniv) { const y = +today.slice(0, 4) - +f.data.date.slice(0, 4); cards.push(<div key={f.id} className="hh-item"><Art lottie="1f496" size={34} /><span>Hoy hace {y} {y === 1 ? 'año' : 'años'}: <b>{f.data.title.toLowerCase()}</b>.</span></div>) }
  if (theirWindow) cards.push(<Link key="win" to="/hogar" className="hh-item">{theirWindow.data.photo ? <Photo path={theirWindow.data.photo} className="hh-thumb" /> : <Art img="framed_picture" size={34} />}<span>El día de {P[other].name}: <b>{theirWindow.data.word ?? 'abrió su ventana'}</b>{theirWindow.data.song ? <span className="small muted"> · ♪ {theirWindow.data.song}</span> : null}</span></Link>)
  if (theirMate) cards.push(<div key="mate" className="hh-item"><Coffee size={24} /><span>{P[other].name} se está haciendo un mate {ago(theirMate.created_at)}. Si querés, acompañalo.</span></div>)
  if (h >= 20 || h < 5) cards.push(<Link key="star" to="/hogar" className="hh-item"><Moon size={22} /><span>{starMine ? (starTheirs ? 'Esta noche brillan las dos estrellas.' : `Tu estrella espera la de ${P[other].name}.`) : starTheirs ? `${P[other].name} ya prendió su estrella. ¿Prendés la tuya?` : 'Antes de dormir, prendé tu estrella.'}</span></Link>)
  if (now.getDay() === 0) cards.push(<Link key="sun" to="/hogar" className="hh-item"><Art img="teapot" size={34} /><span>Domingo lento: <b>{sundayOf(today)}</b></span></Link>)
  if (jarOpen(now) && jarCount) cards.push(<Link key="jar" to="/hogar" className="hh-item"><Art img="honey_pot" size={34} /><span>Ya se puede abrir el frasco: hay {jarCount} {jarCount === 1 ? 'papelito' : 'papelitos'}.</span></Link>)
  const canMate = !lastMate || Date.now() - Date.parse(lastMate.created_at) > 30 * 60_000
  return (
    <div className="card stack-s home-hogar">
      <div className="row between gap-s"><p className="eyebrow">En casa hoy</p><Link to="/hogar" className="small muted link-soft">Hogar <Sparkles size={12} /></Link></div>
      {cards}
      <div className="row gap-s wrap">
        <button className="btn ghost small" disabled={!canMate} onClick={async () => { await add('mate', {}); toast({ text: `Le avisaste a ${P[other].name}`, art: { img: 'hot_beverage' } }) }}><Coffee size={14} /> {canMate ? 'Me estoy haciendo un mate' : 'Mate avisado'}</button>
      </div>
      <MorningModal letter={open} onClose={() => setOpen(null)} />
    </div>
  )
}

