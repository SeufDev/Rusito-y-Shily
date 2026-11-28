import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, RotateCw } from 'lucide-react'
import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Art } from '../components/Art'
import { celebrate, Empty, PageHead, useToast } from '../components/ui'
import type { Item } from '../lib/backend'
import type { Who } from '../lib/config'
import { MLT, WYR } from '../lib/juegos'
import { useCalmMotion } from '../lib/motion'
import { useItems, usePeople, useStore } from '../lib/store'
import { Quiz } from './Together'
import { Palabra, useTodayWordle } from './juegos/Palabra'
import { Adivina, useTodayCard } from './juegos/Adivina'
import { Trivia } from './juegos/Trivia'
import { Ranking, useRankHidden, weeklyGame } from './juegos/Ranking'
import { GAME_NAMES, totals, useScores } from '../lib/ranking'
import '../styles/juegos.css'

// Los juegos de la etapa 3 se cargan recién cuando se abren (el ajedrez pesa)
const T = lazy(() => import('./juegos/Turnos').then((m) => ({ default: ({ g }: { g: string }) => ({ linea: <m.Linea />, cajitas: <m.Cajitas />, naval: <m.Naval />, ajedrez: <m.Ajedrez />, ppt: <m.Ppt /> } as Record<string, ReactNode>)[g] })))
const M = lazy(() => import('./juegos/Mas').then((m) => ({ default: ({ g }: { g: string }) => ({ basta: <m.Basta />, tipeo: <m.Tipeo />, secreta: <m.Secreta />, quiensoy: <m.QuienSoy />, conexion: <m.Conexion />, quienlodijo: <m.QuienLoDijo />, escape: <m.EscapeRoom /> } as Record<string, ReactNode>)[g] })))
const D = lazy(() => import('./juegos/Dibujos').then((m) => ({ default: ({ g }: { g: string }) => (g === 'dibujo' ? <m.Dibujo /> : <m.Teletipo />) })))
const PongL = lazy(() => import('./juegos/Pong').then((m) => ({ default: m.Pong })))
const wait = (n: ReactNode) => <Suspense fallback={<p className="muted center">Cargando…</p>}>{n}</Suspense>

/**
 * Juegos de a dos, por turnos o sin apuro: cada uno juega cuando puede.
 * Nadie pierde nada y se puede abandonar cualquier partida.
 */
type GameDef = { id: string; title: string; sub: string; art: { lottie?: string; img?: string }; el: () => ReactNode; group: 'diario' | 'temas' | 'dos' | 'palabras' | 'juntos' | 'vivo' | 'conocer' }
const GAMES: GameDef[] = [
  { id: 'palabra', title: 'Palabra del día', sub: 'La misma palabra para los dos, 6 intentos.', art: { lottie: '1f4da' }, el: () => <Palabra />, group: 'diario' },
  { id: 'adivina', title: 'Adiviná', sub: 'Bandas, pelis, animales, países… o los temas que armen.', art: { lottie: '1f914' }, el: () => <Adivina />, group: 'temas' },
  { id: 'trivia', title: 'Trivia', sub: 'Temas de fábrica y los que cargues vos.', art: { lottie: '1f31f' }, el: () => <Trivia />, group: 'temas' },
  { id: 'tateti', title: 'Ta-te-tí', sub: 'Por turnos, con los animalitos.', art: { lottie: '1f3b2' }, el: () => <TaTeTi />, group: 'dos' },
  { id: 'flor', title: 'La flor', sub: 'Dejale una palabra; la flor pierde pétalos.', art: { lottie: '1f337' }, el: () => <Flor />, group: 'dos' },
  { id: 'linea', title: '4 en línea', sub: 'Tirá la ficha; cuatro seguidas gana.', art: { img: 'red_circle' }, el: () => wait(<T g="linea" />), group: 'dos' },
  { id: 'cajitas', title: 'Timbiriche', sub: 'Unir puntitos y cerrar cajitas.', art: { img: 'package' }, el: () => wait(<T g="cajitas" />), group: 'dos' },
  { id: 'naval', title: 'Batalla naval', sub: 'Un tiro por vez, hasta hundir todo.', art: { img: 'ship' }, el: () => wait(<T g="naval" />), group: 'dos' },
  { id: 'ajedrez', title: 'Ajedrez', sub: 'Sin apuro: una jugada cada vez que entran.', art: { img: 'chess_pawn' }, el: () => wait(<T g="ajedrez" />), group: 'dos' },
  { id: 'ppt', title: 'Piedra, papel o tijera', sub: 'Al mejor de cinco, a ciegas.', art: { img: 'scissors' }, el: () => wait(<T g="ppt" />), group: 'dos' },
  { id: 'basta', title: 'Tutti frutti', sub: 'Una letra, ocho categorías. ¡Basta para mí!', art: { img: 'memo' }, el: () => wait(<M g="basta" />), group: 'palabras' },
  { id: 'tipeo', title: 'Carrera de tipeo', sub: 'La misma frase: ¿quién la escribe más rápido?', art: { img: 'keyboard' }, el: () => wait(<M g="tipeo" />), group: 'palabras' },
  { id: 'quiensoy', title: '¿Quién soy?', sub: 'Preguntas de sí o no hasta adivinar.', art: { img: 'bust_in_silhouette' }, el: () => wait(<M g="quiensoy" />), group: 'palabras' },
  { id: 'conexion', title: 'Conexiones', sub: 'Dieciséis palabras, cuatro grupos escondidos.', art: { img: 'link' }, el: () => wait(<M g="conexion" />), group: 'palabras' },
  { id: 'quienlodijo', title: '¿Quién lo dijo?', sub: 'Frases de acá adentro: ¿tuya o mía?', art: { img: 'left_speech_bubble' }, el: () => wait(<M g="quienlodijo" />), group: 'palabras' },
  { id: 'secreta', title: 'Palabra secreta a medias', sub: 'Cada uno ve la mitad de las pistas.', art: { img: 'speech_balloon' }, el: () => wait(<M g="secreta" />), group: 'juntos' },
  { id: 'dibujo', title: 'Dibujá y adiviná', sub: 'Uno dibuja, el otro adivina cuando entra.', art: { img: 'artist_palette' }, el: () => wait(<D g="dibujo" />), group: 'juntos' },
  { id: 'teletipo', title: 'Teletipo de dibujos', sub: 'Frase, dibujo, frase… y al final se ve todo.', art: { img: 'pencil' }, el: () => wait(<D g="teletipo" />), group: 'juntos' },
  { id: 'escape', title: 'Escape room', sub: 'Armale candados con cosas de ustedes.', art: { img: 'locked' }, el: () => wait(<M g="escape" />), group: 'juntos' },
  { id: 'pong', title: 'Pong', sub: 'En vivo, los dos a la vez. O contra la compu.', art: { img: 'ping_pong' }, el: () => wait(<PongL />), group: 'vivo' },
  { id: 'preferis', title: '¿Qué preferís?', sub: 'Las respuestas del otro se destapan cuando contestás.', art: { lottie: '1f9c5' }, el: () => <Preferis />, group: 'conocer' },
  { id: 'probable', title: '¿Quién es más probable?', sub: 'Vos o el otro, sin pensar mucho.', art: { lottie: '1f440' }, el: () => <Probable />, group: 'conocer' },
  { id: 'quiz', title: '¿Cuánto me conocés?', sub: 'Preguntas sobre cada uno.', art: { lottie: '1f970' }, el: () => <Quiz />, group: 'conocer' },
  { id: 'ranking', title: 'Ranking', sub: 'Hoy, semana, mes y siempre.', art: { img: 'crown' }, el: () => <Ranking />, group: 'diario' },
]
const GROUPS: { id: GameDef['group']; label: string }[] = [
  { id: 'diario', label: 'Para hoy' },
  { id: 'temas', label: 'Con temas' },
  { id: 'dos', label: 'Por turnos' },
  { id: 'palabras', label: 'Con palabras' },
  { id: 'juntos', label: 'Del mismo lado' },
  { id: 'vivo', label: 'En vivo' },
  { id: 'conocer', label: 'Para conocernos' },
]

