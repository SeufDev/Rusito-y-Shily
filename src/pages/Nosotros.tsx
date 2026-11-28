import { AnimatePresence, motion } from 'motion/react'
import { Check, PenLine, Plus } from 'lucide-react'
import { useState } from 'react'
import { Art } from '../components/Art'
import { Empty, PageHead, Segmented, useToast } from '../components/ui'
import type { Item } from '../lib/backend'
import type { Who } from '../lib/config'
import { hash } from '../lib/dates'
import { useItems, usePeople, useStore } from '../lib/store'
import { ConfirmDelete } from './Memories'

/**
 * Nosotros: la ficha de cada uno (cada quien edita la suya), las cosas que amo del otro
 * y nuestro diccionario (apodos, frases y palabras inventadas).
 */
type Tab = 'fichas' | 'amo' | 'diccionario'
export default function Nosotros() {
  const [tab, setTab] = useState<Tab>('fichas')
  return (
    <div className="stack-l">
      <PageHead art={{ lottie: '1f970' }} title="Nosotros" sub="Quiénes somos, lo que nos gusta, lo que nos ayuda y las palabras que solo entendemos nosotros." />
      <Segmented value={tab} onChange={setTab} options={[{ id: 'fichas', label: 'Nuestras fichas' }, { id: 'amo', label: 'Cosas que amo de vos' }, { id: 'diccionario', label: 'Nuestro diccionario' }]} />
      {tab === 'fichas' && <Fichas />}
      {tab === 'amo' && <Love />}
      {tab === 'diccionario' && <Dictionary />}
    </div>
  )
}

/* ---------- Fichas ---------- */
type Ficha = { who: Who; fields: Record<string, string> }
const GROUPS: { t: string; art: { lottie?: string; img?: string }; fields: { id: string; label: string; ph: string }[] }[] = [
  { t: 'Lo básico', art: { lottie: '1f60a' }, fields: [
    { id: 'apodos', label: 'Apodos', ph: 'Cómo me dicen (y cómo me gusta que me digan)' },
    { id: 'cumple', label: 'Cumpleaños', ph: 'Día y mes' },
    { id: 'ciudad', label: 'Dónde vivo', ph: 'Ciudad o barrio, sin dirección' },
    { id: 'sobre', label: 'En pocas palabras', ph: 'Cómo me presentaría' },
  ] },
  { t: 'Mis gustos', art: { lottie: '1f3b6' }, fields: [
    { id: 'comida', label: 'Comidas', ph: 'Lo que pediría siempre' },
    { id: 'musica', label: 'Música y artistas', ph: '' },
    { id: 'pelis', label: 'Pelis y series', ph: '' },
    { id: 'juegos', label: 'Juegos', ph: '' },
    { id: 'libros', label: 'Libros', ph: '' },
    { id: 'otros', label: 'Otras cosas que me encantan', ph: 'Animales, plantas, ropa, colores…' },
  ] },
  { t: 'Mi historia', art: { lottie: '1f423' }, fields: [
    { id: 'infancia', label: 'De chiquito/a', ph: 'Un recuerdo, un juguete, una costumbre' },
    { id: 'anecdotas', label: 'Anécdotas', ph: '' },
    { id: 'curiosidades', label: 'Curiosidades sobre mí', ph: 'Cosas que poca gente sabe' },
  ] },
  { t: 'Cómo cuidarme', art: { lottie: '1f90d' }, fields: [
    { id: 'carino', label: 'Cómo me gusta recibir cariño', ph: 'Palabras, tiempo, regalitos, mimos, ayuda…' },
    { id: 'maldia', label: 'Lo que me ayuda en un mal día', ph: '' },
    { id: 'temas', label: 'Temas de los que me encanta hablar', ph: '' },
    { id: 'limites', label: 'Cosas que prefiero evitar', ph: 'Límites, cosas que me incomodan' },
  ] },
  { t: 'Sueños', art: { lottie: '1f31f' }, fields: [
    { id: 'suenos', label: 'Mis sueños', ph: '' },
    { id: 'regalos', label: 'Regalos que me harían feliz', ph: '' },
    { id: 'rutina', label: 'Mis rutinas y costumbres', ph: '' },
  ] },
]

