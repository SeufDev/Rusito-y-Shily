import { AnimatePresence, motion } from 'motion/react'
import { RotateCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Art } from '../components/Art'
import { celebrate, Empty, PageHead, Segmented, useToast } from '../components/ui'
import type { Item } from '../lib/backend'
import type { Who } from '../lib/config'
import { MLT, WYR } from '../lib/juegos'
import { useCalmMotion } from '../lib/motion'
import { useItems, usePeople, useStore } from '../lib/store'
import { Quiz } from './Together'

/**
 * Juegos de a dos, por turnos o sin apuro: cada uno juega cuando puede.
 * Nadie pierde nada y se puede abandonar cualquier partida.
 */
type Tab = 'preferis' | 'probable' | 'tateti' | 'flor' | 'quiz'
export default function Juegos() {
  const [tab, setTab] = useState<Tab>('preferis')
  return (
    <div className="stack-l">
      <PageHead art={{ lottie: '1f3b2' }} title="Juegos" sub="Para jugar cada uno cuando pueda. Las respuestas del otro se destapan cuando contestás vos." />
      <Segmented value={tab} onChange={setTab} options={[{ id: 'preferis', label: '¿Qué preferís?' }, { id: 'probable', label: '¿Quién es más probable?' }, { id: 'tateti', label: 'Ta-te-tí' }, { id: 'flor', label: 'Adiviná la palabra' }, { id: 'quiz', label: '¿Cuánto me conocés?' }]} />
      {tab === 'preferis' && <Preferis />}
      {tab === 'probable' && <Probable />}
      {tab === 'tateti' && <TaTeTi />}
      {tab === 'flor' && <Flor />}
      {tab === 'quiz' && <Quiz />}
    </div>
  )
}

/* ---------- ¿Qué preferís? ---------- */
type Wyr = { q: string; pick: 0 | 1 }
function Preferis() {
  const { add, me } = useStore()
  const { other, P } = usePeople()
  const answers = useItems<Wyr>('wyr')
  const mine = new Map(answers.filter((a) => a.author === me).map((a) => [a.data.q, a.data.pick]))
  const theirs = new Map(answers.filter((a) => a.author === other).map((a) => [a.data.q, a.data.pick]))
  const pending = WYR.filter(([a, b]) => !mine.has(`${a}|${b}`))
  const next = pending.find(([a, b]) => theirs.has(`${a}|${b}`)) ?? pending[0]
  const [last, setLast] = useState<string | null>(null)
  const both = WYR.filter(([a, b]) => mine.has(`${a}|${b}`) && theirs.has(`${a}|${b}`))
  const same = both.filter(([a, b]) => mine.get(`${a}|${b}`) === theirs.get(`${a}|${b}`)).length
  const lastPair = last ? WYR.find(([a, b]) => `${a}|${b}` === last) : null
  return (
    <div className="stack-l">
      {both.length > 0 && <p className="muted">Coincidieron en <b>{same}</b> de {both.length}.</p>}
      <AnimatePresence mode="wait">
        {lastPair && (
          <motion.div key={'r' + last} className="card center stack-s" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <p className="eyebrow">Tu respuesta</p>
            <b>{lastPair[mine.get(last!)!]}</b>
            <p className="small muted">{theirs.has(last!) ? (theirs.get(last!) === mine.get(last!) ? `¡${P[other].name} eligió lo mismo!` : `${P[other].name} eligió: ${lastPair[theirs.get(last!)!]}`) : `Cuando ${P[other].name} conteste, vas a ver qué eligió.`}</p>
          </motion.div>
        )}
      </AnimatePresence>
      {next ? (
        <motion.div key={next.join('|')} className="wyr" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
          {next.map((opt, i) => (
            <button key={i} className={`wyr-opt o${i}`} onClick={() => { const q = next.join('|'); add<Wyr>('wyr', { q, pick: i as 0 | 1 }); setLast(q) }}>{opt}</button>
          ))}
          <span className="wyr-or display">o</span>
        </motion.div>
      ) : <Empty art={{ lottie: '1f973' }}>¡Contestaste todas! Pronto sumamos más.</Empty>}
      {both.length > 0 && (
        <section>
          <h3 className="section-t">Lo que ya contestaron los dos</h3>
          <div className="stack-xs">
            {both.slice().reverse().map(([a, b]) => {
              const k = `${a}|${b}`
              const ok = mine.get(k) === theirs.get(k)
              return <div key={k} className="bucket-item small"><span className="grow">{a} <span className="muted">o</span> {b}</span><span className={`tag ${ok ? '' : 'off'}`}>{ok ? 'Coincidieron' : 'Distinto'}</span></div>
            })}
          </div>
        </section>
      )}
    </div>
  )
}

