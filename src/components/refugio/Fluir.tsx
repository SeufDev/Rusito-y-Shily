import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight, Pause, Pencil, Play, Plus, Shuffle, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ambient, type Channel } from '../../lib/ambient'
import type { Item } from '../../lib/backend'
import { dayKey, fmtDay, pad } from '../../lib/dates'
import { useTracks } from '../../lib/music'
import { useItems, useStore } from '../../lib/store'
import { Art } from '../Art'
import { Empty, useToast } from '../ui'

/* ---------- Mi lugar seguro: una escena que ella arma para "entrar" con los ojos ---------- */
const SCENES: { id: string; label: string; sound: Partial<Record<Channel, number>> }[] = [
  { id: 'playa', label: 'Playa al atardecer', sound: { olas: 0.6, viento: 0.12 } },
  { id: 'bosque', label: 'Bosque', sound: { pajaros: 0.45, arroyo: 0.35, viento: 0.15 } },
  { id: 'cuarto', label: 'Cuarto con plantas', sound: { lluvia: 0.45, fuego: 0.25 } },
  { id: 'montana', label: 'Montaña', sound: { viento: 0.35, pajaros: 0.15 } },
  { id: 'noche', label: 'Lago de noche', sound: { grillos: 0.35, arroyo: 0.2 } },
]
const THINGS = ['potted_plant', 'herb', 'cactus', 'sunflower', 'lotus', 'white_flower', 'hibiscus', 'evergreen_tree', 'deciduous_tree', 'palm_tree',
  'cat', 'black_cat', 'dog', 'poodle', 'rabbit', 'hedgehog', 'turtle', 'owl', 'duck', 'penguin', 'llama', 'bird',
  'candle', 'hot_beverage', 'teapot', 'books', 'couch_and_lamp', 'bed', 'teddy_bear', 'yarn', 'wind_chime', 'red_paper_lantern', 'kite', 'spiral_shell', 'rock', 'crescent_moon', 'sun', 'cloud']
