import { motion } from 'motion/react'
import { BookOpen, Check, ExternalLink, Feather, Music2, Newspaper, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Art } from '../components/Art'
import { celebrate, Empty, Modal, PageHead, Segmented, useToast } from '../components/ui'
import type { Item } from '../lib/backend'
import type { Who } from '../lib/config'
import { ago, dayKey, fmtDay } from '../lib/dates'
import {
  BOOKS, DAY_DE, DAY_NAMES, extrasFor, LIBRARY, levelOf, mondayOf, nextStep, ROUTINE, skill, SKILLS, SOFT_SONGS, songLinks, tasksFor, topicFor, weekOf,
  type Course, type DeLog, type DeRes, type Level, type Skill, type Task,
} from '../lib/deutsch'
import { useCalmMotion } from '../lib/motion'
import { useItems, usePeople, useStore } from '../lib/store'
import '../styles/deutsch.css'

type Tab = 'heute' | 'woche' | 'mediathek'
type Draft = Partial<DeLog> & { skill: Skill }

export default function Deutsch() {
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) || 'heute'
  const [draft, setDraft] = useState<Draft | null>(null)
  return (
    <div className="stack-l deutsch">
      <PageHead art={{ img: 'red_paper_lantern' }} title="Deutsch" sub="Aprendemos alemán juntos. El material viene de afuera; acá lo organizamos, lo anotamos y vemos crecer nuestro pueblito." />
      <Segmented value={tab} onChange={(t) => setParams({ tab: t }, { replace: true })} options={[{ id: 'heute', label: 'Heute' }, { id: 'woche', label: 'Woche' }, { id: 'mediathek', label: 'Mediathek' }]} />
      {tab === 'heute' && <Heute onLog={setDraft} />}
      {tab === 'woche' && <Woche onLog={setDraft} />}
      {tab === 'mediathek' && <Mediathek onLog={setDraft} />}
      <LogModal draft={draft} onClose={() => setDraft(null)} />
    </div>
  )
}

/* =================== Datos comunes =================== */

