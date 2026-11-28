import { AnimatePresence, motion } from 'motion/react'
import { Delete } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { celebrate, useToast } from '../../components/ui'
import type { Item } from '../../lib/backend'
import { dayKey } from '../../lib/dates'
import { useCalmMotion } from '../../lib/motion'
import { PALABRAS } from '../../lib/palabras'
import { useItems, usePeople, useStore } from '../../lib/store'
import { hashStr } from '../../lib/trivia'

/**
 * Palabra del día: la misma para los dos, 6 intentos.
 * La primera partida del día es "la única" y es la que suma al ranking.
 * Después se puede seguir jugando de práctica: queda anotado, pero no suma.
 */
export type Wordle = { day: string; word: string; guesses: string[]; solved?: boolean; done?: boolean; official: boolean }
export const wordOfDay = (k = dayKey()) => PALABRAS[Math.floor(hashStr('palabra' + k) * PALABRAS.length)]
const clean = (s: string) => s.toLowerCase().normalize('NFD').replace(/ñ/g, 'ñ').replace(/[̀-ͯ]/g, '').replace(/[^a-zñ]/g, '')
type Mark = 'ok' | 'near' | 'no'
export function marks(guess: string, word: string): Mark[] {
  const g = [...guess], w = [...word]
  const out: Mark[] = g.map(() => 'no')
  const left: Record<string, number> = {}
  g.forEach((c, i) => { if (c === w[i]) out[i] = 'ok'; else left[w[i]] = (left[w[i]] ?? 0) + 1 })
  g.forEach((c, i) => { if (out[i] !== 'ok' && left[c]) { out[i] = 'near'; left[c]-- } })
  return out
}
const ROWS = ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm']

export function useTodayWordle() {
  const { me } = useStore()
  const all = useItems<Wordle>('wordle')
  const today = dayKey()
  const mine = all.filter((w) => w.author === me && w.data.day === today)
  return { mine, official: mine.find((w) => w.data.official), all }
}

