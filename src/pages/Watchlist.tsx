import { AnimatePresence, motion } from 'motion/react'
import { ExternalLink, Plus, Star } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Art } from '../components/Art'
import { Empty, Modal, useToast } from '../components/ui'
import type { Item } from '../lib/backend'
import type { Who } from '../lib/config'
import { useItems, usePeople, useStore } from '../lib/store'
import { ConfirmDelete } from './Memories'

/**
 * Lo que vemos, leemos y jugamos. Una sola lista para todo, con estado compartido
 * y una puntuación y opinión de cada uno (nadie pisa la del otro).
 */
type Cat = 'peli' | 'serie' | 'libro' | 'juego' | 'lucha' | 'otro'
type Status = 'pendiente' | 'viendo' | 'listo'
type Media = { cat: Cat; title: string; url?: string; status: Status; together?: boolean; rating?: Partial<Record<Who, number>>; review?: Partial<Record<Who, string>>; suggestedFor?: Who }

const CATS: { id: Cat; label: string; art: { lottie?: string; img?: string } }[] = [
  { id: 'peli', label: 'Pelis', art: { lottie: '1f37f' } },
  { id: 'serie', label: 'Series', art: { lottie: '1f4fa' } },
  { id: 'libro', label: 'Libros', art: { lottie: '1f4da' } },
  { id: 'juego', label: 'Juegos', art: { lottie: '1f3b2' } },
  { id: 'lucha', label: 'Wrestling', art: { lottie: '1f4aa' } },
  { id: 'otro', label: 'Otros', art: { lottie: '1f3ac' } },
]
const STATUS: { id: Status; label: string }[] = [
  { id: 'pendiente', label: 'Pendiente' },
  { id: 'viendo', label: 'En curso' },
  { id: 'listo', label: 'Terminado' },
]
const catOf = (c: Cat) => CATS.find((x) => x.id === c) ?? CATS[5]

export function Watchlist() {
  const list = useItems<Media>('media')
  const [cat, setCat] = useState<Cat | 'todo'>('todo')
  const [status, setStatus] = useState<Status>('pendiente')
  const [adding, setAdding] = useState(false)
  const shown = useMemo(
    () => list.filter((m) => (cat === 'todo' || m.data.cat === cat) && m.data.status === status).reverse(),
    [list, cat, status],
  )
  const count = (s: Status) => list.filter((m) => (cat === 'todo' || m.data.cat === cat) && m.data.status === s).length
  return (
    <div className="stack-l">
      <div className="row between wrap gap-s">
        <div className="chips">
          <button className={`chip ${cat === 'todo' ? 'on' : ''}`} onClick={() => setCat('todo')}>Todo</button>
          {CATS.map((c) => <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>{c.label}</button>)}
        </div>
        <button className="btn primary" onClick={() => setAdding(true)}><Plus size={16} /> Sumar</button>
      </div>
      <div className="chips">
        {STATUS.map((s) => <button key={s.id} className={`pill ${status === s.id ? 'on' : ''}`} onClick={() => setStatus(s.id)}>{s.label} · {count(s.id)}</button>)}
      </div>
      {!shown.length && (
        <Empty art={cat === 'todo' ? { lottie: '1f37f' } : catOf(cat).art}>
          {status === 'pendiente' ? 'Lo que tenemos ganas de ver, leer o jugar. Una peli para la próxima cita, un libro que te recomiendo, el próximo evento de lucha.' : status === 'viendo' ? 'Nada en curso ahora.' : 'Cuando terminen algo, cada uno le pone sus estrellitas.'}
        </Empty>
      )}
      <div className="wl-grid">
        <AnimatePresence>{shown.map((m) => <MediaCard key={m.id} m={m} />)}</AnimatePresence>
      </div>
      <AddMedia open={adding} onClose={() => setAdding(false)} defaultCat={cat === 'todo' ? 'peli' : cat} />
    </div>
  )
}

function Stars({ value, onChange, label }: { value?: number; onChange?: (n: number) => void; label: string }) {
  return (
    <span className="wl-stars" role={onChange ? 'radiogroup' : undefined} aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} disabled={!onChange} onClick={() => onChange?.(n === value ? 0 : n)} aria-label={`${n} de 5`} className={n <= (value ?? 0) ? 'on' : ''}>
          <Star size={16} fill="currentColor" strokeWidth={0} />
        </button>
      ))}
    </span>
  )
}