function useLogs() {
  const logs = useItems<DeLog>('de_log')
  return useMemo(() => {
    const total = Object.fromEntries(SKILLS.map((s) => [s.id, 0])) as Record<Skill, number>
    const byWho: Record<Who, Record<Skill, number>> = { a: { ...total }, b: { ...total } }
    for (const l of logs) {
      total[l.data.skill] = (total[l.data.skill] ?? 0) + l.data.min
      if (l.author) byWho[l.author][l.data.skill] = (byWho[l.author][l.data.skill] ?? 0) + l.data.min
    }
    return { logs, total, byWho }
  }, [logs])
}
const studied = (logs: Item<DeLog>[], w: Who, day: string) => logs.some((l) => l.author === w && l.data.day === day)
const minsOf = (logs: Item<DeLog>[], f: (l: Item<DeLog>) => boolean) => logs.filter(f).reduce((n, l) => n + l.data.min, 0)
const fmtMin = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`)

/* =================== HEUTE =================== */

function Heute({ onLog }: { onLog: (d: Draft) => void }) {
  return (
    <div className="stack-l">
      <Dorf />
      <div className="de-grid">
        <TodayTasks onLog={onLog} />
        <Extras onLog={onLog} />
        <Recent onLog={onLog} />
      </div>
    </div>
  )
}

/** El pueblito: cada habilidad es un edificio que crece con los minutos de los dos. Nunca baja. */
function Dorf() {
  const { logs, total, byWho } = useLogs()
  const { P } = usePeople()
  const calm = useCalmMotion()
  const [sel, setSel] = useState<Skill | null>(null)
  const today = dayKey()
  const both = studied(logs, 'a', today) && studied(logs, 'b', today)
  const s = sel ? skill(sel) : null
  // el cielo se recorta según el edificio más alto, así el pueblo se ve grande desde el principio
  const tallest = Math.max(...SKILLS.map((k) => {
    const L = levelOf(total[k.id])
    if (k.id === 'palabras') return L >= 4 ? 96 : 40
    if (L === 0) return 48
    return Math.min(4, Math.ceil(L / 2)) * 30 + 34 + (L >= 5 ? 22 : 0) + (L >= 7 ? 10 : 0)
  }))
  const vy = Math.min(118, 196 - tallest - 8)
  return (
    <section className="card dorf-card">
      <div className="row between wrap gap-s">
        <div><h2 className="section-t">Unser Dorf</h2><p className="small muted">Cada minuto que estudian hace crecer un edificio. Si un día no pueden, no pasa nada: el pueblo los espera igual.</p></div>
        {both && <span className="pill on">Hoy estudiaron los dos: pasa el tranvía</span>}
      </div>
      <div className="dorf-scroll"><svg className="dorf" viewBox={`0 ${vy} 640 ${236 - vy}`} role="img" aria-label="Nuestro pueblito alemán">
        <path className="dorf-hill far" d="M0 150 Q120 95 250 135 T520 120 T640 135 V236 H0Z" />
        <path className="dorf-hill" d="M0 175 Q160 140 330 168 T640 160 V236 H0Z" />
        <rect className="dorf-ground" x="0" y="196" width="640" height="40" />
        <line className="dorf-rail" x1="0" x2="640" y1="222" y2="222" />
        {SKILLS.map((k, i) => (
          <Building key={k.id} id={k.id} x={58 + i * 105} min={total[k.id]} on={sel === k.id} onPick={() => setSel(sel === k.id ? null : k.id)} />
        ))}
        {both && (
          <g className={`dorf-tram ${calm ? 'still' : ''}`}>
            <rect x="0" y="203" width="58" height="16" rx="5" />
            <rect className="tw" x="6" y="206" width="9" height="6" rx="1.5" /><rect className="tw" x="19" y="206" width="9" height="6" rx="1.5" /><rect className="tw" x="32" y="206" width="9" height="6" rx="1.5" /><rect className="tw" x="45" y="206" width="8" height="6" rx="1.5" />
            <line x1="29" y1="203" x2="35" y2="190" className="tpole" />
          </g>
        )}
      </svg></div>
      {s && sel && (
        <motion.div className="dorf-detail row gap-s" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
          <Art {...s.art} size={36} />
          <div className="grow small">
            <b>{s.place}</b> · {s.label} ({s.de}): {fmtMin(total[sel])} entre los dos
            <span className="muted"> ({P.a.name} {fmtMin(byWho.a[sel])} · {P.b.name} {fmtMin(byWho.b[sel])})</span>
            <br /><span className="muted">{nextStep(total[sel]) ? `Crece de nuevo a los ${fmtMin(nextStep(total[sel])!)}.` : 'Ya está completo. ¡Qué orgullo!'}</span>
          </div>
        </motion.div>
      )}
    </section>
  )
}

const WALL: Record<Skill, string> = { ver: '#f3d6d2', escuchar: '#dfe7d6', leer: '#efe1c6', hablar: '#f1d3c0', escribir: '#d8e2ec', palabras: '#dfe7d6' }
const ROOF: Record<Skill, string> = { ver: '#c98378', escuchar: '#8fae96', leer: '#b8876a', hablar: '#d48f8b', escribir: '#7f98b0', palabras: '#8fae96' }

function Building({ id, x, min, on, onPick }: { id: Skill; x: number; min: number; on: boolean; onPick: () => void }) {
  const L = levelOf(min)
  const k = skill(id)
  const base = 196
  const label = <text className="dorf-label" x={x} y={233} textAnchor="middle">{k.place}</text>
  const props = { role: 'button', tabIndex: 0, 'aria-label': `${k.place}: ${fmtMin(min)}`, onClick: onPick, onKeyDown: (e: React.KeyboardEvent) => (e.key === 'Enter' || e.key === ' ') && onPick(), className: `dorf-b ${on ? 'on' : ''}` }
  if (id === 'palabras') {
    // el jardín: un cerco y plantas que van apareciendo
    const plants = Math.min(12, L * 2)
    return (
      <g {...props}>
        <rect className="dorf-hit" x={x - 44} y={120} width={88} height={80} />
        <rect className="dorf-plot" x={x - 40} y={base - 14} width={80} height={14} rx="4" />
        {Array.from({ length: 9 }, (_, j) => <rect key={j} className="dorf-fence" x={x - 40 + j * 10} y={base - 24} width="3" height="14" rx="1" />)}
        {L >= 4 && (
          <motion.g initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ transformOrigin: `${x + 26}px ${base}px` }}>
            <rect x={x + 23} y={base - 54} width="6" height="40" rx="2" className="dorf-trunk" />
            <circle cx={x + 26} cy={base - 62} r={L >= 6 ? 22 : 16} className="dorf-leaf" />
          </motion.g>
        )}
        {Array.from({ length: plants }, (_, j) => {
          const px = x - 34 + (j % 6) * 11, py = base - 14 - (j >= 6 ? 8 : 0)
          return (
            <motion.g key={j} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: j * 0.04 }} style={{ transformOrigin: `${px}px ${py}px` }}>
              <line x1={px} y1={py} x2={px} y2={py - 10} className="dorf-stem" />
              <circle cx={px} cy={py - 12} r="3.4" className={`dorf-bloom b${j % 3}`} />
            </motion.g>
          )
        })}
        {L === 0 && <Sign x={x} />}
        {label}
      </g>
    )
  }
  if (L === 0)
    return (
      <g {...props}>
        <rect className="dorf-hit" x={x - 40} y={120} width={80} height={80} />
        <rect className="dorf-plan" x={x - 30} y={base - 40} width={60} height={40} rx="3" />
        <Sign x={x} />
        {label}
      </g>
    )
  const floors = Math.min(4, Math.ceil(L / 2))
  const fh = 30, w = 70, top = base - floors * fh
  return (
    <g {...props}>
      <rect className="dorf-hit" x={x - 44} y={top - 50} width={88} height={base - top + 54} />
      <motion.g key={floors} initial={{ scaleY: 0.85, opacity: 0.4 }} animate={{ scaleY: 1, opacity: 1 }} transition={{ type: 'spring', damping: 14 }} style={{ transformOrigin: `${x}px ${base}px` }}>
        {L >= 4 && <rect className="dorf-chim" x={x + 16} y={top - 26} width="9" height="18" />}
        {L >= 4 && id === 'hablar' && <g className="dorf-smoke"><circle cx={x + 20} cy={top - 32} r="4" /><circle cx={x + 24} cy={top - 42} r="5" /><circle cx={x + 19} cy={top - 54} r="6" /></g>}
        <path d={`M${x - w / 2 - 6} ${top} L${x} ${top - 28} L${x + w / 2 + 6} ${top} Z`} style={{ fill: ROOF[id] }} className="dorf-roof" />
        <rect className="wall" x={x - w / 2} y={top} width={w} height={floors * fh} style={{ fill: WALL[id] }} />
        {/* Fachwerk: las vigas de madera */}
        <rect className="beam" x={x - w / 2} y={top} width={w} height={floors * fh} fill="none" />
        {Array.from({ length: floors }, (_, f) => {
          const fy = top + f * fh
          const ground = f === floors - 1
          return (
            <g key={f}>
              {f > 0 && <line className="beam" x1={x - w / 2} x2={x + w / 2} y1={fy} y2={fy} />}
              {!ground && <><line className="beam thin" x1={x - w / 2} y1={fy} x2={x - w / 2 + 14} y2={fy + fh} /><line className="beam thin" x1={x + w / 2} y1={fy} x2={x + w / 2 - 14} y2={fy + fh} /></>}
              <rect className={`dw ${L >= 2 ? 'lit' : ''}`} x={x - 24} y={fy + 8} width="12" height="14" rx="2" />
              <rect className={`dw ${L >= 2 ? 'lit' : ''}`} x={x + 12} y={fy + 8} width="12" height="14" rx="2" />
              {L >= 3 && <g className="dorf-box"><rect x={x - 26} y={fy + 22} width="16" height="3" rx="1" /><rect x={x + 10} y={fy + 22} width="16" height="3" rx="1" /><circle cx={x - 22} cy={fy + 21} r="2" /><circle cx={x - 14} cy={fy + 21} r="2" /><circle cx={x + 14} cy={fy + 21} r="2" /><circle cx={x + 22} cy={fy + 21} r="2" /></g>}
              {ground && <rect className="dorf-door" x={x - 6} y={fy + 10} width="12" height={fh - 10} rx="5" />}
            </g>
          )
        })}
        <rect className="dorf-signboard" x={x - 22} y={top + floors * fh - fh - 2} width="44" height="9" rx="2" />
        <text className="dorf-signtext" x={x} y={top + floors * fh - fh + 5} textAnchor="middle">{k.place.toUpperCase()}</text>
        {L >= 5 && <g className="dorf-flag"><line x1={x} y1={top - 28} x2={x} y2={top - 48} /><path d={`M${x} ${top - 48} l14 4 l-14 4z`} /></g>}
        {L >= 7 && <circle className="dorf-star" cx={x} cy={top - 56} r="3" />}
      </motion.g>
      {L >= 6 && <g className="dorf-lamp"><line x1={x - 44} y1={base} x2={x - 44} y2={base - 30} /><circle cx={x - 44} cy={base - 32} r="3.5" /></g>}
      {label}
    </g>
  )
}
function Sign({ x }: { x: number }) {
  return (
    <g className="dorf-sign">
      <line x1={x} y1={196} x2={x} y2={176} />
      <rect x={x - 16} y={166} width="32" height="12" rx="2" />
      <text x={x} y={175} textAnchor="middle">bald</text>
    </g>
  )
}

/** Las tres cosas chiquitas de hoy, según el día de la semana. */
function TodayTasks({ onLog }: { onLog: (d: Draft) => void }) {
  const { me } = useStore()
  const { other, P } = usePeople()
  const { logs } = useLogs()
  const [soft, setSoft] = useState(false)
  const today = dayKey()
  const d = new Date()
  const tasks = tasksFor(d)
  const doneBy = (w: Who, t: Task) => logs.some((l) => l.author === w && l.data.day === today && l.data.task === t.id)
  const mineMin = minsOf(logs, (l) => l.author === me && l.data.day === today)
  const theirMin = minsOf(logs, (l) => l.author === other && l.data.day === today)
  return (
    <section className="card stack-m span-2">
      <div className="row between wrap gap-s">
        <div><p className="eyebrow">{DAY_DE[d.getDay()]} · {DAY_NAMES[d.getDay()]}</p><h2 className="section-t">Heute</h2></div>
        <button className="btn soft small" onClick={() => setSoft(true)}>Hoy voy suave</button>
      </div>
      <div className="de-tasks">
        {tasks.map((t) => {
          const mine = doneBy(me, t), theirs = doneBy(other, t)
          return (
            <button key={t.id} className={`de-task ${mine ? 'done' : ''}`} onClick={() => !mine && onLog({ skill: t.skill, min: t.min, task: t.id, what: t.title })}>
              <Art {...skill(t.skill).art} size={38} play="hover" />
              <div className="grow">
                <b>{t.title}</b> <span className="muted small">· {t.min} min</span>
                <p className="small muted">{t.sub}</p>
                {theirs && <p className="small de-other">{P[other].name} ya lo hizo</p>}
              </div>
              <span className={`de-check ${mine ? 'on' : ''}`}>{mine && <Check size={16} />}</span>
            </button>
          )
        })}
      </div>
      <p className="small muted">Hoy: vos {fmtMin(mineMin)} · {P[other].name} {fmtMin(theirMin)}. <button className="link-btn" onClick={() => onLog({ skill: 'escuchar' })}>Anotar otra cosa</button></p>
      <SoftModal open={soft} onClose={() => setSoft(false)} onLog={onLog} />
    </section>
  )
}

/** Para los días en que no da: algo lento para escuchar, y cuenta igual. */
function SoftModal({ open, onClose, onLog }: { open: boolean; onClose: () => void; onLog: (d: Draft) => void }) {
  const song = SOFT_SONGS[new Date().getDate() % SOFT_SONGS.length]
  const links = songLinks(song)
  return (
    <Modal open={open} onClose={onClose} label="Modo suave">
      <div className="stack-m center">
        <Art lottie="1f3b6" size={56} />
        <h2 className="section-t">Hoy, solo escuchar</h2>
        <p className="muted">Sin tarjetas ni tareas. Una canción lenta, con un té si querés. Cuenta igual para el pueblo.</p>
        <p className="display de-song-title">{song.title}</p>
        <p className="small muted">{song.artist}</p>
        <div className="row gap-s center-x wrap">
          <a className="btn ghost small" href={links.yt} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} /> YouTube</a>
          <a className="btn ghost small" href={links.spotify} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} /> Spotify</a>
          <button className="btn primary small" onClick={() => { onLog({ skill: 'escuchar', min: 5, what: `${song.artist}: ${song.title}`, soft: true }); onClose() }}>La escuché</button>
        </div>
      </div>
    </Modal>
  )
}

/** Los extras: la canción y la lectura del día, y el libro de la semana. Iguales para los dos. */
function Extras({ onLog }: { onLog: (d: Draft) => void }) {
  const { song, read, book } = extrasFor()
  const links = songLinks(song)
  return (
    <section className="card stack-m span-2">
      <h2 className="section-t">Los extras de hoy</h2>
      <div className="de-extras">
        <div className="de-extra">
          <p className="eyebrow row gap-s"><Music2 size={14} /> Canción del día · {song.level}</p>
          <p className="display de-song-title">{song.title}</p>
          <p className="small"><b>{song.artist}</b></p>
          <p className="small muted grow">{song.why}</p>
          <div className="row gap-s wrap">
            <a className="btn ghost small" href={links.yt} target="_blank" rel="noopener noreferrer">Con letra</a>
            <a className="btn ghost small" href={links.spotify} target="_blank" rel="noopener noreferrer">Spotify</a>
            <button className="btn soft small" onClick={() => onLog({ skill: 'escuchar', min: 5, what: `${song.artist}: ${song.title}`, task: 'cancion' })}>La escuché</button>
          </div>
        </div>
        <div className="de-extra">
          <p className="eyebrow row gap-s"><Newspaper size={14} /> Para leer hoy · {read.level}</p>
          <p className="display de-song-title">{read.source}</p>
          <p className="small muted grow">{read.idea}</p>
          <div className="row gap-s wrap">
            <a className="btn ghost small" href={read.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} /> Abrir</a>
            <button className="btn soft small" onClick={() => onLog({ skill: 'leer', min: 10, what: read.source, url: read.url, task: 'lectura' })}>Lo leí</button>
          </div>
        </div>
        <div className="de-extra">
          <p className="eyebrow row gap-s"><BookOpen size={14} /> Libro de la semana · {book.level}</p>
          <p className="display de-song-title">{book.title}</p>
          <p className="small"><b>{book.author}</b></p>
          <p className="small muted grow">{book.why}</p>
          <div className="row gap-s wrap">
            <a className="btn ghost small" href={`https://www.google.com/search?tbm=bks&q=${encodeURIComponent(`${book.title} ${book.author}`)}`} target="_blank" rel="noopener noreferrer">Buscarlo</a>
            <button className="btn soft small" onClick={() => onLog({ skill: 'leer', min: 15, what: book.title })}>Leí un poco</button>
          </div>
        </div>
      </div>
    </section>
  )
}

