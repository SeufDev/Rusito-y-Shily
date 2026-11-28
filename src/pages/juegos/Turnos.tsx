import { Chess, type Square } from 'chess.js'
import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { Empty } from '../../components/ui'
import type { Who } from '../../lib/config'
import { usePeople } from '../../lib/store'
import { MatchHead, useMatch } from './match'

/* ---------- 4 en línea ---------- */
type Linea = { board: string } // 42 casilleros, filas de arriba a abajo, '.' vacío
const C = 7, R = 6
function lineWinner(b: string): Who | 'empate' | undefined {
  const at = (r: number, c: number) => (r >= 0 && r < R && c >= 0 && c < C ? b[r * C + c] : '.')
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const v = at(r, c)
    if (v === '.') continue
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) if ([1, 2, 3].every((k) => at(r + dr * k, c + dc * k) === v)) return v as Who
  }
  return b.includes('.') ? undefined : 'empate'
}
export function Linea() {
  const g = useMatch<Linea>('linea')
  const { P } = usePeople()
  const { cur, myTurn, me, other } = g
  const drop = (c: number) => {
    if (!cur || !myTurn) return
    const b = [...cur.data.state.board]
    let r = R - 1
    while (r >= 0 && b[r * C + c] !== '.') r--
    if (r < 0) return
    b[r * C + c] = me
    const board = b.join('')
    g.save(cur, { state: { board }, turn: other, winner: lineWinner(board), pts: 3 })
  }
  return (
    <MatchHead game={g} onNew={() => g.start({ board: '.'.repeat(C * R) })}>
      {cur ? (
        <div className={`c4 ${myTurn ? 'mine' : ''}`}>
          {Array.from({ length: C }, (_, c) => (
            <button key={c} className="c4-col" onClick={() => drop(c)} disabled={!myTurn} aria-label={`Columna ${c + 1}`}>
              {Array.from({ length: R }, (_, r) => {
                const v = cur.data.state.board[r * C + c]
                return <span key={r} className="c4-hole">{v !== '.' && <motion.i initial={{ y: -260 }} animate={{ y: 0 }} transition={{ type: 'spring', damping: 18 }} style={{ background: P[v as Who].color }} />}</span>
              })}
            </button>
          ))}
        </div>
      ) : <Empty art={{ lottie: '1f3b2' }}>Arrancá una partida: cuatro fichas seguidas en cualquier dirección.</Empty>}
      <p className="small muted center"><i className="dot" style={{ background: P[me].color }} /> vos · <i className="dot" style={{ background: P[other].color }} /> {P[other].name}</p>
    </MatchHead>
  )
}

