import { RotateCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { celebrate, useToast } from '../../components/ui'
import type { Item } from '../../lib/backend'
import type { Who } from '../../lib/config'
import { useCalmMotion } from '../../lib/motion'
import type { GameId } from '../../lib/ranking'
import { useItems, usePeople, useStore } from '../../lib/store'

/**
 * Todas las partidas por turnos se guardan igual: kind 'match'.
 * El ranking (lib/ranking.ts) lee `winner`, `pts`, `coop` y `done` de acá.
 */
export type Match<S = any> = { game: GameId; state: S; turn: Who; starter: Who; winner?: Who | 'empate'; pts?: number; coop?: boolean; done?: boolean; teamPts?: number; left?: Who }

export function useMatch<S>(game: GameId) {
  const { add, update, me } = useStore()
  const { other } = usePeople()
  const toast = useToast()
  const calm = useCalmMotion()
  const all = useItems<Match<S>>('match').filter((m) => m.data.game === game)
  const cur = all.at(-1)
  const over = !!cur && (!!cur.data.done || !!cur.data.winner || !!cur.data.left)
  const history = all.filter((m) => m.data.winner === 'a' || m.data.winner === 'b')
  const wins = (w: Who) => history.filter((m) => m.data.winner === w).length
  const start = async (state: S, extra: Partial<Match<S>> = {}) => {
    const starter: Who = cur ? (cur.data.starter === 'a' ? 'b' : 'a') : me
    return add<Match<S>>('match', { game, state, turn: starter, starter, ...extra })
  }
  /** Guarda la jugada; si hay ganador lo festeja. */
  const save = async (m: Item<Match<S>>, patch: Partial<Match<S>>) => {
    await update<Match<S>>(m.id, { ...m.data, ...patch })
    if (patch.winner === me) { celebrate(calm); toast({ text: '¡Ganaste esta!', art: { lottie: '1f973' } }) }
    if (patch.done && m.data.coop && patch.teamPts !== 0) { celebrate(calm); toast({ text: '¡Lo lograron juntos!', art: { lottie: '1f973' } }) }
  }
  const myTurn = !!cur && !over && cur.data.turn === me
  return { all, cur, over, myTurn, start, save, wins, me, other }
}

/** Encabezado común: marcador, de quién es el turno y "nueva partida". */
export function MatchHead({ game, status, onNew, children }: { game: ReturnType<typeof useMatch<any>>; status?: ReactNode; onNew: () => void; children?: ReactNode }) {
  const { P } = usePeople()
  const { cur, over, wins, me, other, save } = game
  const st = status ?? (!cur ? null : cur.data.left ? 'Partida dejada' : cur.data.winner === 'empate' ? 'Empate' : cur.data.winner ? `Ganó ${P[cur.data.winner].name}` : cur.data.done ? '¡Terminada!' : cur.data.turn === me ? 'Te toca' : `Le toca a ${P[other].name}`)
  return (
    <div className="stack-s">
      <div className="row between wrap gap-s">
        <p className="muted small">{wins(me) + wins(other) ? `${P[me].name} ${wins(me)} · ${P[other].name} ${wins(other)}` : 'Por turnos: jugás y le toca al otro cuando entre.'}</p>
        {(!cur || over) && <button className="btn primary small" onClick={onNew}><RotateCw size={14} /> Nueva partida</button>}
      </div>
      {st && <p className="eyebrow center">{st}</p>}
      {children}
      {cur && !over && <button className="btn ghost small center-x" style={{ alignSelf: 'center' }} onClick={() => save(cur, { left: me })}>Dejar esta partida</button>}
    </div>
  )
}