export function Palabra() {
  const { add, update } = useStore()
  const { other, P } = usePeople()
  const toast = useToast()
  const calm = useCalmMotion()
  const { mine, official, all } = useTodayWordle()
  const today = dayKey()
  const practice = mine.filter((w) => !w.data.official)
  const active: Item<Wordle> | undefined = !official || !official.data.done ? official : practice.find((p) => !p.data.done)
  const [cur, setCur] = useState('')
  const [shake, setShake] = useState(0)
  const [practiceWord, setPracticeWord] = useState<string | null>(null)
  const playingOfficial = !official || (active?.id === official.id)
  const word = active?.data.word ?? (playingOfficial ? wordOfDay(today) : practiceWord ?? '')
  const guesses = active?.data.guesses ?? []
  const finished = !active && !!official?.data.done && !practiceWord
  const theirs = all.find((w) => w.author === other && w.data.day === today && w.data.official)

  const keyState = useMemo(() => {
    const s: Record<string, Mark> = {}
    for (const g of guesses) marks(g, word).forEach((m, i) => { const c = g[i]; if (s[c] !== 'ok' && !(s[c] === 'near' && m === 'no')) s[c] = m })
    return s
  }, [guesses, word])

  const submit = async () => {
    if (finished || !word) return
    if (cur.length !== 5) { setShake((x) => x + 1); return }
    const next = [...guesses, cur]
    const solved = cur === word
    const done = solved || next.length >= 6
    setCur('')
    if (active) await update<Wordle>(active.id, { ...active.data, guesses: next, solved, done })
    else await add<Wordle>('wordle', { day: today, word, guesses: next, solved, done, official: playingOfficial })
    if (done && !active?.data.official && !playingOfficial) setPracticeWord(null)
    if (solved) {
      celebrate(calm)
      toast({ text: playingOfficial ? <>¡La sacaste en {next.length}! <b>+{7 - next.length}</b> al ranking</> : 'La sacaste (de práctica)', art: { lottie: '1f973' } })
    }
  }
  const type = (c: string) => { if (!finished && cur.length < 5) setCur((x) => (x + c).slice(0, 5)) }
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea')) return
      if (e.key === 'Enter') submit()
      else if (e.key === 'Backspace') setCur((x) => x.slice(0, -1))
      else { const c = clean(e.key); if (c.length === 1) type(c) }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })
  const startPractice = () => {
    let w = wordOfDay(today)
    for (let i = 0; w === wordOfDay(today) && i < 20; i++) w = PALABRAS[Math.floor(Math.random() * PALABRAS.length)]
    setPracticeWord(w)
    setCur('')
  }
  const rows = Array.from({ length: 6 }, (_, i) => guesses[i] ?? (i === guesses.length ? cur : ''))

  return (
    <div className="stack-l pd">
      <div className="row between wrap gap-s">
        {playingOfficial || finished
          ? <span className="tag">La del día · suma al ranking</span>
          : <span className="tag off">De práctica · no suma puntos</span>}
        <span className="small muted">La misma palabra para los dos</span>
      </div>
      {!finished && word && (
        <>
          <motion.div className="pd-grid" key={shake} animate={shake ? { x: [0, -8, 8, -5, 5, 0] } : {}} transition={{ duration: 0.35 }}>
            {rows.map((r, i) => {
              const m = i < guesses.length ? marks(r, word) : null
              return (
                <div key={i} className="pd-row">
                  {Array.from({ length: 5 }, (_, j) => (
                    <motion.span key={j + (m ? 'm' : '')} className={`pd-cell ${m ? m[j] : r[j] ? 'typed' : ''}`} initial={m ? { rotateX: 90 } : false} animate={{ rotateX: 0 }} transition={{ delay: j * 0.12 }}>{r[j] ?? ''}</motion.span>
                  ))}
                </div>
              )
            })}
          </motion.div>
          <div className="pd-keys">
            {ROWS.map((row, i) => (
              <div key={i} className="pd-krow">
                {i === 2 && <button className="pd-key wide" onClick={submit}>Probar</button>}
                {[...row].map((c) => <button key={c} className={`pd-key ${keyState[c] ?? ''}`} onClick={() => type(c)}>{c}</button>)}
                {i === 2 && <button className="pd-key wide" onClick={() => setCur((x) => x.slice(0, -1))} aria-label="Borrar"><Delete size={18} /></button>}
              </div>
            ))}
          </div>
        </>
      )}
      {official?.data.done && (
        <AnimatePresence>
          <motion.div className="card stack-m center" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <p className="eyebrow">La palabra de hoy era</p>
            <h2 className="display pd-word">{official.data.word}</h2>
            <p>{official.data.solved ? <>La sacaste en <b>{official.data.guesses.length}</b>. Suma <b>{7 - official.data.guesses.length}</b> al ranking.</> : 'Esta vez no salió. Mañana hay otra.'}</p>
            <div className="pd-compare">
              <MiniGrid w={official.data} label="Vos" />
              {theirs?.data.done ? <MiniGrid w={theirs.data} label={P[other].name} /> : <p className="small muted">{P[other].name} todavía no la terminó. Cuando la juegue vas a ver cómo le fue.</p>}
            </div>
            {!active && !practiceWord && <button className="btn ghost" onClick={startPractice}>Seguir jugando (de práctica, no suma)</button>}
          </motion.div>
        </AnimatePresence>
      )}
      {mine.length > 1 && (
        <section className="stack-s">
          <h3 className="section-t">Lo que jugaste hoy</h3>
          {mine.map((w, i) => (
            <div key={w.id} className="bucket-item small">
              <span className="grow">{i === 0 ? '1ª · la del día' : `${i + 1}ª · práctica`}</span>
              <span className="muted">{w.data.done ? (w.data.solved ? `${w.data.guesses.length} intentos` : 'no salió') : 'en juego'}</span>
              <span className={`tag ${w.data.official ? '' : 'off'}`}>{w.data.official ? (w.data.solved ? `+${7 - w.data.guesses.length}` : '0') : 'no suma'}</span>
            </div>
          ))}
        </section>
      )}
      <p className="small muted">Verde: letra en su lugar. Amarillo: está, pero en otro lugar. Sin tildes. Una nueva cada día, igual para los dos.</p>
    </div>
  )
}

function MiniGrid({ w, label }: { w: Wordle; label: string }) {
  return (
    <div className="pd-mini">
      <b className="small">{label}</b>
      {w.guesses.map((g, i) => <div key={i} className="pd-mini-row">{marks(g, w.word).map((m, j) => <i key={j} className={m} />)}</div>)}
    </div>
  )
}