type Thing = { img: string; x: number; y: number; s: number }
type Safe = { scene: string; things: Thing[]; private: true }
const STARTER: Thing[] = [
  { img: 'couch_and_lamp', x: 30, y: 74, s: 1.6 }, { img: 'potted_plant', x: 70, y: 76, s: 1.2 }, { img: 'cat', x: 50, y: 84, s: 1 },
  { img: 'candle', x: 84, y: 80, s: 0.8 }, { img: 'books', x: 14, y: 84, s: 0.9 },
]
export function SafePlace() {
  const { add, update, me } = useStore()
  const mine = useItems<Safe>('safeplace').find((s) => s.author === me)
  const [edit, setEdit] = useState(!mine)
  const [inside, setInside] = useState(false)
  const [draft, setDraft] = useState<Safe>(mine?.data ?? { scene: 'cuarto', things: STARTER, private: true })
  const box = useRef<HTMLDivElement>(null)
  const drag = useRef<number | null>(null)
  useEffect(() => { if (mine && !edit) setDraft(mine.data) }, [mine, edit])
  useEffect(() => () => { if (inside) ambient.stopAll() }, [inside])
  const scene = SCENES.find((s) => s.id === draft.scene) ?? SCENES[2]
  const save = async (d: Safe) => (mine ? update<Safe>(mine.id, d) : add<Safe>('safeplace', d))
  const enter = () => {
    setInside(true)
    for (const [ch, v] of Object.entries(scene.sound)) ambient.set(ch as Channel, v!)
  }
  const leave = () => { setInside(false); ambient.stopAll() }
  const move = (e: React.PointerEvent) => {
    if (drag.current === null || !box.current) return
    const r = box.current.getBoundingClientRect()
    const x = Math.min(95, Math.max(5, ((e.clientX - r.left) / r.width) * 100))
    const y = Math.min(95, Math.max(8, ((e.clientY - r.top) / r.height) * 100))
    setDraft((d) => ({ ...d, things: d.things.map((t, i) => (i === drag.current ? { ...t, x, y } : t)) }))
  }
  return (
    <div className="stack-m">
      <div ref={box} className={`safe-scene sc-${scene.id} ${inside ? 'inside' : ''}`} onPointerMove={edit ? move : undefined} onPointerUp={() => (drag.current = null)}>
        <i className="sc-layer far" /><i className="sc-layer mid" /><i className="sc-layer near" />
        {draft.things.map((t, i) => (
          <span key={i} className={`sc-thing ${edit ? 'editing' : ''}`} style={{ left: `${t.x}%`, top: `${t.y}%`, ['--d' as string]: `${(i % 5) * 0.7}s` }}
            onPointerDown={edit ? (e) => { drag.current = i; (e.currentTarget as Element).setPointerCapture(e.pointerId) } : undefined}
            onPointerMove={edit ? move : undefined}
            onPointerUp={edit ? () => (drag.current = null) : undefined}>
            <Art img={t.img} size={Math.round(44 * t.s)} />
            {edit && <button className="sc-x" onPointerDown={(e) => e.stopPropagation()} onClick={() => setDraft((d) => ({ ...d, things: d.things.filter((_, j) => j !== i) }))} aria-label="Sacar"><X size={11} /></button>}
          </span>
        ))}
        {inside && <motion.p className="sc-words" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0.75] }} transition={{ duration: 8 }}>Estás acá. Nada te apura. Mirá cada cosa despacio.</motion.p>}
      </div>
      {edit ? (
        <div className="card stack-m">
          <div className="chips">{SCENES.map((s) => <button key={s.id} className={`chip ${draft.scene === s.id ? 'on' : ''}`} onClick={() => setDraft({ ...draft, scene: s.id })}>{s.label}</button>)}</div>
          <p className="small muted">Tocá lo que quieras sumar. Después lo arrastrás a donde te guste.</p>
          <div className="thing-pick">
            {THINGS.map((img) => (
              <button key={img} onClick={() => draft.things.length < 18 && setDraft({ ...draft, things: [...draft.things, { img, x: 15 + Math.random() * 70, y: 55 + Math.random() * 30, s: 0.85 + Math.random() * 0.4 }] })}>
                <Art img={img} size={34} />
              </button>
            ))}
          </div>
          <div className="row gap-s"><button className="btn primary" onClick={async () => { await save(draft); setEdit(false) }}>Guardar mi lugar</button>{mine && <button className="btn ghost" onClick={() => { setDraft(mine.data); setEdit(false) }}>Cancelar</button>}</div>
        </div>
      ) : (
        <div className="row gap-s wrap center-x">
          {inside ? <button className="btn ghost" onClick={leave}>Salir despacio</button> : <button className="btn primary" onClick={enter}><Play size={15} /> Entrar, con sonido</button>}
          <button className="btn ghost" onClick={() => { leave(); setEdit(true) }}><Pencil size={14} /> Cambiar cosas</button>
        </div>
      )}
      <p className="small muted center">Es tuyo y solo lo ves vos. Cuando entres, si querés, cerrá los ojos e imaginá que estás ahí.</p>
    </div>
  )
}