/* ---------- Timbiriche (puntos y cajitas) ---------- */
type Cajas = { lines: string[]; boxes: Record<string, Who> }
const N = 4 // cajitas por lado
const lineKey = (o: 'h' | 'v', r: number, c: number) => `${o}${r}-${c}`
function boxesClosed(lines: Set<string>, r: number, c: number) {
  return lines.has(lineKey('h', r, c)) && lines.has(lineKey('h', r + 1, c)) && lines.has(lineKey('v', r, c)) && lines.has(lineKey('v', r, c + 1))
}
export function Cajitas() {
  const g = useMatch<Cajas>('cajitas')
  const { P } = usePeople()
  const { cur, myTurn, me, other } = g
  const play = (k: string) => {
    if (!cur || !myTurn || cur.data.state.lines.includes(k)) return
    const lines = [...cur.data.state.lines, k]
    const set = new Set(lines)
    const boxes = { ...cur.data.state.boxes }
    let got = 0
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!boxes[`${r}-${c}`] && boxesClosed(set, r, c)) { boxes[`${r}-${c}`] = me; got++ }
    const total = Object.keys(boxes).length
    let winner: Who | 'empate' | undefined
    if (total === N * N) { const a = Object.values(boxes).filter((x) => x === 'a').length; winner = a * 2 === N * N ? 'empate' : a > N * N / 2 ? 'a' : 'b' }
    g.save(cur, { state: { lines, boxes }, turn: got ? me : other, winner, pts: 3 })
  }
  const count = (w: Who) => Object.values(cur?.data.state.boxes ?? {}).filter((x) => x === w).length
  const cell = 64
  return (
    <MatchHead game={g} onNew={() => g.start({ lines: [], boxes: {} })} status={cur && !g.over ? (myTurn ? 'Te toca: uní dos puntos. Si cerrás una cajita, seguís.' : `Le toca a ${P[other].name}`) : undefined}>
      {cur ? (
        <>
          <p className="center small">{P[me].name} {count(me)} · {P[other].name} {count(other)}</p>
          <svg className="boxes" viewBox={`-10 -10 ${N * cell + 20} ${N * cell + 20}`}>
            {Object.entries(cur.data.state.boxes).map(([k, w]) => { const [r, c] = k.split('-').map(Number); return <rect key={k} x={c * cell + 4} y={r * cell + 4} width={cell - 8} height={cell - 8} rx="8" fill={P[w].color} opacity=".55" /> })}
            {Array.from({ length: N + 1 }, (_, r) => Array.from({ length: N }, (_, c) => {
              const k = lineKey('h', r, c), on = cur.data.state.lines.includes(k)
              return <g key={k} onClick={() => play(k)} className={`bx-line ${on ? 'on' : ''} ${myTurn && !on ? 'can' : ''}`}><rect x={c * cell + 8} y={r * cell - 8} width={cell - 16} height="16" fill="transparent" /><line x1={c * cell + 8} y1={r * cell} x2={(c + 1) * cell - 8} y2={r * cell} /></g>
            }))}
            {Array.from({ length: N }, (_, r) => Array.from({ length: N + 1 }, (_, c) => {
              const k = lineKey('v', r, c), on = cur.data.state.lines.includes(k)
              return <g key={k} onClick={() => play(k)} className={`bx-line ${on ? 'on' : ''} ${myTurn && !on ? 'can' : ''}`}><rect x={c * cell - 8} y={r * cell + 8} width="16" height={cell - 16} fill="transparent" /><line x1={c * cell} y1={r * cell + 8} x2={c * cell} y2={(r + 1) * cell - 8} /></g>
            }))}
            {Array.from({ length: N + 1 }, (_, r) => Array.from({ length: N + 1 }, (_, c) => <circle key={`d${r}-${c}`} cx={c * cell} cy={r * cell} r="5" className="bx-dot" />))}
          </svg>
        </>
      ) : <Empty art={{ lottie: '1f3b2' }}>Unan puntos de a uno. Quien cierra una cajita se la queda y vuelve a jugar.</Empty>}
    </MatchHead>
  )
}

