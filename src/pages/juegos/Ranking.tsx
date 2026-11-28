import { motion } from 'motion/react'
import { EyeOff, Eye } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Art } from '../../components/Art'
import { Segmented } from '../../components/ui'
import type { Who } from '../../lib/config'
import { dayKey } from '../../lib/dates'
import { daysTogether, GAME_NAMES, inPeriod, totals, useScores, weekStart, type Ev, type GameId, type Period } from '../../lib/ranking'
import { useItems, usePeople, useStore } from '../../lib/store'
import { hashStr } from '../../lib/trivia'

const PERIODS: { id: Period; label: string }[] = [{ id: 'hoy', label: 'Hoy' }, { id: 'semana', label: 'Semana' }, { id: 'mes', label: 'Mes' }, { id: 'siempre', label: 'Siempre' }]
const WEEKLY: GameId[] = ['palabra', 'adivina', 'trivia', 'tateti', 'flor']
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** Desafío de la semana: un juego elegido por la fecha del lunes, igual para los dos. */
export const weeklyGame = () => WEEKLY[Math.floor(hashStr('semana' + dayKey(weekStart())) * WEEKLY.length)]

export function useRankHidden() {
  const { me, update } = useStore()
  const mine = useItems<{ who: Who; noRank?: boolean }>('profile').find((p) => p.data.who === me)
  return { hidden: !!mine?.data.noRank, toggle: () => mine && update(mine.id, { ...mine.data, noRank: !mine.data.noRank }) }
}

