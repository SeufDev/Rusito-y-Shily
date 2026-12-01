import { motion } from 'motion/react'
import { Lock } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Empty, PageHead, useToast } from '../components/ui'
import { MOODS } from '../lib/content'
import { Art } from '../components/Art'
import { dayKey, fmtDay } from '../lib/dates'
import { useItems, useStore } from '../lib/store'
import { ConfirmDelete } from './Memories'

/** Diario: cada página es solo de quien la escribe. Nadie más la lee. */
type Page = { day: string; text: string; mood?: string; prompt?: string; private?: boolean }
export function Diario() {
  const { add, remove, me } = useStore()
  const toast = useToast()
  const pages = useItems<Page>('diary')
  const mine = useMemo(() => pages.filter((p) => p.author === me).reverse(), [pages, me])
  const [text, setText] = useState('')
  const [mood, setMood] = useState<string | undefined>()
  const [q, setQ] = useState('')
  const m = (id?: string) => MOODS.find((x) => x.id === id)
  const shown = q.trim() ? mine.filter((p) => (p.data.text + ' ' + (p.data.prompt ?? '')).toLowerCase().includes(q.trim().toLowerCase())) : mine
  return (
    <div className="stack-l narrow">
      <PageHead art={{ lottie: '1f4da' }} title="Mi diario" sub="Para escribir lo que sientas, como te salga. Es solo tuyo." />
      <div className="card stack-m">
        <p className="small muted row gap-s"><Lock size={14} /> Lo que escribas acá lo lee solo vos.</p>
        <textarea className="input paper-input" rows={6} placeholder={`${fmtDay(dayKey(), { weekday: 'long', day: 'numeric', month: 'long' })}. Hoy…`} value={text} onChange={(e) => setText(e.target.value)} />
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
      <section className="stack-m">
        <div className="row between wrap gap-s">
          <h3 className="section-t">Mis páginas{mine.length ? ` · ${mine.length}` : ''}</h3>
          {mine.length > 4 && <input className="input diary-search" placeholder="Buscar en mi diario" value={q} onChange={(e) => setQ(e.target.value)} />}
        </div>
        {!mine.length && <Empty art={{ lottie: '1f4da' }}>Todavía no hay páginas. La primera puede ser una sola línea.</Empty>}
        <div className="stack-m">{shown.map((p) => (
          <motion.article layout key={p.id} className="paper diary-page">
            <div className="row between wrap gap-s">
              <p className="eyebrow">{fmtDay(p.data.day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}{p.data.mood ? ` · ${m(p.data.mood)?.label}` : ''}</p>
              <ConfirmDelete onYes={() => remove(p.id)} />
            </div>
            {p.data.prompt && <p className="small muted"><i>{p.data.prompt}</i></p>}
            <p className="paper-body">{p.data.text}</p>
          </motion.article>
        ))}</div>
      </section>
    </div>
  )
}