/* ---------- Batalla naval ---------- */
type Naval = { fleets: Partial<Record<Who, number[][]>>; shots: Partial<Record<Who, number[]>> }
const S = 8
const SHIPS = [4, 3, 3, 2, 2]
function randomFleet(): number[][] {
  for (;;) {
    const used = new Set<number>()
    const fleet: number[][] = []
    let ok = true
    for (const len of SHIPS) {
      let placed = false
      for (let t = 0; t < 200 && !placed; t++) {
        const hor = Math.random() < 0.5
        const r = Math.floor(Math.random() * (hor ? S : S - len + 1)), c = Math.floor(Math.random() * (hor ? S - len + 1 : S))
        const cells = Array.from({ length: len }, (_, i) => (hor ? r * S + c + i : (r + i) * S + c))
        // sin barcos pegados
        const near = (x: number) => [-S - 1, -S, -S + 1, -1, 0, 1, S - 1, S, S + 1].some((d) => { const y = x + d; return y >= 0 && y < S * S && Math.abs((y % S) - (x % S)) <= 1 && used.has(y) })
        if (cells.every((x) => !near(x))) { cells.forEach((x) => used.add(x)); fleet.push(cells); placed = true }
      }
      if (!placed) { ok = false; break }
    }
    if (ok) return fleet
  }
}
export function Naval() {
  const g = useMatch<Naval>('naval')
  const { P } = usePeople()
  const { cur, myTurn, me, other } = g
  const st = cur?.data.state
  const myFleet = st?.fleets[me]
  const theirFleet = st?.fleets[other]
  const myShots = st?.shots[me] ?? []
  const theirShots = st?.shots[other] ?? []
  const sunk = (fleet: number[][] | undefined, shots: number[]) => (fleet ?? []).filter((s) => s.every((x) => shots.includes(x))).length
  const ready = !!myFleet && !!theirFleet
  const shoot = (i: number) => {
    if (!cur || !st || !myTurn || !ready || myShots.includes(i)) return
    const shots = { ...st.shots, [me]: [...myShots, i] }
    const hit = theirFleet!.some((s) => s.includes(i))
    const all = theirFleet!.flat().every((x) => shots[me]!.includes(x))
    g.save(cur, { state: { ...st, shots }, turn: hit ? me : other, winner: all ? me : undefined, pts: 4 })
  }
  const place = () => cur && st && g.save(cur, { state: { ...st, fleets: { ...st.fleets, [me]: randomFleet() } } })
  return (
    <MatchHead game={g} onNew={() => g.start({ fleets: { [g.me]: randomFleet() }, shots: {} })} status={cur && !g.over && !ready ? (myFleet ? `Esperando que ${P[other].name} ubique sus barcos` : 'Ubicá tus barcos') : cur && !g.over ? (myTurn ? 'Te toca disparar. Si pegás, seguís.' : `Le toca a ${P[other].name}`) : undefined}>
      {cur && st ? (
        <>
          {!myFleet && <button className="btn primary center-x" style={{ alignSelf: 'center' }} onClick={place}>Ubicar mis barcos al azar</button>}
          {ready && (
            <>
              <p className="center small">Hundiste {sunk(theirFleet, myShots)} de {SHIPS.length} · te hundieron {sunk(myFleet, theirShots)}</p>
              <div className="naval-grid enemy">
                {Array.from({ length: S * S }, (_, i) => {
                  const shot = myShots.includes(i), hit = shot && theirFleet!.some((s) => s.includes(i))
                  return <button key={i} className={`nv ${shot ? (hit ? 'hit' : 'miss') : ''}`} disabled={shot || !myTurn} onClick={() => shoot(i)}>{hit ? '💥' : shot ? '·' : ''}</button>
                })}
              </div>
            </>
          )}
          {myFleet && (
            <>
              <p className="small muted center">Tus barcos</p>
              <div className="naval-grid mine">
                {Array.from({ length: S * S }, (_, i) => {
                  const ship = myFleet.some((s) => s.includes(i)), shot = theirShots.includes(i)
                  return <span key={i} className={`nv ${ship ? 'ship' : ''} ${shot ? (ship ? 'hit' : 'miss') : ''}`}>{shot && ship ? '💥' : shot ? '·' : ''}</span>
                })}
              </div>
            </>
          )}
        </>
      ) : <Empty art={{ lottie: '1f30a' }}>Barquitos escondidos en un mar de 8×8. Si pegás, volvés a tirar.</Empty>}
    </MatchHead>
  )
}

/* ---------- Ajedrez ---------- */
type Chesss = { fen: string; white: Who; last?: [string, string] }
const GLYPH: Record<string, string> = { wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙', bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟' }
export function Ajedrez() {
  const g = useMatch<Chesss>('ajedrez')
  const { P } = usePeople()
  const { cur, myTurn, me, other } = g
  const [sel, setSel] = useState<Square | null>(null)
  const game = useMemo(() => (cur ? new Chess(cur.data.state.fen) : null), [cur])
  const myColor = cur ? (cur.data.state.white === me ? 'w' : 'b') : 'w'
  const targets = useMemo(() => (game && sel ? game.moves({ square: sel, verbose: true }).map((m) => m.to) : []), [game, sel])
  const files = 'abcdefgh'
  const rows = myColor === 'w' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8]
  const cols = myColor === 'w' ? [...files] : [...files].reverse()
  const tap = (sq: Square) => {
    if (!game || !cur || !myTurn) return
    const piece = game.get(sq)
    if (sel && targets.includes(sq)) {
      game.move({ from: sel, to: sq, promotion: 'q' })
      const winner = game.isCheckmate() ? me : game.isDraw() || game.isStalemate() ? 'empate' : undefined
      g.save(cur, { state: { ...cur.data.state, fen: game.fen(), last: [sel, sq] }, turn: other, winner, pts: 5 })
      setSel(null)
    } else if (piece && piece.color === myColor) setSel(sq)
    else setSel(null)
  }
  return (
    <MatchHead game={g} onNew={() => g.start({ fen: new Chess().fen(), white: g.cur ? (g.cur.data.state.white === 'a' ? 'b' : 'a') : g.me })} status={cur && !g.over && game?.inCheck() ? (myTurn ? 'Te toca · ¡estás en jaque!' : `Le toca a ${P[other].name} · en jaque`) : undefined}>
      {cur && game ? (
        <>
          <p className="small muted center">Jugás con {myColor === 'w' ? 'blancas' : 'negras'}. Tocá una pieza y después a dónde va.</p>
          <div className="chess">
            {rows.map((r) => cols.map((f) => {
              const sq = `${f}${r}` as Square
              const p = game.get(sq)
              const dark = (files.indexOf(f) + r) % 2 === 0
              const last = cur.data.state.last?.includes(sq)
              return (
                <button key={sq} className={`ch-sq ${dark ? 'dark' : ''} ${sel === sq ? 'sel' : ''} ${last ? 'last' : ''}`} onClick={() => tap(sq)}>
                  {p && <span className={`ch-p ${p.color}`}>{GLYPH[p.color + p.type]}</span>}
                  {targets.includes(sq) && <i className={p ? 'ch-cap' : 'ch-dot'} />}
                </button>
              )
            }))}
          </div>
        </>
      ) : <Empty art={{ img: 'crown' }}>Ajedrez por turnos, sin reloj. Cada uno mueve cuando puede.</Empty>}
    </MatchHead>
  )
}