function Recent({ onLog }: { onLog: (d: Draft) => void }) {
  const { me, remove } = useStore()
  const { name } = usePeople()
  const { logs } = useLogs()
  const last = logs.slice(-8).reverse()
  return (
    <section className="card stack-m span-2">
      <div className="row between wrap gap-s"><h2 className="section-t">Lo último</h2><button className="btn primary small" onClick={() => onLog({ skill: 'ver' })}><Plus size={14} /> Anotar minutos</button></div>
      {last.length === 0 ? (
        <Empty art={{ lottie: '1f331' }}>Todavía no anotaron nada. Lo primero que hagan, por chiquito que sea, planta el pueblo.</Empty>
      ) : (
        <div className="stack-xs">
          {last.map((l) => (
            <div key={l.id} className="bucket-item small">
              <Art {...skill(l.data.skill).art} size={22} play="still" />
              <span className="grow"><b>{name(l.author)}</b> · {skill(l.data.skill).label.toLowerCase()} {fmtMin(l.data.min)}{l.data.what ? ` · ${l.data.what}` : ''}{l.data.soft ? ' · suave' : ''}</span>
              <span className="muted">{ago(l.created_at)}</span>
              {l.author === me && <button className="icon-btn" onClick={() => remove(l.id)} aria-label="Borrar"><Trash2 size={14} /></button>}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

/* =================== Anotar minutos =================== */

const MINS = [5, 10, 15, 20, 30, 45, 60, 90]
function LogModal({ draft, onClose }: { draft: Draft | null; onClose: () => void }) {
  return (
    <Modal open={!!draft} onClose={onClose} label="Anotar minutos">
      {draft && <LogForm key={JSON.stringify(draft)} draft={draft} onDone={onClose} />}
    </Modal>
  )
}
function LogForm({ draft, onDone }: { draft: Draft; onDone: () => void }) {
  const { add } = useStore()
  const { total } = useLogs()
  const toast = useToast()
  const calm = useCalmMotion()
  const [d, setD] = useState<Draft>({ min: 15, ...draft })
  const save = async () => {
    const before = levelOf(total[d.skill])
    const entry: DeLog = { day: dayKey(), skill: d.skill, min: d.min ?? 15 }
    if (d.what?.trim()) entry.what = d.what.trim()
    if (d.url?.trim()) entry.url = d.url.trim()
    if (d.task) entry.task = d.task
    if (d.soft) entry.soft = true
    await add<DeLog>('de_log', entry)
    const after = levelOf(total[d.skill] + entry.min)
    const k = skill(d.skill)
    if (after > before) {
      celebrate(calm, { particleCount: 40, colors: ['#e1b866', '#d48f8b', '#8fae96'] })
      toast({ text: <>¡El <b>{k.place}</b> creció! Sehr gut.</>, art: k.art })
    } else toast({ text: <>Anotado: {fmtMin(entry.min)} de {k.label.toLowerCase()}. Gut gemacht.</>, art: k.art })
    onDone()
  }
  return (
    <div className="stack-m">
      <h2 className="section-t">Anotar minutos</h2>
      <div className="chips">
        {SKILLS.map((s) => <button key={s.id} className={`chip ${d.skill === s.id ? 'on' : ''}`} onClick={() => setD({ ...d, skill: s.id })}>{s.label}</button>)}
      </div>
      <p className="small muted">{skill(d.skill).hint}</p>
      <div className="chips">
        {MINS.map((m) => <button key={m} className={`chip ${d.min === m ? 'on' : ''}`} onClick={() => setD({ ...d, min: m })}>{m} min</button>)}
      </div>
      <input className="input" placeholder="Qué fue (opcional): un episodio, una canción…" maxLength={120} value={d.what ?? ''} onChange={(e) => setD({ ...d, what: e.target.value })} />
      <input className="input" placeholder="Link (opcional)" inputMode="url" maxLength={300} value={d.url ?? ''} onChange={(e) => setD({ ...d, url: e.target.value })} />
      <button className="btn primary" onClick={save}><Check size={16} /> Guardar</button>
    </div>
  )
}

/* =================== WOCHE =================== */

function Woche({ onLog }: { onLog: (d: Draft) => void }) {
  const { add, update } = useStore()
  const course = useItems<Course>('de_course')[0]
  const { logs } = useLogs()
  const { P } = usePeople()
  const [editing, setEditing] = useState(false)
  const today = dayKey()
  const week = course ? weekOf(course.data.start, today) : 0
  const topic = topicFor(Math.max(1, week))
  const mon = mondayOf()
  const thisWeek = logs.filter((l) => l.data.day >= mon)
  const dow = new Date().getDay()
  if (!course || editing)
    return (
      <section className="card stack-m center">
        <Art lottie="1f3af" size={64} />
        <h2 className="section-t">{course ? 'Cambiar el comienzo' : 'Empezar el camino'}</h2>
        <p className="muted">Son 16 semanas hasta el A1, un tema por semana. Elijan el lunes en que arrancan; pueden cambiarlo cuando quieran.</p>
        <StartPicker initial={course?.data.start ?? mondayOf()} onSave={async (start) => { if (course) await update<Course>(course.id, { start }); else await add<Course>('de_course', { start }); setEditing(false) }} />
      </section>
    )
  return (
    <div className="de-grid">
      <section className="card stack-m span-2 de-topic">
        <div className="row between wrap gap-s">
          <div><p className="eyebrow">Semana {week}{week <= 16 ? ' de 16 · camino A1' : ' · camino A2'}</p><h2 className="section-t">{topic.title}</h2></div>
          <button className="link-btn small" onClick={() => setEditing(true)}>Arrancamos el {fmtDay(course.data.start)}</button>
        </div>
        {week <= 16 && <div className="de-progress" aria-hidden><i style={{ width: `${(week / 16) * 100}%` }} /></div>}
        <p>{topic.grammar}</p>
        <div className="de-examples">{topic.examples.map((e) => <p key={e} className="display">{e}</p>)}</div>
        <div className="de-two">
          <div className="stack-s"><p className="eyebrow">Para la cita del miércoles</p><ul className="de-list">{topic.talk.map((t) => <li key={t}>{t}</li>)}</ul></div>
          <div className="stack-s"><p className="eyebrow row gap-s"><Feather size={13} /> La carta del viernes</p><p className="small">{topic.write}</p></div>
        </div>
      </section>
      <section className="card stack-m span-2">
        <h2 className="section-t">La rutina</h2>
        <p className="small muted">45 a 60 minutos por día cada uno, más dos citas por llamada. Si un día no da, el modo suave alcanza.</p>
        <div className="de-week">
          {[1, 2, 3, 4, 5, 6, 0].map((i) => {
            const r = ROUTINE[i]
            return (
              <button key={i} className={`de-day ${i === dow ? 'today' : ''} ${r.date ? 'date' : ''}`} onClick={() => onLog({ skill: r.skill, min: r.min, what: r.focus, task: i === dow ? 'foco' : undefined })}>
                <span className="eyebrow">{DAY_NAMES[i].slice(0, 3)}</span>
                <Art {...skill(r.skill).art} size={30} play="still" />
                <b className="small">{r.focus}</b>
                <span className="small muted">{r.todo}</span>
              </button>
            )
          })}
        </div>
      </section>
      <section className="card stack-m span-2">
        <h2 className="section-t">Esta semana</h2>
        <div className="de-bars">
          {SKILLS.map((s) => {
            const a = minsOf(thisWeek, (l) => l.author === 'a' && l.data.skill === s.id)
            const b = minsOf(thisWeek, (l) => l.author === 'b' && l.data.skill === s.id)
            const max = Math.max(60, ...SKILLS.map((x) => minsOf(thisWeek, (l) => l.data.skill === x.id)))
            return (
              <div key={s.id} className="de-bar">
                <span className="small">{s.label}</span>
                <div className="de-bar-track">
                  <motion.i initial={{ width: 0 }} animate={{ width: `${(a / max) * 100}%` }} style={{ background: P.a.color }} />
                  <motion.i initial={{ width: 0 }} animate={{ width: `${(b / max) * 100}%` }} style={{ background: P.b.color }} />
                </div>
                <span className="small muted">{fmtMin(a + b)}</span>
              </div>
            )
          })}
        </div>
        <p className="small muted"><i className="de-dot" style={{ background: P.a.color }} /> {P.a.name} {fmtMin(minsOf(thisWeek, (l) => l.author === 'a'))} · <i className="de-dot" style={{ background: P.b.color }} /> {P.b.name} {fmtMin(minsOf(thisWeek, (l) => l.author === 'b'))}</p>
      </section>
    </div>
  )
}
function StartPicker({ initial, onSave }: { initial: string; onSave: (d: string) => void }) {
  const [v, setV] = useState(initial)
  return (
    <div className="row gap-s center-x wrap">
      <input type="date" className="input" style={{ width: 'auto' }} value={v} onChange={(e) => setV(e.target.value)} />
      <button className="btn primary small" disabled={!v} onClick={() => onSave(v)}>Empezamos</button>
    </div>
  )
}

/* =================== MEDIATHEK =================== */

function Mediathek({ onLog }: { onLog: (d: Draft) => void }) {
  const { add, remove, me } = useStore()
  const { name } = usePeople()
  const mine = useItems<DeRes>('de_res')
  const [sk, setSk] = useState<Skill | 'todo'>('todo')
  const [lv, setLv] = useState<Level | 'todo'>('todo')
  const [adding, setAdding] = useState(false)
  const [f, setF] = useState<DeRes>({ title: '', url: '', skill: 'ver', level: 'A1' })
  const all = [
    ...mine.map((m) => ({ ...m.data, id: m.id, by: `Sumado por ${name(m.author)}`, own: m.author === me, free: undefined as boolean | undefined })),
    ...LIBRARY.map((r, i) => ({ ...r, id: `lib${i}`, own: false })),
  ].filter((r) => (sk === 'todo' || r.skill === sk) && (lv === 'todo' || r.level === lv))
  const okUrl = /^https?:\/\/\S+$/.test(f.url.trim())
  return (
    <div className="stack-m">
      <section className="card stack-m">
        <div className="row between wrap gap-s">
          <div><h2 className="section-t">Mediathek</h2><p className="small muted">Lo esencial para cada habilidad y nivel. Casi todo gratis. Sumen lo que vayan encontrando.</p></div>
          <button className="btn primary small" onClick={() => setAdding((x) => !x)}><Plus size={14} /> Sumar</button>
        </div>
        {adding && (
          <motion.form className="stack-s de-add" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} onSubmit={async (e) => { e.preventDefault(); if (!f.title.trim() || !okUrl) return; await add<DeRes>('de_res', { ...f, title: f.title.trim(), url: f.url.trim(), note: f.note?.trim() || undefined }); setF({ title: '', url: '', skill: f.skill, level: f.level }); setAdding(false) }}>
            <input className="input" placeholder="Nombre (un canal, un podcast, una serie…)" maxLength={80} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
            <input className="input" placeholder="https://…" inputMode="url" maxLength={300} value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} />
            <input className="input" placeholder="Por qué está bueno (opcional)" maxLength={140} value={f.note ?? ''} onChange={(e) => setF({ ...f, note: e.target.value })} />
            <div className="chips">{SKILLS.map((s) => <button type="button" key={s.id} className={`chip ${f.skill === s.id ? 'on' : ''}`} onClick={() => setF({ ...f, skill: s.id })}>{s.label}</button>)}</div>
            <div className="chips">{(['A1', 'A2', 'B1'] as Level[]).map((l) => <button type="button" key={l} className={`chip ${f.level === l ? 'on' : ''}`} onClick={() => setF({ ...f, level: l })}>{l}</button>)}</div>
            <button className="btn primary small" disabled={!f.title.trim() || !okUrl}>Guardar</button>
          </motion.form>
        )}
        <div className="chips">
          <button className={`chip ${sk === 'todo' ? 'on' : ''}`} onClick={() => setSk('todo')}>Todo</button>
          {SKILLS.map((s) => <button key={s.id} className={`chip ${sk === s.id ? 'on' : ''}`} onClick={() => setSk(s.id)}>{s.label}</button>)}
        </div>
        <div className="chips">
          {(['todo', 'A1', 'A2', 'B1'] as const).map((l) => <button key={l} className={`chip ${lv === l ? 'on' : ''}`} onClick={() => setLv(l)}>{l === 'todo' ? 'Todos los niveles' : l}</button>)}
        </div>
      </section>
      <div className="de-res-grid">
        {all.map((r) => (
          <motion.article key={r.id} layout className="card de-res">
            <div className="row gap-s">
              <Art {...skill(r.skill).art} size={34} play="hover" />
              <div className="grow"><b>{r.title}</b><p className="small muted">{r.by}</p></div>
              <span className="tag">{r.level}</span>
            </div>
            {r.note && <p className="small">{r.note}</p>}
            <div className="row gap-s wrap">
              <a className="btn ghost small" href={r.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} /> Abrir</a>
              <button className="btn soft small" onClick={() => onLog({ skill: r.skill, min: 20, what: r.title, url: r.url })}>Anotar minutos</button>
              {r.own && <button className="icon-btn" onClick={() => remove(r.id)} aria-label="Borrar"><Trash2 size={14} /></button>}
            </div>
          </motion.article>
        ))}
      </div>
      <p className="small muted center">Más libros para cuando avancen: {BOOKS.filter((b) => b.level !== 'A1').map((b) => b.title).join(', ')}.</p>
    </div>
  )
}
