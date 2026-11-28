import { AnimatePresence, motion } from 'motion/react'
import { Check, ExternalLink, Lock, Plus } from 'lucide-react'
import { useState } from 'react'
import { Art } from '../components/Art'
import { celebrate, Empty, Modal, PageHead, Segmented, useToast } from '../components/ui'
import type { Item } from '../lib/backend'
import type { Who } from '../lib/config'
import { dayKey, fmtDay } from '../lib/dates'
import { useCalmMotion } from '../lib/motion'
import { useItems, usePeople, useStore } from '../lib/store'
import { ConfirmDelete } from './Memories'
import { Bucket } from './Together'

/** Lo que soñamos: deseos, viajes, metas, el hogar que imaginamos y lo que ahorramos para vernos. */
type Tab = 'deseos' | 'viajes' | 'metas' | 'hogar' | 'ahorros'
export default function Futuro() {
  const [tab, setTab] = useState<Tab>('deseos')
  return (
    <div className="stack-l">
      <PageHead art={{ lottie: '2708' }} title="Futuro" sub="Sin fechas obligatorias ni apuro. Lo que queremos vivir, a dónde ir y lo que vamos armando." />
      <Segmented value={tab} onChange={setTab} options={[{ id: 'deseos', label: 'Algún día' }, { id: 'viajes', label: 'Viajes' }, { id: 'metas', label: 'Metas' }, { id: 'hogar', label: 'Hogar soñado' }, { id: 'ahorros', label: 'Ahorros' }]} />
      {tab === 'deseos' && <Bucket />}
      {tab === 'viajes' && <Trips />}
      {tab === 'metas' && <Goals />}
      {tab === 'hogar' && <Home />}
      {tab === 'ahorros' && <Savings />}
    </div>
  )
}