/* ---------- Piedra, papel o tijera al mejor de 5 ---------- */
type Ppt = { rounds: Partial<Record<Who, number>>[] } // 0 piedra, 1 papel, 2 tijera
const HANDS = [{ e: '✊', n: 'Piedra' }, { e: '✋', n: 'Papel' }, { e: '✌️', n: 'Tijera' }]
const beats = (x: number, y: number) => (x - y + 3) % 3 === 1
export function Ppt() {
  const g = useMatch<Ppt>('ppt')
  const { P } = usePeople()
  const { cur, me, other } = g
  const rounds = cur?.data.state.rounds ?? []
  const last = rounds.at(-1)
  const score = (w: Who) => rounds.filter((r) => r.a !== undefined && r.b !== undefined && beats(r[w]!, r[w === 'a' ? 'b' : 'a']!)).length
  const pickHand = (h: number) => {
    if (!cur || g.over) return
    const rs = [...rounds]
    if (!last || (last.a !== undefined && last.b !== undefined)) rs.push({ [me]: h })
    else if (last[me] === undefined) rs[rs.length - 1] = { ...last, [me]: h }
    else return
    const s = (w: Who) => rs.filter((r) => r.a !== undefined && r.b !== undefined && beats(r[w]!, r[w === 'a' ? 'b' : 'a']!)).length
    const winner = s('a') >= 3 ? 'a' : s('b') >= 3 ? 'b' : undefined
    g.save(cur, { state: { rounds: rs }, turn: other, winner, pts: 2 })
  }
  const waiting = last && last[me] !== undefined && last[other] === undefined
  return (
    <MatchHead game={g} onNew={() => g.start({ rounds: [] })} status={cur && !g.over ? (waiting ? `Ya elegiste. Esperando a ${P[other].name}…` : 'Elegí tu mano') : undefined}>
      {cur ? (
        <>
          <p className="center display ppt-score">{score(me)} – {score(other)}</p>
          {!g.over && !waiting && <div className="ppt-hands">{HANDS.map((h, i) => <button key={i} className="ppt-hand" onClick={() => pickHand(i)}><span>{h.e}</span><b className="small">{h.n}</b></button>)}</div>}
          <div className="stack-xs">
            {rounds.filter((r) => r.a !== undefined && r.b !== undefined).map((r, i) => (
              <div key={i} className="bucket-item small"><span className="grow">Ronda {i + 1}</span><span>{P[me].name} {HANDS[r[me]!].e}</span><span>{HANDS[r[other]!].e} {P[other].name}</span><span className="tag">{r[me] === r[other] ? 'Empate' : beats(r[me]!, r[other]!) ? 'Vos' : P[other].name}</span></div>
            ))}
          </div>
          <p className="small muted center">Al mejor de 5: el primero en ganar 3. Ideal para decidir quién elige la peli.</p>
        </>
      ) : <Empty art={{ lottie: '1f914' }}>Cada uno elige en secreto. Se destapa cuando eligieron los dos.</Empty>}
    </MatchHead>
  )
}

