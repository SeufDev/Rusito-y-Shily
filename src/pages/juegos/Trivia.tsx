import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Empty, Modal, useToast } from '../../components/ui'
import { useItems, usePeople, useStore } from '../../lib/store'
import { BUILTIN_TOPICS, shuffled, type TQ, type Topic } from '../../lib/trivia'

/**
 * Trivia con temas: vienen algunos de fábrica y se cargan más desde acá.
 * Cada pregunta se contesta una sola vez por persona; bien = 1 punto.
 * Las preguntas que cargaste vos se pueden jugar, pero no te suman (ya sabés la respuesta).
 */
type Ans = { topic: string; qid: string; choice: number; right: boolean; counts: boolean }
type Stored = { name: string; emoji: string; questions: TQ[] }

export function useTopics(): Topic[] {
  const custom = useItems<Stored>('trivtopic')
  return useMemo(() => [...custom.map((c) => ({ id: c.id, name: c.data.name, emoji: c.data.emoji, questions: c.data.questions, author: c.author ?? undefined })), ...BUILTIN_TOPICS], [custom])
}

export function Trivia() {
  const { me } = useStore()
  const { other, P } = usePeople()
  const topics = useTopics()
  const answers = useItems<Ans>('trivans')
  const [open, setOpen] = useState<string | null>(null)
  const [edit, setEdit] = useState<Topic | 'new' | null>(null)
  const stat = (t: Topic, who: string) => {
    const a = answers.filter((x) => x.author === who && x.data.topic === t.id)
    return { done: a.length, right: a.filter((x) => x.data.right).length }
  }
  const topic = topics.find((t) => t.id === open)
  if (topic) return <Play topic={topic} onBack={() => setOpen(null)} onEdit={() => setEdit(topic)} edit={edit} setEdit={setEdit} />
  return (
    <div className="stack-l">
      <div className="row between wrap gap-m">
        <p className="muted grow">Elegí un tema. Cada pregunta bien suma 1 punto. Las que cargaste vos no te suman.</p>
        <button className="btn primary" onClick={() => setEdit('new')}><Plus size={16} /> Cargar un tema</button>
      </div>
      <div className="trivia-grid">
        {topics.map((t) => {
          const m = stat(t, me), o = stat(t, other)
          return (
            <button key={t.id} className="card trivia-topic" onClick={() => setOpen(t.id)}>
              <span className="trivia-emoji">{t.emoji}</span>
              <b>{t.name}</b>
              <span className="small muted">{t.questions.length} preguntas{t.author ? ` · de ${P[t.author as 'a' | 'b']?.name ?? ''}` : ''}</span>
              <span className="small">{m.done ? `Vos: ${m.right}/${m.done}` : 'Sin jugar'}{o.done ? ` · ${P[other].name}: ${o.right}/${o.done}` : ''}</span>
            </button>
          )
        })}
      </div>
      <TopicEditor topic={edit} onClose={() => setEdit(null)} />
    </div>
  )
}

function Play({ topic, onBack, onEdit, edit, setEdit }: { topic: Topic; onBack: () => void; onEdit: () => void; edit: Topic | 'new' | null; setEdit: (t: Topic | 'new' | null) => void }) {
  const { add, me } = useStore()
  const { other, P } = usePeople()
  const answers = useItems<Ans>('trivans').filter((a) => a.data.topic === topic.id)
  const mine = new Map(answers.filter((a) => a.author === me).map((a) => [a.data.qid, a.data]))
  const theirs = new Map(answers.filter((a) => a.author === other).map((a) => [a.data.qid, a.data]))
  const own = topic.author === me
  const pending = topic.questions.filter((q) => !mine.has(q.id))
  const [shown, setShown] = useState<string | null>(null)
  const q = topic.questions.find((x) => x.id === shown) ?? pending[0]
  const answered = q ? mine.get(q.id) : undefined
  const order = q ? shuffled(q.options.map((_, i) => i), q.id + me) : []
  const right = [...mine.values()].filter((a) => a.right).length
  return (
    <div className="stack-l">
      <div className="row gap-s wrap">
        <button className="btn ghost small" onClick={onBack}><ArrowLeft size={15} /> Temas</button>
        <h2 className="display grow">{topic.emoji} {topic.name}</h2>
        {own && <button className="btn ghost small" onClick={onEdit}><Pencil size={14} /> Editar</button>}
      </div>
      {own && <p className="small muted">Este tema lo cargaste vos: lo podés jugar, pero no suma.</p>}
      <p className="small muted">Llevás {right} bien de {mine.size} · quedan {pending.length}</p>
      <AnimatePresence mode="wait">
        {q ? (
          <motion.div key={q.id} className="card stack-m" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <p className="display trivia-q">{q.q}</p>
            <div className="trivia-opts">
              {order.map((i) => {
                const st = answered ? (i === q.answer ? 'right' : i === answered.choice ? 'wrong' : 'dim') : ''
                return (
                  <button key={i} className={`trivia-opt ${st}`} disabled={!!answered} onClick={async () => {
                    await add<Ans>('trivans', { topic: topic.id, qid: q.id, choice: i, right: i === q.answer, counts: !own })
                    setShown(q.id)
                  }}>{q.options[i]}</button>
                )
              })}
            </div>
            {answered && (
              <>
                <p>{answered.right ? '¡Bien!' : `Era: ${q.options[q.answer]}.`} {q.note}</p>
                {theirs.has(q.id) && <p className="small muted">{P[other].name} {theirs.get(q.id)!.right ? 'también la sabía' : 'no la sabía'}.</p>}
                <button className="btn primary" onClick={() => setShown(null)}>{pending.length ? 'Siguiente' : 'Terminar'}</button>
              </>
            )}
          </motion.div>
        ) : (
          <Empty art={{ lottie: '1f973' }}>Contestaste todo este tema: {right} de {mine.size} bien.{theirs.size ? ` ${P[other].name} va ${[...theirs.values()].filter((a) => a.right).length} de ${theirs.size}.` : ''}</Empty>
        )}
      </AnimatePresence>
      <TopicEditor topic={edit} onClose={() => setEdit(null)} />
    </div>
  )
}