/* ---------- Viajes ---------- */
type TripStatus = 'idea' | 'planificado' | 'confirmado' | 'hecho'
type Trip = { place: string; from?: string; to?: string; status: TripStatus; budget?: string; note?: string; todo: { t: string; done?: boolean }[] }
const TRIP_STATUS: { id: TripStatus; label: string }[] = [
  { id: 'idea', label: 'Idea' },
  { id: 'planificado', label: 'Planeando' },
  { id: 'confirmado', label: 'Confirmado' },
  { id: 'hecho', label: 'Hecho' },
]
function Trips() {
  const trips = useItems<Trip>('trip')
  const [adding, setAdding] = useState(false)
  const order: TripStatus[] = ['confirmado', 'planificado', 'idea', 'hecho']
  const sorted = [...trips].sort((a, b) => order.indexOf(a.data.status) - order.indexOf(b.data.status) || (a.data.from ?? '9').localeCompare(b.data.from ?? '9'))
  return (
    <div className="stack-l">
      <div className="row between">
        <p className="small muted grow">Fechas y presupuestos pueden ser aproximados. Si se confirma, anótenlo también en la Agenda.</p>
        <button className="btn primary" onClick={() => setAdding(true)}><Plus size={16} /> Viaje</button>
      </div>
      {!trips.length && <Empty art={{ lottie: '2708' }}>El próximo reencuentro, unas vacaciones, ese lugar que siempre nombran.</Empty>}
      <div className="trip-grid">{sorted.map((t) => <TripCard key={t.id} t={t} />)}</div>
      <AddTrip open={adding} onClose={() => setAdding(false)} />
    </div>
  )
}
function TripCard({ t }: { t: Item<Trip> }) {
  const { update, remove, me } = useStore()
  const { name } = usePeople()
  const [item, setItem] = useState('')
  const set = (p: Partial<Trip>) => update<Trip>(t.id, { ...t.data, ...p })
  const done = t.data.todo.filter((x) => x.done).length
  return (
    <motion.article layout className={`card stack-m trip ${t.data.status}`}>
      <div className="row gap-s">
        <Art lottie={t.data.status === 'hecho' ? '1f4f8' : '2708'} size={40} play="still" />
        <div className="grow">
          <p className="eyebrow">{t.data.from ? `${fmtDay(t.data.from, { day: 'numeric', month: 'short', year: 'numeric' })}${t.data.to ? ` al ${fmtDay(t.data.to, { day: 'numeric', month: 'short' })}` : ''}` : 'Sin fecha todavía'}{t.data.budget ? ` · ${t.data.budget}` : ''}</p>
          <h3 className="display wl-title">{t.data.place}</h3>
        </div>
      </div>
      <div className="chips">{TRIP_STATUS.map((s) => <button key={s.id} className={`pill ${t.data.status === s.id ? 'on' : ''}`} onClick={() => set({ status: s.id })}>{s.label}</button>)}</div>
      {t.data.note && <p className="small">{t.data.note}</p>}
      <div className="stack-xs">
        <span className="eyebrow">Para hacer y para llevar {t.data.todo.length ? `· ${done}/${t.data.todo.length}` : ''}</span>
        {t.data.todo.map((x, i) => (
          <label key={i} className={`row gap-s small todo ${x.done ? 'done' : ''}`}>
            <input type="checkbox" checked={!!x.done} onChange={() => set({ todo: t.data.todo.map((y, j) => (j === i ? { ...y, done: !y.done } : y)) })} />
            <span className="grow">{x.t}</span>
          </label>
        ))}
        <form className="row gap-s" onSubmit={(e) => { e.preventDefault(); if (item.trim()) { set({ todo: [...t.data.todo, { t: item.trim() }] }); setItem('') } }}>
          <input className="input grow small-input" placeholder="Sumar algo: pasajes, un lugar para ir, el cargador…" value={item} onChange={(e) => setItem(e.target.value)} />
          <button className="btn ghost small" disabled={!item.trim()}><Plus size={14} /></button>
        </form>
      </div>
      <div className="row between"><span className="small muted">lo sumó {name(t.author)}</span>{t.author === me && <ConfirmDelete onYes={() => remove(t.id)} />}</div>
    </motion.article>
  )
}
function AddTrip({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { add } = useStore()
  const blank: Trip = { place: '', status: 'idea', todo: [] }
  const [d, setD] = useState<Trip>(blank)
  return (
    <Modal open={open} onClose={onClose} label="Nuevo viaje">
      <h2 className="display">Un viaje</h2>
      <div className="stack-m mt-m">
        <input className="input" placeholder="¿A dónde?" value={d.place} onChange={(e) => setD({ ...d, place: e.target.value })} autoFocus />
        <div className="chips">{TRIP_STATUS.map((s) => <button key={s.id} className={`pill ${d.status === s.id ? 'on' : ''}`} onClick={() => setD({ ...d, status: s.id })}>{s.label}</button>)}</div>
        <div className="ag-dates">
          <label className="field">Desde (aprox.)<input className="input" type="date" value={d.from ?? ''} onChange={(e) => setD({ ...d, from: e.target.value || undefined })} /></label>
          <label className="field">Hasta<input className="input" type="date" min={d.from} value={d.to ?? ''} onChange={(e) => setD({ ...d, to: e.target.value || undefined })} /></label>
        </div>
        <input className="input" placeholder="Presupuesto orientativo con su moneda (opcional), ej. 300 USD" value={d.budget ?? ''} onChange={(e) => setD({ ...d, budget: e.target.value || undefined })} />
        <textarea className="input" rows={2} placeholder="Ideas, qué hacer allá… (opcional)" value={d.note ?? ''} onChange={(e) => setD({ ...d, note: e.target.value || undefined })} />
        <button className="btn primary" disabled={!d.place.trim()} onClick={async () => { await add<Trip>('trip', { ...d, place: d.place.trim() }); setD(blank); onClose() }}>Guardar</button>
      </div>
    </Modal>
  )
}

/* ---------- Metas ---------- */
type GoalStatus = 'idea' | 'curso' | 'logrado'
type Goal = { text: string; whose: Who | 'both'; status: GoalStatus; private?: boolean; note?: string }
const GOAL_STATUS: { id: GoalStatus; label: string }[] = [
  { id: 'idea', label: 'Por empezar' },
  { id: 'curso', label: 'En curso' },
  { id: 'logrado', label: 'Logrado' },
]
function Goals() {
  const { add, update, remove, me } = useStore()
  const { other, P, name } = usePeople()
  const calm = useCalmMotion()
  const goals = useItems<Goal>('goal')
  const [d, setD] = useState<Goal>({ text: '', whose: 'both', status: 'idea' })
  const cols: { t: string; list: Item<Goal>[] }[] = [
    { t: 'De los dos', list: goals.filter((g) => g.data.whose === 'both') },
    { t: 'Mías', list: goals.filter((g) => g.data.whose === me) },
    { t: `De ${P[other].name}`, list: goals.filter((g) => g.data.whose === other) },
  ]
  return (
    <div className="stack-l">
      <div className="card stack-m">
        <input className="input" placeholder="Una meta: aprender algo, terminar algo, cuidarme más…" value={d.text} onChange={(e) => setD({ ...d, text: e.target.value })} />
        <div className="row between wrap gap-s">
          <div className="chips">
            <button className={`chip ${d.whose === 'both' ? 'on' : ''}`} onClick={() => setD({ ...d, whose: 'both', private: undefined })}>De los dos</button>
            <button className={`chip ${d.whose === me ? 'on' : ''}`} onClick={() => setD({ ...d, whose: me })}>Mía</button>
          </div>
          {d.whose === me && <label className="row gap-s small"><input type="checkbox" checked={!!d.private} onChange={(e) => setD({ ...d, private: e.target.checked || undefined })} /> <Lock size={13} /> Solo para mí</label>}
          <button className="btn primary" disabled={!d.text.trim()} onClick={async () => { await add<Goal>('goal', { ...d, text: d.text.trim() }); setD({ text: '', whose: d.whose, status: 'idea' }) }}><Plus size={16} /> Sumar</button>
        </div>
      </div>
      {!goals.length && <Empty art={{ lottie: '1f331' }}>Metas de cada uno que quieran compartir y metas de los dos. Sin rankings ni presión.</Empty>}
      <div className="goal-cols">
        {cols.map((c) => c.list.length > 0 && (
          <section key={c.t} className="stack-s">
            <h3 className="section-t">{c.t}</h3>
            <AnimatePresence>
              {c.list.map((g) => (
                <motion.div layout key={g.id} className={`goal ${g.data.status}`}>
                  <div className="grow">
                    <b>{g.data.text}</b>
                    <div className="small muted">{g.data.private ? 'Solo la ves vos · ' : ''}la sumó {name(g.author)}</div>
                  </div>
                  <div className="chips">
                    {GOAL_STATUS.map((s) => (
                      <button key={s.id} className={`pill ${g.data.status === s.id ? 'on' : ''}`} onClick={() => { if (s.id === 'logrado' && g.data.status !== 'logrado') celebrate(calm); update<Goal>(g.id, { ...g.data, status: s.id }) }}>
                        {s.id === 'logrado' && g.data.status === 'logrado' ? <Check size={13} /> : null}{s.label}
                      </button>
                    ))}
                  </div>
                  {g.author === me && <ConfirmDelete onYes={() => remove(g.id)} />}
                </motion.div>
              ))}
            </AnimatePresence>
          </section>
        ))}
      </div>
    </div>
  )
}

/* ---------- Hogar soñado ---------- */
type HomeIdea = { room: string; text: string; url?: string }
const ROOMS = ['Living', 'Cocina', 'Dormitorio', 'Baño', 'Balcón o jardín', 'Estudio', 'Otro']
function Home() {
  const { add, remove, me } = useStore()
  const { name } = usePeople()
  const ideas = useItems<HomeIdea>('homeidea')
  const [d, setD] = useState<HomeIdea>({ room: 'Living', text: '' })
  return (
    <div className="stack-l">
      <div className="card stack-m">
        <div className="chips">{ROOMS.map((r) => <button key={r} className={`chip ${d.room === r ? 'on' : ''}`} onClick={() => setD({ ...d, room: r })}>{r}</button>)}</div>
        <input className="input" placeholder="Una idea: un sillón enorme, plantas colgando, una biblioteca…" value={d.text} onChange={(e) => setD({ ...d, text: e.target.value })} />
        <input className="input" placeholder="Link de una foto de inspiración (opcional)" value={d.url ?? ''} onChange={(e) => setD({ ...d, url: e.target.value || undefined })} />
        <button className="btn primary" disabled={!d.text.trim()} onClick={async () => { await add<HomeIdea>('homeidea', { ...d, text: d.text.trim() }); setD({ room: d.room, text: '' }) }}>Guardar idea</button>
      </div>
      {!ideas.length && <Empty art={{ img: 'house_with_garden' }}>Cómo nos imaginamos nuestra casa algún día, habitación por habitación.</Empty>}
      {ROOMS.filter((r) => ideas.some((i) => i.data.room === r)).map((r) => (
        <section key={r}>
          <h3 className="section-t">{r}</h3>
          <div className="home-ideas">
            {ideas.filter((i) => i.data.room === r).map((i) => (
              <div key={i.id} className="note-card">
                <p>{i.data.text}</p>
                <div className="row between">
                  <span className="small muted">{name(i.author)}</span>
                  <span className="row gap-xs">
                    {i.data.url && <a className="icon-btn" href={i.data.url} target="_blank" rel="noreferrer" aria-label="Ver inspiración"><ExternalLink size={14} /></a>}
                    {i.author === me && <ConfirmDelete onYes={() => remove(i.id)} />}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

/* ---------- Ahorros (a mano, sin bancos) ---------- */
type Saving = { title: string; target: number; currency: string; moves: { amount: number; who: Who; day: string; note?: string }[] }
function Savings() {
  const { add } = useStore()
  const toast = useToast()
  const list = useItems<Saving>('saving')
  const [d, setD] = useState({ title: '', target: '', currency: 'ARS' })
  return (
    <div className="stack-l">
      <div className="card stack-m">
        <p className="small muted">Una alcancía para un objetivo: pasajes, un regalo, el próximo encuentro. Se anota a mano; no se conecta a ningún banco y no se convierten monedas.</p>
        <div className="row gap-s wrap">
          <input className="input grow" placeholder="¿Para qué?" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} />
          <input className="input" style={{ width: 130 }} type="number" min={0} placeholder="Meta" value={d.target} onChange={(e) => setD({ ...d, target: e.target.value })} />
          <select className="input" style={{ width: 100 }} value={d.currency} onChange={(e) => setD({ ...d, currency: e.target.value })}>
            {['ARS', 'USD', 'EUR', 'UYU', 'CLP', 'BRL', 'MXN'].map((c) => <option key={c}>{c}</option>)}
          </select>
          <button className="btn primary" disabled={!d.title.trim() || !(+d.target > 0)} onClick={async () => {
            await add<Saving>('saving', { title: d.title.trim(), target: +d.target, currency: d.currency, moves: [] })
            toast({ text: 'Alcancía creada', art: { lottie: '1f381' } })
            setD({ title: '', target: '', currency: d.currency })
          }}>Crear</button>
        </div>
      </div>
      {!list.length && <Empty art={{ img: 'honey_pot' }}>Todavía no hay alcancías.</Empty>}
      <div className="trip-grid">{list.map((s) => <SavingCard key={s.id} s={s} />)}</div>
    </div>
  )
}
function SavingCard({ s }: { s: Item<Saving> }) {
  const { update, remove, me } = useStore()
  const { name, P, other } = usePeople()
  const calm = useCalmMotion()
  const [amount, setAmount] = useState('')
  const total = s.data.moves.reduce((n, m) => n + m.amount, 0)
  const pct = Math.min(100, (total / s.data.target) * 100)
  const fmt = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 2 })
  const by = (w: Who) => s.data.moves.filter((m) => m.who === w).reduce((n, m) => n + m.amount, 0)
  return (
    <article className="card stack-m">
      <div className="row between"><h3 className="display wl-title">{s.data.title}</h3>{s.author === me && <ConfirmDelete onYes={() => remove(s.id)} />}</div>
      <div className="save-bar"><motion.i initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8 }} /></div>
      <p className="small"><b>{fmt(total)}</b> de {fmt(s.data.target)} {s.data.currency} · {Math.round(pct)}%</p>
      <p className="small muted">{P[me].name}: {fmt(by(me))} · {P[other].name}: {fmt(by(other))}</p>
      <form className="row gap-s" onSubmit={(e) => {
        e.preventDefault()
        const n = +amount
        if (!n) return
        update<Saving>(s.id, { ...s.data, moves: [...s.data.moves, { amount: n, who: me, day: dayKey() }] })
        if (total < s.data.target && total + n >= s.data.target) celebrate(calm)
        setAmount('')
      }}>
        <input className="input grow" type="number" step="any" placeholder={`Sumar (o restar con -) en ${s.data.currency}`} value={amount} onChange={(e) => setAmount(e.target.value)} />
        <button className="btn ghost small" disabled={!+amount}>Anotar</button>
      </form>
      {s.data.moves.length > 0 && <p className="small muted">Último: {fmt(s.data.moves.at(-1)!.amount)} de {name(s.data.moves.at(-1)!.who)}, {fmtDay(s.data.moves.at(-1)!.day)}</p>}
    </article>
  )
}
