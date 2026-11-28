import { AnimatePresence, motion } from 'motion/react'
import { Pause, Play, Shuffle, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ambient, useAmbient } from '../../lib/ambient'
import { useCalmMotion } from '../../lib/motion'
import { Art } from '../Art'

/* ---------- Frasco de calma: brillitos que se agitan con el dedo y bajan despacio ---------- */
const GLITTER = ['#f6c6d0', '#cdb8f0', '#a9d6e5', '#f7dba7', '#ffffff', '#b8e0c8', '#f2a7a0']
type Speck = { x: number; y: number; vx: number; vy: number; r: number; c: string; rest: number; tw: number }
export function Jar() {
  const cv = useRef<HTMLCanvasElement>(null)
  const specks = useRef<Speck[]>([])
  const last = useRef<{ x: number; y: number } | null>(null)
  const calm = useCalmMotion()
  useEffect(() => {
    const c = cv.current!
    const ctx = c.getContext('2d')!
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = c.clientWidth, H = c.clientHeight
    c.width = W * dpr; c.height = H * dpr
    ctx.scale(dpr, dpr)
    specks.current = Array.from({ length: 420 }, () => ({
      x: 20 + Math.random() * (W - 40), y: 30 + Math.random() * (H - 60),
      vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2,
      r: 0.8 + Math.random() * 2.2, c: GLITTER[(Math.random() * GLITTER.length) | 0],
      rest: Math.random() * 46, tw: Math.random() * 6,
    }))
    let raf = 0
    const tick = (t: number) => {
      ctx.clearRect(0, 0, W, H)
      for (const s of specks.current) {
        // agua espesa: todo frena y cae muy de a poco
        s.vy += 0.006
        s.vx *= 0.986; s.vy *= 0.986
        s.x += s.vx; s.y += s.vy
        const floor = H - 14 - s.rest
        if (s.y > floor) { s.y = floor; s.vy *= -0.1; s.vx *= 0.6 }
        if (s.y < 10) { s.y = 10; s.vy = Math.abs(s.vy) }
        if (s.x < 12) { s.x = 12; s.vx = Math.abs(s.vx) }
        if (s.x > W - 12) { s.x = W - 12; s.vx = -Math.abs(s.vx) }
        const a = 0.55 + 0.45 * Math.sin(t / 600 + s.tw)
        ctx.globalAlpha = a
        ctx.fillStyle = s.c
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill()
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  const stir = (x: number, y: number, dx: number, dy: number) => {
    const k = calm ? 0.25 : 0.45
    for (const s of specks.current) {
      const d = Math.hypot(s.x - x, s.y - y)
      if (d < 90) { const f = (1 - d / 90) * k; s.vx += dx * f + (Math.random() - 0.5); s.vy += dy * f + (Math.random() - 0.5) }
    }
  }
  const shake = () => {
    for (const s of specks.current) { s.vx += (Math.random() - 0.5) * 9; s.vy -= Math.random() * 7 }
    ambient.chime(440, 0.04)
  }
  const pos = (e: React.PointerEvent) => { const r = cv.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  return (
    <div className="game-wrap center-x">
      <div className="jar">
        <i className="jar-lid" />
        <canvas
          ref={cv}
          className="jar-glass"
          onPointerDown={(e) => { last.current = pos(e); (e.target as Element).setPointerCapture(e.pointerId) }}
          onPointerMove={(e) => { if (!last.current) return; const p = pos(e); stir(p.x, p.y, p.x - last.current.x, p.y - last.current.y); last.current = p }}
          onPointerUp={() => (last.current = null)}
          onPointerCancel={() => (last.current = null)}
        />
      </div>
      <button className="btn ghost" onClick={shake}>Agitar el frasco</button>
      <p className="small muted center">Revolvé con el dedo y mirá cómo los brillitos bajan despacio. Cuando se asientan, vos también.</p>
    </div>
  )
}

/* ---------- Lluvia en la ventana: vidrio empañado que se limpia con el dedo ---------- */
export function RainWindow() {
  const fog = useRef<HTMLCanvasElement>(null)
  const drops = useRef<HTMLCanvasElement>(null)
  const a = useAmbient()
  const calm = useCalmMotion()
  const raining = (a.vols.lluvia ?? 0) > 0
  useEffect(() => {
    const f = fog.current!, d = drops.current!
    const fc = f.getContext('2d')!, dc = d.getContext('2d')!
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = f.clientWidth, H = f.clientHeight
    for (const c of [f, d]) { c.width = W * dpr; c.height = H * dpr }
    fc.scale(dpr, dpr); dc.scale(dpr, dpr)
    fc.fillStyle = 'rgba(214, 222, 232, .78)'
    fc.fillRect(0, 0, W, H)
    type D = { x: number; y: number; r: number; v: number; still: number }
    const list: D[] = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 1.5 + Math.random() * 3.5, v: 0, still: Math.random() * 300 }))
    let raf = 0, n = 0
    const tick = () => {
      n++
      // el vidrio se vuelve a empañar muy de a poco
      if (n % 20 === 0) { fc.globalCompositeOperation = 'source-over'; fc.fillStyle = 'rgba(214, 222, 232, .025)'; fc.fillRect(0, 0, W, H) }
      dc.clearRect(0, 0, W, H)
      for (const p of list) {
        if (p.still > 0) p.still -= 1
        else { p.v = Math.min(p.v + 0.02 * p.r, (calm ? 0.8 : 1.6) * p.r); p.y += p.v; p.x += (Math.random() - 0.5) * 0.4 }
        if (p.v > 0.5) {
          // la gota que baja deja un caminito limpio
          fc.globalCompositeOperation = 'destination-out'
          fc.beginPath(); fc.arc(p.x, p.y, p.r * 0.8, 0, Math.PI * 2); fc.fill()
        }
        if (p.y > H + 10) { p.y = -10 - Math.random() * 40; p.x = Math.random() * W; p.v = 0; p.still = Math.random() * 400; p.r = 1.5 + Math.random() * 3.5 }
        const g = dc.createRadialGradient(p.x - p.r / 3, p.y - p.r / 3, 0, p.x, p.y, p.r)
        g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(170,190,210,.35)')
        dc.fillStyle = g
        dc.beginPath(); dc.ellipse(p.x, p.y, p.r * 0.85, p.r * (p.v > 0.5 ? 1.25 : 1), 0, 0, Math.PI * 2); dc.fill()
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [calm])
  const wipe = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.buttons === 0) return
    const c = fog.current!, r = c.getBoundingClientRect()
    const ctx = c.getContext('2d')!
    ctx.globalCompositeOperation = 'destination-out'
    const g = ctx.createRadialGradient(e.clientX - r.left, e.clientY - r.top, 0, e.clientX - r.left, e.clientY - r.top, 26)
    g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.beginPath(); ctx.arc(e.clientX - r.left, e.clientY - r.top, 26, 0, Math.PI * 2); ctx.fill()
  }
  return (
    <div className="game-wrap">
      <div className="rainwin">
        <div className="rainwin-out"><i className="rw-hill h1" /><i className="rw-hill h2" /><i className="rw-light l1" /><i className="rw-light l2" /><i className="rw-light l3" /></div>
        <canvas ref={fog} className="rainwin-fog" onPointerDown={wipe} onPointerMove={wipe} />
        <canvas ref={drops} className="rainwin-drops" />
        <i className="rainwin-frame" />
      </div>
      <div className="row gap-s wrap center-x">
        <button className="btn ghost" onClick={() => ambient.set('lluvia', raining ? 0 : 0.6)}>{raining ? <><VolumeX size={15} /> Sin sonido</> : <><Volume2 size={15} /> Con sonido de lluvia</>}</button>
      </div>
      <p className="small muted center">Pasá el dedo por el vidrio empañado. Mirá las gotas bajar. No hay apuro.</p>
    </div>
  )
}

/* ---------- Soltar el cuerpo: un recorrido lento de la cabeza a los pies ---------- */
const BODY = [
  { t: 'Aflojá la frente y el entrecejo.', y: 14 },
  { t: 'Destrabá la mandíbula. Que los dientes no se toquen.', y: 21 },
  { t: 'Bajá los hombros, lejos de las orejas.', y: 31 },
  { t: 'Dejá que los brazos pesen.', y: 42 },
  { t: 'Abrí las manos, despacito.', y: 55 },
  { t: 'Dejá que la panza se infle cuando entra el aire.', y: 48 },
  { t: 'Sentí el peso de las piernas.', y: 72 },
  { t: 'Los pies apoyados. Acá estás.', y: 92 },
]
export function BodyScan() {
  const [i, setI] = useState(0)
  const [on, setOn] = useState(true)
  const done = i >= BODY.length
  useEffect(() => {
    if (!on || done) return
    const t = setTimeout(() => setI((x) => x + 1), 13000)
    return () => clearTimeout(t)
  }, [on, i, done])
  const cur = BODY[Math.min(i, BODY.length - 1)]
  return (
    <div className="card body-scan">
      <svg viewBox="0 0 100 100" className="body-fig" aria-hidden>
        <defs><radialGradient id="bs-glow"><stop offset="0" stopColor="#ffd9a8" stopOpacity=".95" /><stop offset="1" stopColor="#ffd9a8" stopOpacity="0" /></radialGradient></defs>
        <g fill="var(--sage-soft)" stroke="var(--sage)" strokeWidth=".6">
          <circle cx="50" cy="15" r="8" />
          <path d="M37 27 Q50 23 63 27 L66 58 Q50 62 34 58 Z" />
          <path d="M37 28 L28 52 L31 53 L39 35 Z" /><path d="M63 28 L72 52 L69 53 L61 35 Z" />
          <path d="M38 58 L40 95 L47 95 L49 62 Z" /><path d="M62 58 L60 95 L53 95 L51 62 Z" />
        </g>
        <motion.circle cx="50" r="16" fill="url(#bs-glow)" animate={{ cy: done ? 50 : cur.y, r: done ? 46 : 16 }} transition={{ duration: 2.4, ease: 'easeInOut' }} />
      </svg>
      <div className="stack-m center">
        <AnimatePresence mode="wait">
          <motion.p key={i} className="display body-line" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2 }}>
            {done ? 'Todo tu cuerpo, un poquito más suelto.' : cur.t}
          </motion.p>
        </AnimatePresence>
        {!done ? (
          <div className="row gap-s center-x">
            <button className="btn ghost small" onClick={() => setOn(!on)}>{on ? <><Pause size={14} /> Quedarme acá</> : <><Play size={14} /> Seguir solo</>}</button>
            <button className="btn primary small" onClick={() => setI(i + 1)}>Siguiente</button>
          </div>
        ) : (
          <button className="btn ghost small" onClick={() => setI(0)}>Otra vez</button>
        )}
        <p className="small muted">Respirá normal. Si la cabeza se va, la traés de vuelta sin retarte.</p>
      </div>
    </div>
  )
}

/* ---------- Ayudas rápidas para cuando la intensidad está muy alta ---------- */
const HELPS = [
  { t: 'Agua fría', d: 'Mojate la cara o las muñecas con agua bien fría. El cuerpo baja un cambio solo.', art: { lottie: '1f4a7' } },
  { t: 'Apretar y soltar', d: 'Apretá fuerte los puños cinco segundos. Soltá y sentí cómo se aflojan.', art: { lottie: '1f4aa' } },
  { t: 'Algo frío en la mano', d: 'Un hielo, una lata fría, una cuchara de la heladera. Concentrate en el frío.', art: { lottie: '2744' } },
  { t: 'Sacudirse', d: 'Sacudí las manos, los brazos, los hombros, como un perrito mojado. Un minuto.', art: { lottie: '1f43e' } },
  { t: 'Exhalar largo', d: 'Soltá el aire el doble de lento de lo que lo tomás. Tres veces.', art: { img: 'wind_face' } },
  { t: 'Los pies en el piso', d: 'Apoyá bien los pies. Sentí el suelo. Te sostiene.', art: { img: 'herb' } },
  { t: 'Decir dónde estás', d: 'En voz alta: dónde estás, qué día es, qué tenés cerca.', art: { lottie: '1f440' } },
  { t: 'Algo calentito', d: 'Un té, un mate o agua tibia, tomado despacio, sintiendo el calor en las manos.', art: { img: 'hot_beverage' } },
  { t: 'Un abrazo tuyo', d: 'Una mano en el pecho y otra en la panza. Apretá un poquito. Quedate así.', art: { lottie: '1f917' } },
  { t: 'Mirar lejos', d: 'Buscá por la ventana lo más lejano que veas y miralo un rato.', art: { img: 'deciduous_tree' } },
]
export function QuickHelp() {
  const [i, setI] = useState(() => Math.floor(Math.random() * HELPS.length))
  const h = HELPS[i % HELPS.length]
  return (
    <div className="stack-m">
      <AnimatePresence mode="wait">
        <motion.div key={i} className="card help-card center stack-m" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
          <Art {...h.art} size={76} />
          <h2 className="display">{h.t}</h2>
          <p className="help-d">{h.d}</p>
        </motion.div>
      </AnimatePresence>
      <div className="row gap-s center-x"><button className="btn ghost" onClick={() => setI(i + 1)}><Shuffle size={15} /> Otra idea</button></div>
      <p className="small muted center">Son cosas del cuerpo, cortitas. Con una alcanza.</p>
    </div>
  )
}

/* ---------- Contar hacia atrás con colores ---------- */
const COUNT_COLORS = ['#f4a78f', '#f5b98e', '#f2cf91', '#cfd89a', '#a8d4b0', '#93cbc6', '#92b8dc', '#a3a6e0', '#b49bd8', '#8e86b8']
export function ColorCount() {
  const [n, setN] = useState(10)
  const [auto, setAuto] = useState(false)
  useEffect(() => {
    if (!auto || n <= 0) return
    const t = setTimeout(() => setN((x) => x - 1), 5000)
    return () => clearTimeout(t)
  }, [auto, n])
  const color = COUNT_COLORS[Math.max(0, 10 - n)] ?? COUNT_COLORS[9]
  return (
    <div className="count-wrap" style={{ ['--cc' as string]: color }}>
      <div className="count-orb">
        <AnimatePresence mode="wait">
          <motion.span key={n} className="display" initial={{ opacity: 0, scale: 1.2 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ duration: 1.4 }}>
            {n > 0 ? n : '·'}
          </motion.span>
        </AnimatePresence>
      </div>
      <p className="center">{n > 0 ? 'Con cada número, soltá el aire despacio.' : 'Acá estás. Un poquito más en calma.'}</p>
      <div className="row gap-s center-x">
        {n > 0 ? (
          <>
            <button className="btn primary" onClick={() => setN(n - 1)}>Siguiente</button>
            <button className="btn ghost" onClick={() => setAuto(!auto)}>{auto ? 'Pasar a mano' : 'Que pase solo'}</button>
          </>
        ) : <button className="btn ghost" onClick={() => { setN(10); setAuto(false) }}>Otra vez</button>}
      </div>
    </div>
  )
}

/** Burbuja chiquita para respirar en cualquier lado (la puerta "No estoy bien"). */
export function MiniBreath() {
  const [inhale, setInhale] = useState(true)
  useEffect(() => {
    const t = setTimeout(() => setInhale(!inhale), inhale ? 4000 : 6000)
    return () => clearTimeout(t)
  }, [inhale])
  const label = useMemo(() => (inhale ? 'Inhalá' : 'Soltá despacio'), [inhale])
  return (
    <div className="mini-breath">
      <motion.i animate={{ scale: inhale ? 1 : 0.6 }} transition={{ duration: inhale ? 4 : 6, ease: 'easeInOut' }} />
      <span>{label}</span>
    </div>
  )
}
