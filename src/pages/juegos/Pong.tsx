import { useEffect, useRef, useState } from 'react'
import { backend, type Live } from '../../lib/backend'
import type { Who } from '../../lib/config'
import { useItems, usePeople, useStore } from '../../lib/store'
import type { Match } from './match'

/**
 * Pong en vivo: los dos entran a la vez. Shil ('a') hace de "anfitriona" y mueve la pelota;
 * el otro manda solo su paleta. Nada se guarda mientras juegan, solo el resultado al final.
 * Si el otro no está, se practica contra la compu (no suma).
 */
const W = 300, H = 420, PW = 64, PH = 10, R = 7, GOAL = 5
type S = { bx: number; by: number; vx: number; vy: number; pa: number; pb: number; sa: number; sb: number }
const fresh = (toward: 1 | -1, sa = 0, sb = 0): S => ({ bx: W / 2, by: H / 2, vx: (Math.random() - 0.5) * 3, vy: 3.4 * toward, pa: W / 2, pb: W / 2, sa, sb })

export function Pong() {
  const { me, add } = useStore()
  const { P, other } = usePeople()
  const history = useItems<Match>('match').filter((m) => m.data.game === 'pong' && (m.data.winner === 'a' || m.data.winner === 'b'))
  const cv = useRef<HTMLCanvasElement>(null)
  const st = useRef<S>(fresh(1))
  const mine = useRef(W / 2)
  const live = useRef<Live | null>(null)
  const seen = useRef(0)
  const [here, setHere] = useState(false)
  const [mode, setMode] = useState<'idle' | 'vivo' | 'compu'>('idle')
  const [score, setScore] = useState({ sa: 0, sb: 0 })
  const [end, setEnd] = useState<Who | 'compu' | null>(null)
  const host = me === 'a'
  const modeRef = useRef(mode); modeRef.current = mode

  // Canal: "estoy", paletas y estado de la pelota
  useEffect(() => {
    const ch = backend.live('pong', (m) => {
      if (m.t === 'hola') { seen.current = Date.now(); if (m.ask) ch.send({ t: 'hola' }) }
      if (m.t === 'start') { st.current = fresh(1); setEnd(null); setScore({ sa: 0, sb: 0 }); setMode('vivo') }
      if (m.t === 'pad') { seen.current = Date.now(); if (host) st.current.pb = m.x; else st.current.pa = m.x }
      if (m.t === 's' && !host) { seen.current = Date.now(); const pb = st.current.pb; st.current = { ...m.s, pb }; setScore((p) => (p.sa !== m.s.sa || p.sb !== m.s.sb ? { sa: m.s.sa, sb: m.s.sb } : p)) }
      if (m.t === 'fin') { setEnd(m.w); setMode('idle') }
      if (m.t === 'chau') seen.current = 0
    })
    live.current = ch
    ch.send({ t: 'hola', ask: true })
    const ping = setInterval(() => { ch.send({ t: 'hola' }); setHere(Date.now() - seen.current < 6000) }, 2500)
    const watch = setInterval(() => setHere(Date.now() - seen.current < 6000), 800)
    return () => { ch.send({ t: 'chau' }); clearInterval(ping); clearInterval(watch); ch.close() }
  }, [host])

  // Bucle de juego y dibujo
  useEffect(() => {
    if (mode === 'idle') return
    const c = cv.current!
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = W * dpr; c.height = H * dpr
    const ctx = c.getContext('2d')!
    ctx.scale(dpr, dpr)
    const css = getComputedStyle(document.documentElement)
    const ink = css.getPropertyValue('--ink').trim() || '#3b3340'
    const colA = mode === 'compu' ? P[me].color : P.a.color, colB = mode === 'compu' ? '#b9b1a8' : P.b.color
    let raf = 0, last = performance.now(), sent = 0
    const sim = mode === 'compu' || host
    const side: Who = mode === 'compu' ? 'a' : me // contra la compu siempre jugás abajo
    const flip = side === 'b' // cada uno se ve abajo
    const step = (dt: number) => {
      const s = st.current
      if (mode === 'compu') s.pb += Math.max(-3.2, Math.min(3.2, s.bx - s.pb)) * dt
      s.bx += s.vx * dt; s.by += s.vy * dt
      if (s.bx < R) { s.bx = R; s.vx *= -1 }
      if (s.bx > W - R) { s.bx = W - R; s.vx *= -1 }
      // a abajo, b arriba
      if (s.vy > 0 && s.by > H - 22 - R && s.by < H - 10 && Math.abs(s.bx - s.pa) < PW / 2 + R) { s.vy = -Math.min(9, Math.abs(s.vy) * 1.06); s.vx += (s.bx - s.pa) / 12 }
      if (s.vy < 0 && s.by < 22 + R && s.by > 10 && Math.abs(s.bx - s.pb) < PW / 2 + R) { s.vy = Math.min(9, Math.abs(s.vy) * 1.06); s.vx += (s.bx - s.pb) / 12 }
      let goal = false
      if (s.by > H + R) { goal = true; st.current = { ...fresh(1, s.sa, s.sb + 1), pa: s.pa, pb: s.pb } }
      if (s.by < -R) { goal = true; st.current = { ...fresh(-1, s.sa + 1, s.sb), pa: s.pa, pb: s.pb } }
      const n = st.current
      if (goal) setScore({ sa: n.sa, sb: n.sb })
      if (n.sa >= GOAL || n.sb >= GOAL) {
        const w: Who = n.sa >= GOAL ? 'a' : 'b'
        if (mode === 'vivo') {
          live.current?.send({ t: 's', s: n }); live.current?.send({ t: 'fin', w })
          add<Match>('match', { game: 'pong', state: { sa: n.sa, sb: n.sb }, turn: 'a', starter: 'a', winner: w, pts: 3 })
          setEnd(w)
        } else setEnd(w === 'a' ? me : 'compu')
        setMode('idle')
        return false
      }
      return true
    }
    const draw = () => {
      const s = st.current
      const y = (v: number) => (flip ? H - v : v)
      ctx.clearRect(0, 0, W, H)
      ctx.strokeStyle = ink + '22'; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke(); ctx.setLineDash([])
      ctx.fillStyle = colA; ctx.beginPath(); ctx.roundRect(s.pa - PW / 2, y(H - 16) - PH / 2, PW, PH, 5); ctx.fill()
      ctx.fillStyle = colB; ctx.beginPath(); ctx.roundRect(s.pb - PW / 2, y(16) - PH / 2, PW, PH, 5); ctx.fill()
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(s.bx, y(s.by), R, 0, Math.PI * 2); ctx.fill()
    }
    const loop = (t: number) => {
      const dt = Math.min(3, (t - last) / 16.67); last = t
      const s = st.current
      if (side === 'a') s.pa = mine.current; else s.pb = mine.current
      if (sim) { if (!step(dt)) { draw(); return } }
      else { s.bx += s.vx * dt; s.by += s.vy * dt } // el otro solo adelanta la pelota hasta el próximo dato
      if (mode === 'vivo' && t - sent > 50) {
        sent = t
        if (host) live.current?.send({ t: 's', s: st.current })
        else live.current?.send({ t: 'pad', x: mine.current })
      }
      draw()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [mode]) // eslint-disable-line react-hooks/exhaustive-deps

  // Controles: dedo o mouse sobre la cancha, y flechas
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (modeRef.current === 'idle') return
      if (e.key === 'ArrowLeft') mine.current = Math.max(PW / 2, mine.current - 22)
      if (e.key === 'ArrowRight') mine.current = Math.min(W - PW / 2, mine.current + 22)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  const point = (e: React.PointerEvent) => {
    const r = cv.current!.getBoundingClientRect()
    mine.current = Math.max(PW / 2, Math.min(W - PW / 2, ((e.clientX - r.left) / r.width) * W))
  }

  const go = (m: 'vivo' | 'compu') => {
    st.current = fresh(1); mine.current = W / 2; setScore({ sa: 0, sb: 0 }); setEnd(null)
    if (m === 'vivo') live.current?.send({ t: 'start' })
    setMode(m)
  }
  const wins = (w: Who) => history.filter((h) => h.data.winner === w).length
  const bottom = mode === 'compu' || me === 'a'
  const myScore = bottom ? score.sa : score.sb, theirScore = bottom ? score.sb : score.sa

  return (
    <div className="stack-m pong">
      <div className="row between wrap gap-s">
        <p className="muted small">{history.length ? `${P[me].name} ${wins(me)} · ${P[other].name} ${wins(other)}` : 'En vivo: tienen que estar los dos en esta pantalla.'}</p>
        <span className={`tag ${here ? 'on' : ''}`}>{here ? `${P[other].name} está acá` : `${P[other].name} no está ahora`}</span>
      </div>
      {mode === 'idle' ? (
        <div className="card stack-s center">
          {end && <p className="eyebrow">{end === me ? '¡Ganaste!' : end === 'compu' ? 'Ganó la compu, ¡otra!' : `Ganó ${P[end].name}`}</p>}
          <p>Primero a {GOAL}. Movés tu paleta con el dedo (o las flechas).</p>
          <div className="row gap-s wrap" style={{ justifyContent: 'center' }}>
            {(host ? here : false) && <button className="btn primary" onClick={() => go('vivo')}>Jugar con {P[other].name}</button>}
            {!host && here && <p className="small muted">Cuando {P[other].name} arranque, empieza solo.</p>}
            <button className="btn ghost" onClick={() => go('compu')}>Practicar contra la compu</button>
          </div>
          {!here && <p className="small muted">Avisale que entre a Juegos → Pong y arrancan.</p>}
        </div>
      ) : (
        <>
          <div className="row between"><b>{mode === 'compu' ? 'Compu' : P[other].name} {theirScore}</b><span className="muted small">{mode === 'compu' ? 'Práctica, no suma' : 'En vivo'}</span><b>{P[me].name} {myScore}</b></div>
          <canvas ref={cv} className="pong-cv" style={{ touchAction: 'none' }} onPointerDown={point} onPointerMove={point} />
          <button className="btn ghost small center-x" style={{ alignSelf: 'center' }} onClick={() => setMode('idle')}>Salir</button>
        </>
      )}
    </div>
  )
}