function MediaCard({ m }: { m: Item<Media> }) {
  const { update, remove, me } = useStore()
  const { other, name } = usePeople()
  const [open, setOpen] = useState(false)
  const [review, setReview] = useState(m.data.review?.[me] ?? '')
  const c = catOf(m.data.cat)
  const set = (patch: Partial<Media>) => update<Media>(m.id, { ...m.data, ...patch })
  const next: Record<Status, Status> = { pendiente: 'viendo', viendo: 'listo', listo: 'pendiente' }
  return (
    <motion.article layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} className="card wl-card">
      <div className="row gap-s">
        <Art {...c.art} size={40} play="still" />
        <div className="grow">
          <p className="eyebrow">{c.label.replace(/s$/, '')}{m.data.together ? ' · para ver juntos' : ''}{m.data.suggestedFor ? ` · ${name(m.author)} se la recomienda a ${name(m.data.suggestedFor)}` : ''}</p>
          <h3 className="display wl-title">{m.data.title}</h3>
        </div>
        {m.data.url && <a className="icon-btn" href={m.data.url} target="_blank" rel="noreferrer" aria-label="Abrir link"><ExternalLink size={15} /></a>}
      </div>
      {m.data.status === 'listo' ? (
        <div className="wl-rates">
          {([me, other] as Who[]).map((w) => (
            <div key={w} className="wl-rate">
              <span className="small muted">{w === me ? 'Yo' : name(w)}</span>
              <Stars value={m.data.rating?.[w]} onChange={w === me ? (n) => set({ rating: { ...m.data.rating, [me]: n || undefined } }) : undefined} label={`Puntaje de ${name(w)}`} />
              {m.data.review?.[w] && w !== me && <p className="small wl-review">“{m.data.review[w]}”</p>}
            </div>
          ))}
          {open ? (
            <div className="row gap-s">
              <input className="input grow" placeholder="¿Qué te pareció?" value={review} onChange={(e) => setReview(e.target.value)} />
              <button className="btn primary small" onClick={() => { set({ review: { ...m.data.review, [me]: review.trim() || undefined } }); setOpen(false) }}>Listo</button>
            </div>
          ) : (
            <button className="btn ghost small" onClick={() => setOpen(true)}>{m.data.review?.[me] ? `Mi opinión: “${m.data.review[me]}”` : 'Dejar mi opinión'}</button>
          )}
        </div>
      ) : null}
      <div className="row between">
        <button className="btn ghost small" onClick={() => set({ status: next[m.data.status] })}>
          {m.data.status === 'pendiente' ? 'Empezamos' : m.data.status === 'viendo' ? 'Terminado' : 'Volver a pendientes'}
        </button>
        {m.author === me && <ConfirmDelete onYes={() => remove(m.id)} />}
      </div>
    </motion.article>
  )
}

function AddMedia({ open, onClose, defaultCat }: { open: boolean; onClose: () => void; defaultCat: Cat }) {
  const { add } = useStore()
  const { other, P } = usePeople()
  const toast = useToast()
  const blank = (): Media => ({ cat: defaultCat, title: '', status: 'pendiente', together: true })
  const [d, setD] = useState<Media>(blank)
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setD(blank())
  }
  return (
    <Modal open={open} onClose={onClose} label="Sumar a la lista">
      <h2 className="display">Sumar a la lista</h2>
      <div className="stack-m mt-m">
        <div className="chips">
          {CATS.map((c) => <button key={c.id} className={`chip ${d.cat === c.id ? 'on' : ''}`} onClick={() => setD({ ...d, cat: c.id })}>{c.label}</button>)}
        </div>
        <input className="input" placeholder="Título" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} autoFocus />
        <input className="input" placeholder="Link (opcional): tráiler, ficha, dónde verla…" value={d.url ?? ''} onChange={(e) => setD({ ...d, url: e.target.value || undefined })} />
        <div className="chips">
          {STATUS.map((s) => <button key={s.id} className={`pill ${d.status === s.id ? 'on' : ''}`} onClick={() => setD({ ...d, status: s.id })}>{s.label}</button>)}
        </div>
        <label className="row gap-s small"><input type="checkbox" checked={!!d.together} onChange={(e) => setD({ ...d, together: e.target.checked })} /> Para ver (o hacer) juntos</label>
        <label className="row gap-s small"><input type="checkbox" checked={!!d.suggestedFor} onChange={(e) => setD({ ...d, suggestedFor: e.target.checked ? other : undefined })} /> Es una recomendación para {P[other].name}</label>
        <button className="btn primary" disabled={!d.title.trim()} onClick={async () => {
          await add<Media>('media', { ...d, title: d.title.trim() })
          toast({ text: <>Sumado: <b>{d.title.trim()}</b></>, art: catOf(d.cat).art })
          onClose()
        }}>Guardar</button>
      </div>
    </Modal>
  )
}