export function Ranking() {
  const { me, items, version } = useStore()
  const { P } = usePeople()
  const { evs, team } = useScores()
  const { hidden, toggle } = useRankHidden()
  const [p, setP] = useState<Period>('semana')
  const t = totals(evs, p)
  const lead: Who | null = t.a === t.b ? null : t.a > t.b ? 'a' : 'b'
  const teamPts = team.filter((x) => inPeriod(x.day, p)).reduce((s, x) => s + x.pts, 0)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const together = useMemo(() => daysTogether(items.values()), [items, version])
  const byGame = useMemo(() => {
    const m = new Map<GameId, Record<Who, number>>()
    for (const e of evs) if (inPeriod(e.day, p)) { const r = m.get(e.game) ?? { a: 0, b: 0 }; r[e.who] += e.pts; m.set(e.game, r) }
    return [...m.entries()].sort((x, y) => y[1].a + y[1].b - (x[1].a + x[1].b))
  }, [evs, p])
  const cup = lastMonthCup(evs)
  const wk = weeklyGame()
  const wkPts = { a: 0, b: 0 }
  for (const e of evs) if (e.game === wk && inPeriod(e.day, 'semana')) wkPts[e.who] += e.pts
  const duels = evs.filter((e) => e.duel)
  const medals = useMedals(evs)
  const title = (w: Who, m: string) => `${w === 'a' ? 'Campeona' : 'Campeón'} de ${m}`

  if (hidden)
    return (
      <div className="stack-l">
        <div className="card center stack-m">
          <Art lottie="1f917" size={64} />
          <p>Tenés el ranking escondido. Igual podés jugar todo: los juegos siguen andando.</p>
          <p className="muted">Días que jugaron los dos: <b>{together}</b></p>
          <button className="btn ghost" onClick={toggle}><Eye size={15} /> Mostrar el ranking</button>
        </div>
      </div>
    )
  return (
    <div className="stack-l">
      <Segmented value={p} onChange={setP} options={PERIODS} />
      <div className="rank-duo">
        {(['a', 'b'] as Who[]).map((w) => (
          <motion.div key={w + p} className={`card rank-card ${lead === w ? 'lead' : ''}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            {lead === w && <span className="rank-crown"><Art img="crown" size={30} /></span>}
            <Art lottie={P[w].animal} size={58} play="still" />
            <b>{w === me ? `${P[w].name} (vos)` : P[w].name}</b>
            <span className="display rank-pts">{t[w]}</span>
            <span className="small muted">puntos</span>
          </motion.div>
        ))}
      </div>
      <div className="rank-row">
        <div className="card rank-mini"><span className="display">{teamPts}</span><span className="small muted">puntos de equipo (coincidir y cooperar)</span></div>
        <div className="card rank-mini"><span className="display">{together}</span><span className="small muted">días que jugaron los dos</span></div>
      </div>
      {cup && (
        <div className="card row gap-m rank-cup">
          <Art img="crown" size={46} />
          <div><p className="eyebrow">Copa de {cup.month}</p><b>{cup.winner ? title(cup.winner, cup.month) : `Empate en ${cup.month}`}</b><p className="small muted">{P.a.name} {cup.t.a} · {P.b.name} {cup.t.b}</p></div>
        </div>
      )}
      <div className="card stack-s">
        <p className="eyebrow">Desafío de la semana</p>
        <b>{GAME_NAMES[wk]}</b>
        <p className="small muted">Quien sume más en este juego hasta el domingo elige la peli del finde. Van {P.a.name} {wkPts.a} · {P.b.name} {wkPts.b}.</p>
        <Bet />
      </div>
      {byGame.length > 0 && (
        <section className="stack-s">
          <h3 className="section-t">Juego por juego</h3>
          {byGame.map(([g, r]) => (
            <div key={g} className="bucket-item small"><span className="grow">{GAME_NAMES[g]}</span><span>{P.a.name} <b>{r.a}</b></span><span>{P.b.name} <b>{r.b}</b></span></div>
          ))}
        </section>
      )}
      {duels.length > 0 && (
        <section className="stack-s">
          <h3 className="section-t">Cara a cara</h3>
          <p className="small">Partidas ganadas: {P.a.name} <b>{duels.filter((d) => d.who === 'a').length}</b> · {P.b.name} <b>{duels.filter((d) => d.who === 'b').length}</b></p>
        </section>
      )}
      <section className="stack-s">
        <h3 className="section-t">Medallas</h3>
        <div className="medals">
          {medals.map((m) => (
            <div key={m.id} className={`medal ${m.a || m.b ? 'on' : ''}`}>
              <span className="medal-ico">{m.ico}</span>
              <b className="small">{m.name}</b>
              <span className="small muted">{m.a && m.b ? 'Los dos' : m.a ? P.a.name : m.b ? P.b.name : 'Todavía nadie'}</span>
            </div>
          ))}
        </div>
      </section>
      <div className="row between wrap gap-s">
        <p className="small muted">Acá no se pierde nada: no hay rachas ni castigos. Lo que importa es jugar juntos.</p>
        <button className="btn ghost small" onClick={toggle}><EyeOff size={14} /> Esconder el ranking para mí</button>
      </div>
    </div>
  )
}

function lastMonthCup(evs: Ev[]) {
  const now = new Date()
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const key = dayKey(prev).slice(0, 7)
  const t = { a: 0, b: 0 }
  for (const e of evs) if (e.day.slice(0, 7) === key) t[e.who] += e.pts
  if (!t.a && !t.b) return null
  return { month: MONTHS[prev.getMonth()], winner: t.a === t.b ? null : ((t.a > t.b ? 'a' : 'b') as Who), t }
}

function useMedals(evs: Ev[]) {
  const words = useItems<{ official: boolean; solved?: boolean; guesses: string[] }>('wordle')
  const has = (w: Who, f: (e: Ev) => boolean, n = 1) => evs.filter((e) => e.who === w && f(e)).length >= n
  const list = [
    { id: 'pd1', ico: '🔤', name: 'Primera palabra del día', test: (w: Who) => has(w, (e) => e.game === 'palabra') },
    { id: 'pd2', ico: '⚡', name: 'Palabra en 2 intentos', test: (w: Who) => words.some((x) => x.author === w && x.data.official && x.data.solved && x.data.guesses.length <= 2) },
    { id: 'tv10', ico: '🧠', name: '10 trivias bien', test: (w: Who) => has(w, (e) => e.game === 'trivia', 10) },
    { id: 'adv', ico: '🃏', name: 'Carta adivinada con una pista', test: (w: Who) => has(w, (e) => e.game === 'adivina' && e.pts >= 4) },
    { id: 'ttt', ico: '⭕', name: 'Primera victoria en ta-te-tí', test: (w: Who) => has(w, (e) => e.game === 'tateti' && e.duel === true) },
    { id: 'flor', ico: '🌸', name: 'Flor completa', test: (w: Who) => has(w, (e) => e.game === 'flor' && e.pts === 6) },
    { id: 'p100', ico: '🏆', name: '100 puntos', test: (w: Who) => evs.filter((e) => e.who === w).reduce((s, e) => s + e.pts, 0) >= 100 },
  ]
  return list.map((m) => ({ ...m, a: m.test('a'), b: m.test('b') }))
}

/** Apuesta simbólica de la semana: cada uno propone qué se juega. */
function Bet() {
  const { add, update, me } = useStore()
  const { name } = usePeople()
  const wk = dayKey(weekStart())
  const bets = useItems<{ week: string; text: string }>('bet').filter((b) => b.data.week === wk)
  const mine = bets.find((b) => b.author === me)
  const [text, setText] = useState('')
  return (
    <div className="stack-s">
      {bets.map((b) => <p key={b.id} className="small">🎲 {name(b.author)}: “{b.data.text}”</p>)}
      <form className="row gap-s" onSubmit={async (e) => { e.preventDefault(); if (!text.trim()) return; if (mine) await update(mine.id, { ...mine.data, text: text.trim() }); else await add('bet', { week: wk, text: text.trim() }); setText('') }}>
        <input className="input grow" placeholder={mine ? 'Cambiar tu apuesta' : 'Apuesta simbólica: “el que pierde manda un audio cantando”'} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn ghost small" disabled={!text.trim()}>{mine ? 'Cambiar' : 'Apostar'}</button>
      </form>
    </div>
  )
}