/* ---------- Cargar o editar un tema ---------- */
type Draft = { id?: string; q: string; right: string; wrong: string[]; note: string }
const toDraft = (q: TQ): Draft => ({ id: q.id, q: q.q, right: q.options[q.answer], wrong: q.options.filter((_, i) => i !== q.answer), note: q.note ?? '' })
function TopicEditor({ topic, onClose }: { topic: Topic | 'new' | null; onClose: () => void }) {
  const { add, update, remove } = useStore()
  const toast = useToast()
  const stored = useItems<Stored>('trivtopic')
  const existing = topic && topic !== 'new' ? stored.find((s) => s.id === topic.id) : undefined
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('❓')
  const [qs, setQs] = useState<Draft[]>([])
  const [bulk, setBulk] = useState('')
  const [key, setKey] = useState<string | null>(null)
  const k = topic === 'new' ? 'new' : topic?.id ?? null
  if (k !== key) {
    setKey(k)
    setName(existing?.data.name ?? '')
    setEmoji(existing?.data.emoji ?? '❓')
    setQs(existing ? existing.data.questions.map(toDraft) : [{ q: '', right: '', wrong: ['', ''], note: '' }])
    setBulk('')
  }
  const set = (i: number, p: Partial<Draft>) => setQs(qs.map((x, j) => (j === i ? { ...x, ...p } : x)))
  const parseBulk = () => {
    const extra = bulk.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((p) => p.length >= 3 && p[0] && p[1])
      .map((p) => ({ q: p[0], right: p[1], wrong: p.slice(2).filter(Boolean).slice(0, 3), note: '' }))
    setQs([...qs.filter((x) => x.q.trim()), ...extra])
    setBulk('')
  }
  const valid = qs.filter((x) => x.q.trim() && x.right.trim() && x.wrong.some((w) => w.trim()))
  const save = async () => {
    const questions: TQ[] = valid.map((x) => ({ id: x.id ?? crypto.randomUUID().slice(0, 8), q: x.q.trim(), options: [x.right.trim(), ...x.wrong.map((w) => w.trim()).filter(Boolean)], answer: 0, note: x.note.trim() || undefined }))
    const data: Stored = { name: name.trim(), emoji: emoji.trim() || '❓', questions }
    if (existing) await update<Stored>(existing.id, data)
    else await add<Stored>('trivtopic', data)
    toast({ text: `Tema guardado con ${questions.length} preguntas`, art: { lottie: '1f4da' } })
    onClose()
  }
  return (
    <Modal open={!!topic} onClose={onClose} label="Tema de trivia" wide>
      <h2 className="display">{existing ? 'Editar tema' : 'Un tema nuevo'}</h2>
      <div className="stack-m mt-m">
        <div className="row gap-s">
          <input className="input" style={{ width: 70, textAlign: 'center' }} value={emoji} onChange={(e) => setEmoji(e.target.value)} aria-label="Emoji" />
          <input className="input grow" placeholder="Nombre del tema: Harry Potter, Nuestra historia, Fútbol…" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        {qs.map((x, i) => (
          <div key={i} className="card stack-s trivia-edit">
            <div className="row gap-s"><b className="grow">Pregunta {i + 1}</b><button className="icon-btn" onClick={() => setQs(qs.filter((_, j) => j !== i))} aria-label="Sacar pregunta"><Trash2 size={14} /></button></div>
            <input className="input" placeholder="La pregunta" value={x.q} onChange={(e) => set(i, { q: e.target.value })} />
            <input className="input right" placeholder="Respuesta correcta" value={x.right} onChange={(e) => set(i, { right: e.target.value })} />
            {x.wrong.map((w, j) => <input key={j} className="input" placeholder={`Respuesta incorrecta ${j + 1}`} value={w} onChange={(e) => set(i, { wrong: x.wrong.map((y, z) => (z === j ? e.target.value : y)) })} />)}
            <div className="row gap-s wrap">
              {x.wrong.length < 3 && <button className="btn ghost small" onClick={() => set(i, { wrong: [...x.wrong, ''] })}>+ otra incorrecta</button>}
              <input className="input grow" placeholder="Dato curioso para después (opcional)" value={x.note} onChange={(e) => set(i, { note: e.target.value })} />
            </div>
          </div>
        ))}
        <button className="btn ghost" onClick={() => setQs([...qs, { q: '', right: '', wrong: ['', ''], note: '' }])}><Plus size={15} /> Otra pregunta</button>
        <details className="card">
          <summary className="strong">Cargar muchas de una vez</summary>
          <p className="small muted mt-s">Una pregunta por línea: <code>Pregunta | Correcta | Incorrecta | Incorrecta</code></p>
          <textarea className="input mt-s" rows={5} placeholder={'¿Dónde nos conocimos? | En la facu | En un boliche | Por una app'} value={bulk} onChange={(e) => setBulk(e.target.value)} />
          <button className="btn ghost small mt-s" disabled={!bulk.trim()} onClick={parseBulk}>Agregar estas</button>
        </details>
        <div className="row gap-s wrap">
          <button className="btn primary" disabled={!name.trim() || !valid.length} onClick={save}>Guardar ({valid.length} preguntas)</button>
          {existing && <button className="btn ghost" onClick={() => { remove(existing.id); onClose() }}><Trash2 size={14} /> Borrar tema</button>}
        </div>
      </div>
    </Modal>
  )
}