function Fichas() {
  const { me, other } = usePeople()
  const [who, setWho] = useState<Who>(me)
  const { P } = usePeople()
  return (
    <div className="stack-l">
      <div className="who-switch">
        {([me, other] as Who[]).map((w) => (
          <button key={w} className={`who-tab ${who === w ? 'on' : ''}`} onClick={() => setWho(w)}>
            <Art lottie={P[w].animal} size={34} play="still" />
            <span>{w === me ? 'Mi ficha' : `La de ${P[w].name}`}</span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={who} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
          <FichaView who={who} />
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function FichaView({ who }: { who: Who }) {
  const { add, update, me } = useStore()
  const { P } = usePeople()
  const toast = useToast()
  const fichas = useItems<Ficha>('ficha')
  const item = fichas.filter((f) => f.data.who === who && f.author === who).at(-1)
  const fields = item?.data.fields ?? {}
  const mine = who === me
  const [edit, setEdit] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const save = async (id: string) => {
    const next = { ...fields, [id]: draft.trim() }
    if (!draft.trim()) delete next[id]
    if (item) await update<Ficha>(item.id, { who, fields: next })
    else await add<Ficha>('ficha', { who, fields: next })
    setEdit(null)
    toast({ text: 'Guardado en tu ficha', art: { lottie: P[who].animal } })
  }
  const filled = Object.keys(fields).length
  const total = GROUPS.reduce((n, g) => n + g.fields.length, 0)
  return (
    <div className="stack-l">
      <p className="small muted">
        {mine ? `Completala de a poco, sin apuro: ${filled} de ${total}. Todo es opcional y solo vos la podés cambiar.` : filled ? `${P[who].name} completó ${filled} de ${total}.` : `${P[who].name} todavía no completó su ficha.`}
      </p>
      <div className="ficha-grid">
        {GROUPS.map((g) => {
          const list = g.fields.filter((f) => mine || fields[f.id])
          if (!list.length) return null
          return (
            <section key={g.t} className="card stack-m">
              <div className="row gap-s"><Art {...g.art} size={30} play="still" /><h3 className="section-t" style={{ margin: 0 }}>{g.t}</h3></div>
              {list.map((f) => (
                <div key={f.id} className="ficha-row">
                  <span className="eyebrow">{f.label}</span>
                  {edit === f.id ? (
                    <div className="stack-s">
                      <textarea className="input" rows={2} autoFocus placeholder={f.ph} value={draft} onChange={(e) => setDraft(e.target.value)} />
                      <div className="row gap-s">
                        <button className="btn primary small" onClick={() => save(f.id)}><Check size={14} /> Guardar</button>
                        <button className="btn ghost small" onClick={() => setEdit(null)}>Cancelar</button>
                      </div>
                    </div>
                  ) : fields[f.id] ? (
                    <div className="row gap-s ficha-val">
                      <p className="grow">{fields[f.id]}</p>
                      {mine && <button className="icon-btn" onClick={() => { setDraft(fields[f.id]); setEdit(f.id) }} aria-label={`Cambiar ${f.label}`}><PenLine size={14} /></button>}
                    </div>
                  ) : (
                    mine && <button className="btn ghost small" onClick={() => { setDraft(''); setEdit(f.id) }}><Plus size={14} /> Completar</button>
                  )}
                </div>
              ))}
            </section>
          )
        })}
      </div>
      {!mine && !filled && <Empty art={{ lottie: P[who].animal }}>Cuando {P[who].name} complete su ficha, la vas a ver acá.</Empty>}
    </div>
  )
}

/* ---------- Cosas que amo de vos ---------- */
type Love = { text: string; for: Who }
function Love() {
  const { add, remove, me } = useStore()
  const { other, P } = usePeople()
  const toast = useToast()
  const list = useItems<Love>('love')
  const [text, setText] = useState('')
  const forMe = list.filter((l) => l.data.for === me).reverse()
  const fromMe = list.filter((l) => l.author === me).reverse()
  return (
    <div className="stack-l">
      <form className="row gap-s" onSubmit={(e) => {
        e.preventDefault()
        if (!text.trim()) return
        add<Love>('love', { text: text.trim(), for: other })
        setText('')
        toast({ text: <>Le dejaste algo lindo a <b>{P[other].name}</b></>, art: { lottie: '1f496' } })
      }}>
        <input className="input grow" placeholder={`Algo que amás de ${P[other].name}…`} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn primary" disabled={!text.trim()}><Plus size={16} /></button>
      </form>
      <section>
        <h3 className="section-t">Lo que {P[other].name} ama de vos</h3>
        {forMe.length ? (
          <div className="love-wall">
            {forMe.map((l) => <motion.p key={l.id} className="love-note" style={{ rotate: `${(hash(l.id) - 0.5) * 4}deg` }} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>{l.data.text}</motion.p>)}
          </div>
        ) : <Empty art={{ lottie: '1f48c' }}>Cuando {P[other].name} escriba algo que ama de vos, aparece acá.</Empty>}
      </section>
      {fromMe.length > 0 && (
        <section>
          <h3 className="section-t">Lo que yo amo de {P[other].name}</h3>
          <div className="stack-s">
            {fromMe.map((l) => <div key={l.id} className="bucket-item"><span className="grow">{l.data.text}</span><ConfirmDelete onYes={() => remove(l.id)} /></div>)}
          </div>
        </section>
      )}
    </div>
  )
}

/* ---------- Diccionario ---------- */
type WordKind = 'apodo' | 'frase' | 'palabra'
type Word = { word: string; meaning: string; kind: WordKind; origin?: string }
const KINDS: { id: WordKind; label: string }[] = [
  { id: 'apodo', label: 'Apodo' },
  { id: 'frase', label: 'Frase nuestra' },
  { id: 'palabra', label: 'Palabra inventada' },
]
function Dictionary() {
  const { add, remove, me } = useStore()
  const { name } = usePeople()
  const words = useItems<Word>('word')
  const [d, setD] = useState<Word>({ word: '', meaning: '', kind: 'frase' })
  const [q, setQ] = useState('')
  const shown = [...words].filter((w) => !q || (w.data.word + ' ' + w.data.meaning).toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.data.word.localeCompare(b.data.word, 'es'))
  return (
    <div className="stack-l">
      <div className="card stack-m">
        <div className="chips">{KINDS.map((k) => <button key={k.id} className={`chip ${d.kind === k.id ? 'on' : ''}`} onClick={() => setD({ ...d, kind: k.id })}>{k.label}</button>)}</div>
        <div className="row gap-s wrap">
          <input className="input grow" placeholder={d.kind === 'apodo' ? 'El apodo' : d.kind === 'frase' ? 'La frase' : 'La palabra'} value={d.word} onChange={(e) => setD({ ...d, word: e.target.value })} />
          <input className="input grow" placeholder="Qué significa" value={d.meaning} onChange={(e) => setD({ ...d, meaning: e.target.value })} />
        </div>
        <input className="input" placeholder="De dónde salió (opcional)" value={d.origin ?? ''} onChange={(e) => setD({ ...d, origin: e.target.value || undefined })} />
        <button className="btn primary" disabled={!d.word.trim()} onClick={async () => { await add<Word>('word', { ...d, word: d.word.trim(), meaning: d.meaning.trim() }); setD({ word: '', meaning: '', kind: d.kind }) }}>Sumar al diccionario</button>
      </div>
      {words.length > 4 && <input className="input" placeholder="Buscar…" value={q} onChange={(e) => setQ(e.target.value)} />}
      {!words.length && <Empty art={{ lottie: '1f4da' }}>Los apodos, las frases que solo entendemos nosotros y las palabras que inventamos.</Empty>}
      <dl className="dict">
        {shown.map((w: Item<Word>) => (
          <div key={w.id} className="dict-row">
            <dt><b className="display">{w.data.word}</b> <span className="tag">{KINDS.find((k) => k.id === w.data.kind)?.label}</span></dt>
            <dd>
              {w.data.meaning && <p>{w.data.meaning}</p>}
              {w.data.origin && <p className="small muted">Salió de: {w.data.origin}</p>}
              <div className="row between"><span className="small muted">anotado por {name(w.author)}</span>{w.author === me && <ConfirmDelete onYes={() => remove(w.id)} />}</div>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
