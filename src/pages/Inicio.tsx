import { motion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Art } from '../components/Art'
import { SOFT } from '../components/refugio/Fluir'
import { useToast } from '../components/ui'
import { MOODS, NEEDS } from '../lib/content'
import { dayKey, daysBetween, greeting, parseDay } from '../lib/dates'
import { daysTogether } from '../lib/game'
import { useItems, usePeople, useStore } from '../lib/store'
import { CozyLine } from './Home'

const stagger = { show: { transition: { staggerChildren: 0.07 } } }
const rise = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const } } }

/** Inicio del refugio: un saludo, cómo estás, una pregunta suave y las puertas del refugio. */
export default function Inicio() {
  const { settings } = useStore()
  const { P } = usePeople()
  const n = daysTogether(settings.start) + 1
  return (
    <motion.div className="stack-l" variants={stagger} initial="hidden" animate="show">
      <motion.section variants={rise} className="hero">
        <div className="house-pet idle"><Art lottie={P.a.animal} size={88} /></div>
        <div>
          <p className="eyebrow">{new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="display xl">{greeting()}, {P.a.name}</h1>
          <CozyLine />
          <Link to="/universo" className="muted link-soft">Hoy se prendió la estrella número {n} de tu universo <ArrowRight size={14} /></Link>
        </div>
      </motion.section>
      <div className="grid-home">
        <motion.div variants={rise} className="span-2"><Today /></motion.div>
        <motion.div variants={rise} className="span-2"><Pregunta /></motion.div>
        <motion.div variants={rise} className="span-2"><Puertas /></motion.div>
      </div>
    </motion.div>
  )
}

type Mood = { day: string; mood: string; need?: string; note?: string }
const SOFT_MOODS = ['triste', 'abrumo', 'malestar', 'agotamiento', 'sensible']
/** ¿Cómo estás hoy? Solo para ella: queda en su universo. */
function Today() {
  const { add, update, me } = useStore()
  const moods = useItems<Mood>('mood')
  const today = dayKey()
  const mine = moods.filter((m) => m.author === me && m.data.day === today).at(-1)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Mood>({ day: today, mood: '' })
  const m = (id?: string) => MOODS.find((x) => x.id === id)
  const save = async () => {
    if (mine) await update(mine.id, { ...mine.data, ...draft })
    else await add('mood', draft)
    setEditing(false)
  }
  return (
    <div className="card stack-m">
      <div>
        <p className="eyebrow">¿Cómo estás hoy?</p>
        <p className="muted small">Sin obligación. Solo si tenés ganas, y lo cambiás cuando quieras.</p>
      </div>
      {!editing && (mine ? (
        <button className="mood-now" onClick={() => { setDraft(mine.data); setEditing(true) }}>
          <Art lottie={m(mine.data.mood)?.lottie} size={54} />
          <div><b>{m(mine.data.mood)?.label}</b>{mine.data.need && <div className="small muted">{mine.data.need}</div>}</div>
        </button>
      ) : <button className="btn soft" style={{ alignSelf: 'flex-start' }} onClick={() => { setDraft({ day: today, mood: '' }); setEditing(true) }}>Contar cómo estoy</button>)}
      {!editing && mine && SOFT_MOODS.includes(mine.data.mood) && (
        <Link to="/calma" className="small link-soft">El refugio está acá, para lo que necesites <ArrowRight size={12} /></Link>
      )}
      {editing && (
        <motion.div className="mood-edit" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
          <div className="mood-grid">
            {MOODS.map((x) => (
              <button key={x.id} className={`mood-opt ${draft.mood === x.id ? 'on' : ''}`} onClick={() => setDraft({ ...draft, mood: x.id })}>
                <Art lottie={x.lottie} size={44} play={draft.mood === x.id ? 'loop' : 'still'} />
                <span>{x.label}</span>
              </button>
            ))}
          </div>
          {draft.mood && (
            <>
              <p className="small muted mt-m">¿Qué te vendría bien? (opcional)</p>
              <div className="chips">
                {NEEDS.map((x) => <button key={x} className={`chip ${draft.need === x ? 'on' : ''}`} onClick={() => setDraft({ ...draft, need: draft.need === x ? undefined : x })}>{x}</button>)}
              </div>
              <input className="input mt-s" placeholder="Algo más, si querés…" value={draft.note ?? ''} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
            </>
          )}
          <div className="row gap-s mt-m">
            <button className="btn primary" disabled={!draft.mood} onClick={save}>Guardar</button>
            <button className="btn ghost" onClick={() => setEditing(false)}>Mejor después</button>
          </div>
        </motion.div>
      )}
    </div>
  )
}

/** Una pregunta suave por día. La respuesta va a su diario. */
function Pregunta() {
  const { add, me } = useStore()
  const toast = useToast()
  const today = dayKey()
  const idx = daysBetween(new Date(2026, 0, 1), parseDay(today))
  const q = SOFT[((idx % SOFT.length) + SOFT.length) % SOFT.length]
  const answered = useItems<{ day: string; prompt?: string }>('diary').some((p) => p.author === me && p.data.day === today && p.data.prompt === q)
  const [text, setText] = useState('')
  return (
    <div className="card question">
      <p className="eyebrow">Una pregunta para hoy</p>
      <h2 className="display q">{q}</h2>
      {answered ? (
        <p className="muted small">Ya la contestaste hoy. Está guardada en <Link to="/diario" className="link-soft">tu diario</Link>.</p>
      ) : (
        <form className="stack-s" onSubmit={async (e) => {
          e.preventDefault()
          if (!text.trim()) return
          await add('diary', { day: today, text: text.trim(), prompt: q, private: true })
          setText('')
          toast({ text: 'Guardado en tu diario, solo para vos', art: { lottie: '1f4da' } })
        }}>
          <textarea className="input" rows={3} placeholder="Lo que salga…" value={text} onChange={(e) => setText(e.target.value)} />
          <div className="row between wrap gap-s">
            <span className="small muted">No hay respuestas correctas.</span>
            <button className="btn primary small" disabled={!text.trim()}>Guardar en mi diario</button>
          </div>
        </form>
      )}
    </div>
  )
}

const DOORS = [
  { to: '/calma?camino=calmarme', title: 'Calmarme', sub: 'Respirar, un sonido, algo para mirar.', art: { img: 'wind_face' } },
  { to: '/calma?camino=soltar', title: 'Sacarlo de adentro', sub: 'Escribir, soltar, dibujar.', art: { lottie: '1f343' } },
  { to: '/calma?camino=fluir', title: 'Encontrarme', sub: 'Cosas lentas, sin objetivo.', art: { img: 'lotus' } },
  { to: '/diario', title: 'Escribir', sub: 'Tu diario, solo tuyo.', art: { lottie: '1f4da' } },
  { to: '/calma?act=linda', title: 'Una cosa linda', sub: 'Una línea de algo bueno de hoy.', art: { img: 'sunflower' } },
  { to: '/rincon', title: 'Mi rincón', sub: 'Tu tablero, tus plantas, tu calma.', art: { img: 'house_with_garden' } },
]
function Puertas() {
  return (
    <div className="stack-m">
      <p className="eyebrow">¿Qué tenés ganas de hacer?</p>
      <div className="act-grid">
        {DOORS.map((d) => (
          <Link key={d.to} to={d.to} className="act">
            <Art {...d.art} size={46} play="hover" />
            <span><b>{d.title}</b><span className="small muted">{d.sub}</span></span>
          </Link>
        ))}
      </div>
    </div>
  )
}