/* ---------- ¿Quién es más probable? ---------- */
type Mlt = { q: string; pick: Who }
function Probable() {
  const { add, me } = useStore()
  const { other, P } = usePeople()
  const answers = useItems<Mlt>('mlt')
  const mine = new Map(answers.filter((a) => a.author === me).map((a) => [a.data.q, a.data.pick]))
  const theirs = new Map(answers.filter((a) => a.author === other).map((a) => [a.data.q, a.data.pick]))
  const next = MLT.find((q) => !mine.has(q) && theirs.has(q)) ?? MLT.find((q) => !mine.has(q))
  const done = MLT.filter((q) => mine.has(q))
  return (
    <div className="stack-l">
      {next ? (
        <motion.div key={next} className="card center stack-m" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <h2 className="display q">{next}</h2>
          <div className="row gap-s center-x">
            {(['a', 'b'] as Who[]).map((w) => (
              <button key={w} className="mlt-opt" onClick={() => add<Mlt>('mlt', { q: next, pick: w })}>
                <Art lottie={P[w].animal} size={56} />
                <b>{w === me ? 'Yo' : P[w].name}</b>
              </button>
            ))}
          </div>
        </motion.div>
      ) : <Empty art={{ lottie: '1f973' }}>¡Contestaste todas!</Empty>}
      {done.length > 0 && (
        <section>
          <h3 className="section-t">Respuestas</h3>
          <div className="stack-xs">
            {done.slice().reverse().map((q) => (
              <div key={q} className="bucket-item small">
                <span className="grow">{q.replace('¿Quién es más probable que ', '').replace('?', '')}</span>
                <span className="muted">Vos: <b>{P[mine.get(q)!].name}</b></span>
                <span className="muted">{theirs.has(q) ? <>{P[other].name}: <b>{P[theirs.get(q)!].name}</b></> : `${P[other].name}: …`}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

/* ---------- Ta-te-tí por turnos, con los animalitos como fichas ---------- */
type Ttt = { board: string; turn: Who; starter: Who; winner?: Who | 'empate'; left?: Who }
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]
function winnerOf(b: string): Who | 'empate' | undefined {
  for (const [x, y, z] of LINES) if (b[x] !== '.' && b[x] === b[y] && b[y] === b[z]) return b[x] as Who
  return b.includes('.') ? undefined : 'empate'
}
function TaTeTi() {
  const { add, update, me } = useStore()
  const { other, P } = usePeople()
  const toast = useToast()
  const calm = useCalmMotion()
  const games = useItems<Ttt>('ttt')
  const g = games.at(-1)
  const history = games.filter((x) => x.data.winner && x.data.winner !== 'empate')
  const wins = (w: Who) => history.filter((x) => x.data.winner === w).length
  const start = () => {
    const starter = g ? (g.data.starter === 'a' ? 'b' : 'a') : me
    add<Ttt>('ttt', { board: '.........', turn: starter, starter })
  }
  const play = (i: number) => {
    if (!g || g.data.winner || g.data.left || g.data.turn !== me || g.data.board[i] !== '.') return
    const board = g.data.board.slice(0, i) + me + g.data.board.slice(i + 1)
    const winner = winnerOf(board)
    update<Ttt>(g.id, { ...g.data, board, turn: other, winner })
    if (winner === me) { celebrate(calm); toast({ text: '¡Ganaste esta!', art: { lottie: '1f973' } }) }
  }
  const over = g && (g.data.winner || g.data.left)
  return (
    <div className="stack-l">
      <div className="row between wrap gap-s">
        <p className="muted">{history.length ? `${P[me].name} ${wins(me)} · ${P[other].name} ${wins(other)}` : 'Se juega por turnos: tocás tu casillero y le toca al otro cuando entre.'}</p>
        {(!g || over) && <button className="btn primary" onClick={start}><RotateCw size={15} /> Nueva partida</button>}
      </div>
      {g ? (
        <div className="ttt-wrap">
          <p className="eyebrow center">
            {g.data.left ? 'Partida dejada' : g.data.winner === 'empate' ? 'Empate' : g.data.winner ? `Ganó ${P[g.data.winner].name}` : g.data.turn === me ? 'Te toca' : `Le toca a ${P[other].name}`}
          </p>
          <div className={`ttt ${g.data.turn === me && !over ? 'mine' : ''}`}>
            {[...g.data.board].map((c, i) => (
              <button key={i} className="ttt-cell" onClick={() => play(i)} disabled={c !== '.' || !!over || g.data.turn !== me} aria-label={c === '.' ? `Casillero ${i + 1}` : `Casillero ${i + 1}: ${P[c as Who].name}`}>
                <AnimatePresence>{c !== '.' && <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}><Art lottie={P[c as Who].animal} size={54} play="still" /></motion.span>}</AnimatePresence>
              </button>
            ))}
          </div>
          {!over && <button className="btn ghost small" onClick={() => update<Ttt>(g.id, { ...g.data, left: me })}>Dejar esta partida</button>}
        </div>
      ) : <Empty art={{ lottie: '1f3b2' }}>Arrancá una partida y le avisamos a {P[other].name} cuando le toque.</Empty>}
    </div>
  )
}

/* ---------- Adiviná la palabra: una flor que pierde pétalos (nada muere) ---------- */
type Hang = { word: string; hint?: string; for: Who; guesses: string; gaveUp?: boolean }
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()
const ABC = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'.split('')
const PETALS = 6
function Flor() {
  const { add, update, me } = useStore()
  const { other, P, name } = usePeople()
  const calm = useCalmMotion()
  const all = useItems<Hang>('hang')
  const forMe = all.filter((h) => h.data.for === me).at(-1)
  const sent = all.filter((h) => h.author === me).at(-1)
  const [word, setWord] = useState('')
  const [hint, setHint] = useState('')
  const state = useMemo(() => {
    if (!forMe) return null
    const w = norm(forMe.data.word)
    const misses = [...forMe.data.guesses].filter((c) => !w.includes(c)).length
    const solved = [...w].every((c) => !/[A-ZÑ]/.test(c) || forMe.data.guesses.includes(c))
    return { w, misses, solved, lost: misses >= PETALS || !!forMe.data.gaveUp }
  }, [forMe])
  const guess = (c: string) => {
    if (!forMe || !state || state.solved || state.lost || forMe.data.guesses.includes(c)) return
    const guesses = forMe.data.guesses + c
    update<Hang>(forMe.id, { ...forMe.data, guesses })
    if ([...state.w].every((x) => !/[A-ZÑ]/.test(x) || guesses.includes(x))) celebrate(calm)
  }
  return (
    <div className="stack-l">
      {forMe && state ? (
        <div className="card stack-m center">
          <p className="eyebrow">Palabra de {name(forMe.author)}{forMe.data.hint ? ` · pista: ${forMe.data.hint}` : ''}</p>
          <div className="flor" aria-label={`Quedan ${PETALS - state.misses} pétalos`}>
            {Array.from({ length: PETALS }, (_, i) => <motion.i key={i} style={{ rotate: `${i * 60}deg` }} animate={{ opacity: i < PETALS - state.misses ? 1 : 0.08, scale: i < PETALS - state.misses ? 1 : 0.7 }} />)}
            <b />
          </div>
          <p className="hang-word display">{[...state.w].map((c, i) => <span key={i}>{!/[A-ZÑ]/.test(c) ? c : forMe.data.guesses.includes(c) || state.lost ? c : '_'}</span>)}</p>
          {state.solved ? <p className="strong">¡La adivinaste!</p> : state.lost ? <p className="muted">Era “{forMe.data.word}”. La flor vuelve a florecer en la próxima.</p> : (
            <>
              <div className="abc">{ABC.map((c) => <button key={c} className={`abc-k ${forMe.data.guesses.includes(c) ? (state.w.includes(c) ? 'hit' : 'miss') : ''}`} disabled={forMe.data.guesses.includes(c)} onClick={() => guess(c)}>{c}</button>)}</div>
              <button className="btn ghost small" onClick={() => update<Hang>(forMe.id, { ...forMe.data, gaveUp: true })}>Me rindo</button>
            </>
          )}
        </div>
      ) : <Empty art={{ lottie: '1f337' }}>Cuando {P[other].name} te deje una palabra, la adivinás acá.</Empty>}
      <section className="card stack-m">
        <h3 className="section-t">Dejarle una palabra a {P[other].name}</h3>
        {sent && <p className="small muted">La última que le dejaste: “{sent.data.word}” · {sent.data.guesses.length ? `va ${sent.data.guesses.length} letras` : 'todavía no empezó'}</p>}
        <div className="row gap-s wrap">
          <input className="input grow" placeholder="Palabra o frase corta" value={word} onChange={(e) => setWord(e.target.value)} />
          <input className="input grow" placeholder="Pista (opcional)" value={hint} onChange={(e) => setHint(e.target.value)} />
          <button className="btn primary" disabled={!/[a-zñ]/i.test(norm(word))} onClick={async () => { await add<Hang>('hang', { word: word.trim(), hint: hint.trim() || undefined, for: other, guesses: '' }); setWord(''); setHint('') }}>Enviar</button>
        </div>
      </section>
    </div>
  )
}

export type { Item }
