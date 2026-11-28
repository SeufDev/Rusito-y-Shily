import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { dayKey, hash } from '../lib/dates'
import { isLate, lateNight, NUDGES, season, useSouth, type Reminders } from '../lib/hogar'
import { useCalmMotion, useRefuge } from '../lib/motion'
import { useItems, useStore } from '../lib/store'
import type { Who } from '../lib/config'
import { Art } from './Art'
import '../styles/hogar.css'

/**
 * Lo que hace que la web se sienta casa sin que nadie lo pida:
 * la estación (en el hemisferio de ella), la noche de verdad y los recordatorios que cada uno elige.
 */
export function HogarFx() {
  const south = useSouth()
  const calm = useCalmMotion()
  const lateOk = lateNight.use()
  const [now, setNow] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60_000); return () => clearInterval(t) }, [])
  const s = season(now, south)
  const late = lateOk && isLate(now)
  useEffect(() => { document.documentElement.dataset.season = s }, [s])
  useEffect(() => { document.documentElement.dataset.late = late ? '1' : '0' }, [late])
  const bits = useMemo(() => Array.from({ length: 9 }, (_, i) => ({ x: hash('sx' + i) * 100, d: 14 + hash('sd' + i) * 16, delay: -hash('sl' + i) * 30, size: 0.7 + hash('ss' + i) * 0.6, sway: 20 + hash('sw' + i) * 40 })), [])
  return (
    <>
      {!calm && !late && s !== 'verano' && (
        <div className={`season-fx season-${s}`} aria-hidden>
          {bits.map((b, i) => (
            <i key={i} style={{ backgroundImage: s === 'otono' ? `url(${import.meta.env.BASE_URL}fluent/fallen_leaf.png)` : undefined, left: `${b.x}%`, animationDuration: `${b.d}s`, animationDelay: `${b.delay}s`, ['--sz' as string]: b.size, ['--sway' as string]: `${b.sway}px` }} />
          ))}
        </div>
      )}
      <Nudges paused={late} />
    </>
  )
}

/** Recordatorios amables: aparecen abajo, se cierran con un toque y no insisten. */
function Nudges({ paused }: { paused: boolean }) {
  const { me } = useStore()
  const refuge = useRefuge()
  const profiles = useItems<{ who: Who; reminders?: Reminders; space?: string }>('profile')
  const mine = profiles.find((p) => p.data.who === me)?.data
  const rem = mine?.reminders
  const [show, setShow] = useState<(typeof NUDGES)[number] | null>(null)
  useEffect(() => {
    if (!rem?.ids.length || paused || refuge) return
    const KEY = 'nl-nudge-last'
    const check = () => {
      if (document.hidden) return
      let last = 0
      try { last = +(localStorage.getItem(KEY) || 0) } catch { /* */ }
      if (!last) { try { localStorage.setItem(KEY, String(Date.now())) } catch { /* */ } return }
      if (Date.now() - last < rem.every * 60_000) return
      try { localStorage.setItem(KEY, String(Date.now())) } catch { /* */ }
      const pool = NUDGES.filter((n) => rem.ids.includes(n.id))
      setShow(pool[Math.floor(Math.random() * pool.length)] ?? null)
    }
    check()
    const t = setInterval(check, 60_000)
    return () => clearInterval(t)
  }, [rem?.ids.join(), rem?.every, paused, refuge]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!show) return; const t = setTimeout(() => setShow(null), 25_000); return () => clearTimeout(t) }, [show])
  return (
    <AnimatePresence>
      {show && (
        <motion.div className="nudge" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} role="status">
          <Art {...show.art} size={34} />
          <span className="grow">{show.line}</span>
          <button className="btn ghost small" onClick={() => setShow(null)}>Gracias</button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Hoy pidió espacio (lo guarda su perfil con la fecha de hoy). */
export function useSpace() {
  const { me, other, update } = useStore()
  const profiles = useItems<{ who: Who; space?: string }>('profile')
  const mine = profiles.find((p) => p.data.who === me)
  const theirs = profiles.find((p) => p.data.who === other)
  const today = dayKey()
  return {
    mine: mine?.data.space === today,
    theirs: theirs?.data.space === today,
    set: (on: boolean) => mine && update(mine.id, { ...mine.data, space: on ? today : undefined }),
  }
}
