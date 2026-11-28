import { motion } from 'motion/react'
import { Lock, Share2, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { Empty, useToast } from '../components/ui'
import { MOODS } from '../lib/content'
import { Art } from '../components/Art'
import { dayKey, fmtDay } from '../lib/dates'
import { useItems, usePeople, useStore } from '../lib/store'
import { ConfirmDelete } from './Memories'

/**
 * Diario personal: cada página es privada (solo la ve quien la escribió) hasta que
 * la persona decide compartirla. Las compartidas se pueden volver a hacer privadas.
 */
type Page = { day: string; text: string; mood?: string; prompt?: string; private?: boolean; sharedAt?: string }
export function Diario() {
  const { add, update, remove, me } = useStore()
  const { other, P } = usePeople()
  const toast = useToast()
  const pages = useItems<Page>('diary')
  const mine = pages.filter((p) => p.author === me).reverse()
  const shared = pages.filter((p) => p.author === other).reverse()
  const [text, setText] = useState('')
  const [mood, setMood] = useState<string | undefined>()
  const m = (id?: string) => MOODS.find((x) => x.id === id)
  return (
    <div className="stack-l">
      <div className="card stack-m">
        <p className="small muted row gap-s"><Lock size={14} /> Lo que escribas acá es solo tuyo. Si querés, después compartís una página con {P[other].name}.</p>
        <textarea className="input paper-input" rows={5} placeholder={`${fmtDay(dayKey(), { weekday: 'long', day: 'numeric', month: 'long' })}. Hoy…`} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="row between wrap gap-s">
          <div className="chips">
            {MOODS.slice(0, 8).map((x) => (
              <button key={x.id} className={`chip mood-chip ${mood === x.id ? 'on' : ''}`} onClick={() => setMood(mood === x.id ? undefined : x.id)} title={x.label}>
                <Art lottie={x.lottie} size={22} play="still" /> {x.label}
              </button>
            ))}
          </div>
          <button className="btn primary" disabled={!text.trim()} onClick={async () => {
            await add<Page>('diary', { day: dayKey(), text: text.trim(), mood, private: true })
            setText(''); setMood(undefined)
            toast({ text: 'Guardado en tu diario', art: { lottie: '1f4da' } })
          }}>Guardar página</button>
        </div>
      </div>
      {shared.length > 0 && (
        <section>
          <h3 className="section-t">Páginas que {P[other].name} te compartió</h3>
          <div className="stack-m">{shared.map((p) => (
            <article key={p.id} className="paper diary-page">
              <p className="eyebrow">{fmtDay(p.data.day, { weekday: 'long', day: 'numeric', month: 'long' })}{p.data.mood ? ` · ${m(p.data.mood)?.label}` : ''}</p>
              {p.data.prompt && <p className="small muted"><i>{p.data.prompt}</i></p>}
            <p className="paper-body">{p.data.text}</p>
            </article>
          ))}</div>
        </section>
      )}
      <section>
        <h3 className="section-t">Mi diario</h3>
        {!mine.length && <Empty art={{ lottie: '1f4da' }}>Un lugar para escribir lo que sentís, sin que nadie lo lea.</Empty>}
        <div className="stack-m">{mine.map((p) => (
          <motion.article layout key={p.id} className="paper diary-page">
            <div className="row between wrap gap-s">
              <p className="eyebrow">{fmtDay(p.data.day, { weekday: 'long', day: 'numeric', month: 'long' })}{p.data.mood ? ` · ${m(p.data.mood)?.label}` : ''} · {p.data.private ? 'solo vos' : `compartida con ${P[other].name}`}</p>
              <span className="row gap-xs">
                {p.data.private
                  ? <button className="btn ghost small" onClick={() => { update<Page>(p.id, { ...p.data, private: false, sharedAt: new Date().toISOString() }); toast({ text: <>Compartiste esta página con <b>{P[other].name}</b></> }) }}><Share2 size={13} /> Compartir</button>
                  : <button className="btn ghost small" onClick={() => update<Page>(p.id, { ...p.data, private: true, sharedAt: undefined })}><Undo2 size={13} /> Volver a privada</button>}
                <ConfirmDelete onYes={() => remove(p.id)} />
              </span>
            </div>
            {p.data.prompt && <p className="small muted"><i>{p.data.prompt}</i></p>}
            <p className="paper-body">{p.data.text}</p>
          </motion.article>
        ))}</div>
      </section>
    </div>
  )
}