/* ---------- Tejer despacio: puntos que se suman, sin objetivo ni cuenta ---------- */
const YARNS = ['#e8a9a4', '#f0c59a', '#efe0a6', '#b9d7b0', '#a6cfd0', '#a9bde3', '#c6b3e0', '#e2b6cf', '#f4efe6']
export function Knit() {
  const [rows, setRows] = useState<string[][]>(() => [...Array(6)].map((_, i) => Array(12).fill(i < 3 ? YARNS[5] : YARNS[0])).concat([[]]))
  const [yarn, setYarn] = useState(YARNS[0])
  const [hold, setHold] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const stitch = () => {
    setRows((r) => {
      const last = r[r.length - 1]
      const next = last.length >= 12 ? [...r, [yarn]] : [...r.slice(0, -1), [...last, yarn]]
      return next.length > 40 ? next.slice(-40) : next
    })
    ambient.plop(0.025)
  }
  useEffect(() => {
    if (!hold) return
    const t = setInterval(stitch, 260)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hold, yarn])
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [rows])
  return (
    <div className="game-wrap center-x">
      <div className="scarf-wrap">
        <div className="scarf">
          {rows.map((r, i) => (
            <div key={i} className="scarf-row">{r.map((c, j) => <i key={j} style={{ ['--y' as string]: c }} />)}</div>
          ))}
          <div ref={end} />
        </div>
      </div>
      <button className={`btn primary knit-btn ${hold ? 'on' : ''}`} onClick={stitch} onPointerDown={() => setTimeout(() => setHold(true), 0)} onPointerUp={() => setHold(false)} onPointerLeave={() => setHold(false)}>
        Un punto
      </button>
      <div className="inks">{YARNS.map((c) => <button key={c} className={`ink ${yarn === c ? 'on' : ''}`} style={{ background: c }} onClick={() => setYarn(c)} aria-label="Color de lana" />)}</div>
      <p className="small muted center">Tocá, o dejá apretado, y la bufanda crece. No hay que terminarla: es para que las manos y la cabeza vayan despacio.</p>
    </div>
  )
}