export default function Juegos() {
  const [params, setParams] = useSearchParams()
  const cur = GAMES.find((g) => g.id === params.get('juego'))
  const go = (id: string | null) => { setParams(id ? { juego: id } : {}, { replace: false }); window.scrollTo({ top: 0 }) }
  if (cur)
    return (
      <div className="stack-l">
        <div className="row gap-s act-head">
          <button className="btn ghost small" onClick={() => go(null)}><ArrowLeft size={15} /> Juegos</button>
          <h1 className="display grow game-title">{cur.title}</h1>
        </div>
        {cur.el()}
      </div>
    )
  return (
    <div className="stack-l">
      <PageHead art={{ lottie: '1f3b2' }} title="Juegos" sub="Para jugar cada uno cuando pueda. Lo diario suma al ranking; lo demás, a las ganas." />
      <Today go={go} />
      {GROUPS.map((gr) => (
        <section key={gr.id} className="stack-m">
          <h2 className="section-t">{gr.label}</h2>
          <div className="act-grid">
            {GAMES.filter((g) => g.group === gr.id).map((g) => (
              <button key={g.id} className="act" onClick={() => go(g.id)}>
                <Art {...g.art} size={48} play="hover" />
                <span><b>{g.title}</b><span className="small muted">{g.sub}</span></span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

/** Lo de hoy, de un vistazo: palabra, carta del día y cómo va la semana. */
function Today({ go }: { go: (id: string) => void }) {
  const { P } = usePeople()
  const { official } = useTodayWordle()
  const { mine: card } = useTodayCard()
  const { evs } = useScores()
  const { hidden } = useRankHidden()
  const t = totals(evs, 'semana')
  return (
    <div className="games-today">
      <button className="card gt-item" onClick={() => go('palabra')}>
        <span className="eyebrow">Palabra del día</span>
        <b>{official?.data.done ? (official.data.solved ? `La sacaste en ${official.data.guesses.length}` : 'Hoy no salió') : official ? 'En juego' : 'Sin jugar'}</b>
      </button>
      <button className="card gt-item" onClick={() => go('adivina')}>
        <span className="eyebrow">Carta del día</span>
        <b>{card ? (card.data.solved ? `+${card.data.pts}` : 'Hoy no salió') : 'Sin jugar'}</b>
      </button>
      {!hidden && (
        <button className="card gt-item" onClick={() => go('ranking')}>
          <span className="eyebrow">Esta semana · {GAME_NAMES[weeklyGame()]}</span>
          <b>{P.a.name} {t.a} · {P.b.name} {t.b}</b>
        </button>
      )}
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