/* ---------- Una cosa linda de hoy: una línea por día, un frasco para releer ---------- */
type Good = { day: string; text: string; private: true }
export function GoodThing() {
  const { add, update, me } = useStore()
  const list = useItems<Good>('goodthing').filter((g) => g.author === me)
  const today = list.find((g) => g.data.day === dayKey())
  const past = list.filter((g) => g !== today)
  const [text, setText] = useState(today?.data.text ?? '')
  const [pick, setPick] = useState<Item<Good> | null>(null)
  const toast = useToast()
  return (
    <div className="stack-l">
      <div className="card stack-m">
        <p className="eyebrow">{fmtDay(dayKey(), { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <input className="input" maxLength={140} placeholder="Una cosa linda de hoy, aunque sea chiquita…" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="row between wrap gap-s">
          <p className="small muted">Una sola línea. Si hoy no hay, también está bien.</p>
          <button className="btn primary" disabled={!text.trim() || text.trim() === today?.data.text} onClick={async () => {
            if (today) await update<Good>(today.id, { ...today.data, text: text.trim() })
            else await add<Good>('goodthing', { day: dayKey(), text: text.trim(), private: true })
            toast({ text: 'Al frasco', art: { lottie: '1f31f' } })
          }}>{today ? 'Cambiarla' : 'Guardar'}</button>
        </div>
      </div>
      <div className="good-jar-wrap">
        <div className="good-jar">
          {list.slice(-24).map((g, i) => <i key={g.id} style={{ ['--r' as string]: `${(i * 37) % 50 - 25}deg`, ['--h' as string]: `${(i * 53) % 360}` }} />)}
        </div>
        {past.length > 0 ? (
          <button className="btn ghost" onClick={() => setPick(past[Math.floor(Math.random() * past.length)])}><Shuffle size={14} /> Sacar un papelito</button>
        ) : <p className="small muted">Con los días, el frasco se va llenando de cosas lindas para releer.</p>}
        <AnimatePresence>
          {pick && (
            <motion.div className="card good-slip" initial={{ opacity: 0, y: 10, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0 }}>
              <p className="eyebrow">{fmtDay(pick.data.day, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              <p className="display">{pick.data.text}</p>
              <button className="btn ghost small" onClick={() => setPick(null)}>Guardarlo de nuevo</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

/* ---------- Mis colores: un color por día, solo para ella, sin colores buenos ni malos ---------- */
export const MOOD_COLORS = [
  { id: 'sol', label: 'Sol', c: '#f4d27a' }, { id: 'durazno', label: 'Durazno', c: '#f3b393' }, { id: 'rosa', label: 'Rosa', c: '#eeaab6' },
  { id: 'lavanda', label: 'Lavanda', c: '#c4b2e6' }, { id: 'cielo', label: 'Cielo', c: '#a8cdee' }, { id: 'mar', label: 'Mar', c: '#7fb5b8' },
  { id: 'musgo', label: 'Musgo', c: '#a7c29a' }, { id: 'nube', label: 'Nube', c: '#c9c6c1' }, { id: 'noche', label: 'Noche', c: '#6f6f9c' },
]
type MC = { day: string; color: string; private: true }
export function MoodColors() {
  const { add, update, me } = useStore()
  const list = useItems<MC>('moodcolor').filter((m) => m.author === me)
  const byDay = useMemo(() => new Map(list.map((m) => [m.data.day, m])), [list])
  const today = byDay.get(dayKey())
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const lead = (month.getDay() + 6) % 7
  const key = (d: number) => `${month.getFullYear()}-${pad(month.getMonth() + 1)}-${pad(d)}`
  const color = (id?: string) => MOOD_COLORS.find((c) => c.id === id)?.c
  const label = month.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
  return (
    <div className="stack-l">
      <div className="card stack-m">
        <p>¿De qué color es hoy?</p>
        <div className="mood-colors">
          {MOOD_COLORS.map((c) => (
            <button key={c.id} className={`mood-color ${today?.data.color === c.id ? 'on' : ''}`} onClick={() => (today ? update<MC>(today.id, { ...today.data, color: c.id }) : add<MC>('moodcolor', { day: dayKey(), color: c.id, private: true }))}>
              <i style={{ background: c.c }} /><span className="small">{c.label}</span>
            </button>
          ))}
        </div>
        <p className="small muted">No hay colores buenos ni malos, ni hace falta elegir todos los días. Solo lo ves vos.</p>
      </div>
      <div className="card stack-m">
        <div className="row between">
          <button className="icon-btn" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Mes anterior"><ChevronLeft size={18} /></button>
          <b>{label.charAt(0).toUpperCase() + label.slice(1)}</b>
          <button className="icon-btn" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Mes siguiente"><ChevronRight size={18} /></button>
        </div>
        <div className="mc-grid">
          {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <span key={i} className="mc-h">{d}</span>)}
          {Array.from({ length: lead }, (_, i) => <span key={'e' + i} />)}
          {Array.from({ length: days }, (_, i) => {
            const c = color(byDay.get(key(i + 1))?.data.color)
            return <span key={i} className={`mc-day ${c ? 'has' : ''}`} style={c ? { background: c } : undefined}>{i + 1}</span>
          })}
        </div>
      </div>
    </div>
  )
}

/* ---------- Preguntas suaves: una pregunta amable, la respuesta va al diario privado ---------- */
export const SOFT = [
  '¿Qué necesita tu cuerpo ahora mismo?',
  '¿Qué le dirías a una amiga que se siente como vos hoy?',
  '¿Qué cosa chiquita te haría sentir un poco mejor?',
  '¿Qué te está pesando que no es tuyo cargar?',
  '¿Qué hiciste bien hoy, aunque sea mínimo?',
  '¿Dónde sentís la emoción en el cuerpo? ¿Qué forma tiene?',
  'Si este sentimiento pudiera hablar, ¿qué te pediría?',
  '¿Qué te gustaría escuchar ahora?',
  '¿Qué es lo más amable que podés hacer por vos en la próxima hora?',
  '¿Qué cosa de hoy podés dejar para mañana sin culpa?',
  '¿A qué le tenés ganas, aunque sea algo chiquito?',
  '¿Qué te hizo sonreír esta semana?',
  '¿Qué parte tuya necesita un poco de paciencia hoy?',
  '¿Qué te da un poquito de calma cuando todo se mueve?',
  '¿Cómo te gustaría sentirte mañana a la noche?',
  '¿Qué te dirías a vos de chiquita/o?',
  '¿Qué está bien en este momento, aunque sea una sola cosa?',
  '¿Qué límite te gustaría poner y por qué?',
]
export function SoftQuestions() {
  const { add } = useStore()
  const toast = useToast()
  const [i, setI] = useState(() => new Date().getDate() % SOFT.length)
  const [text, setText] = useState('')
  const q = SOFT[i % SOFT.length]
  return (
    <div className="card stack-m soft-q">
      <AnimatePresence mode="wait"><motion.p key={q} className="display soft-q-t" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{q}</motion.p></AnimatePresence>
      <textarea className="input paper-input" rows={5} placeholder="Lo que salga…" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row between wrap gap-s">
        <button className="btn ghost small" onClick={() => setI(i + 1)}><Shuffle size={14} /> Otra pregunta</button>
        <button className="btn primary" disabled={!text.trim()} onClick={async () => {
          await add('diary', { day: dayKey(), text: text.trim(), prompt: q, private: true })
          setText('')
          toast({ text: 'Guardado en tu diario, solo para vos', art: { lottie: '1f4da' } })
        }}>Guardar en mi diario</button>
      </div>
      <p className="small muted">No hay respuestas correctas. Si no te sale nada, también es una respuesta.</p>
    </div>
  )
}

/* ---------- Música del refugio: una lista aparte, lenta, que cada uno elige ---------- */
export function RefugeMusic() {
  const { update, me } = useStore()
  const mine = useItems<{ who: string; refugeSongs?: string[] }>('profile').find((p) => p.data.who === me)
  const chosen = mine?.data.refugeSongs ?? []
  const TRACKS = useTracks().of('a')
  const [picking, setPicking] = useState(false)
  const [cur, setCur] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const audio = useRef<HTMLAudioElement>(null)
  const list = TRACKS.filter((t) => chosen.includes(t.id))
  const play = (id: string) => {
    window.dispatchEvent(new Event('nl-player-pause'))
    setCur(id)
    setTimeout(() => audio.current?.play().catch(() => setPlaying(false)), 0)
  }
  const next = () => {
    if (!list.length) return
    const i = list.findIndex((t) => t.id === cur)
    play(list[(i + 1) % list.length].id)
  }
  const toggle = (id: string) => mine && update(mine.id, { ...mine.data, refugeSongs: chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id] })
  if (!TRACKS.length) return <Empty art={{ lottie: '1f3b6' }}>Todavía no hay canciones. Subilas desde el reproductor (abajo, en la lista) y acá armás tu lista tranquila.</Empty>
  return (
    <div className="stack-m">
      <audio ref={audio} src={TRACKS.find((t) => t.id === cur)?.url} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={next} />
      {list.length ? (
        <div className="card stack-s">
          {list.map((t) => (
            <button key={t.id} className={`song-row ${cur === t.id ? 'on' : ''}`} onClick={() => (cur === t.id && playing ? audio.current?.pause() : cur === t.id ? audio.current?.play() : play(t.id))}>
              {cur === t.id && playing ? <Pause size={16} /> : <Play size={16} />}
              <span className="grow"><b>{t.title}</b> <span className="small muted">{t.artist}</span></span>
            </button>
          ))}
        </div>
      ) : <Empty art={{ lottie: '1f3b6' }}>Elegí canciones lentas, de las que te bajan un cambio.</Empty>}
      <button className="btn ghost" onClick={() => setPicking(!picking)}>{picking ? 'Listo' : <><Plus size={15} /> Elegir canciones</>}</button>
      {picking && (
        <div className="card stack-s">
          {TRACKS.map((t) => (
            <label key={t.id} className="song-row">
              <input type="checkbox" checked={chosen.includes(t.id)} onChange={() => toggle(t.id)} />
              <span className="grow"><b>{t.title}</b> <span className="small muted">{t.artist}</span></span>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}
