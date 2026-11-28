import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Pause, Play, Plus, Shuffle } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Art } from '../components/Art'
import { Empty, Modal, useToast } from '../components/ui'
import type { Who } from '../lib/config'
import { useItems, usePeople, useStore } from '../lib/store'
import { Pond } from '../components/calm/Pond'
import { Sand } from '../components/calm/Sand'
import { Lanterns } from '../components/calm/Lanterns'
import { CHANNELS, Sounds } from '../components/calm/Sounds'
import { useAmbient } from '../lib/ambient'
import { useGame } from '../lib/game'
import { petById } from '../lib/content'
import { dayPart, hash } from '../lib/dates'
import { useRefuge, setRefuge } from '../lib/motion'
import { BodyScan, ColorCount, Jar, QuickHelp, RainWindow } from '../components/refugio/Calmarme'
import { Clouds, Draw, Leaves, Mandala, Truths, WorryBox } from '../components/refugio/Soltar'
import { GoodThing, Knit, MoodColors, RefugeMusic, SafePlace, SoftQuestions } from '../components/refugio/Fluir'
import { Accompany, OpenWhen, Voices } from '../components/refugio/Compania'
import { DayPlan, HelpLines } from '../components/refugio/Plan'
import '../styles/calm.css'
import '../styles/refugio.css'

const PATTERNS = {
  suave: { label: 'Suave', steps: [['Inhalá', 4, 1], ['Sostené', 2, 1], ['Soltá despacio', 6, 0]] },
  cuadrada: { label: 'Cuadrada 4·4·4·4', steps: [['Inhalá', 4, 1], ['Sostené', 4, 1], ['Exhalá', 4, 0], ['Descansá', 4, 0]] },
  '478': { label: '4·7·8', steps: [['Inhalá por la nariz', 4, 1], ['Sostené', 7, 1], ['Soltá por la boca', 8, 0]] },
  suspiro: { label: 'Suspiro doble', steps: [['Inhalá', 2, 0.8], ['Un poquito más', 1, 1], ['Soltá largo', 6, 0]] },
  lento: { label: 'Más lento', steps: [['Entra el aire', 5, 1], ['Sale el aire', 7, 0]] },
} as const
type P = keyof typeof PATTERNS

const KIND_WORDS = [
  'Está bien no estar bien hoy.',
  'No tenés que resolver nada ahora.',
  'Un pensamiento no es una orden.',
  'Ir despacio también es avanzar.',
  'Sos suficiente así, tal cual.',
  'Este momento va a pasar.',
  'Merecés la misma paciencia que le das a los demás.',
]

type Path = 'calmarme' | 'soltar' | 'fluir' | 'compania' | 'plan'
const PATHS: { id: Path; label: string; sub: string }[] = [
  { id: 'calmarme', label: 'Calmarme', sub: 'Respirar, un sonido y algo para mirar.' },
  { id: 'soltar', label: 'Sacarlo de adentro', sub: 'Escribir, soltar, dibujar.' },
  { id: 'fluir', label: 'Encontrarme', sub: 'Cosas lentas, sin objetivo.' },
  { id: 'compania', label: 'Compañía', sub: 'Lo que te dejaron para este momento.' },
  { id: 'plan', label: 'Mi plan', sub: 'Lo que armaste para un día difícil.' },
]
type Act = { id: string; path: Path; title: string; sub: string; art: { lottie?: string; img?: string }; el: () => ReactNode }
const ACTS: Act[] = [
  { id: 'respirar', path: 'calmarme', title: 'Respirar', sub: 'Una burbuja que crece y se achica con vos.', art: { img: 'wind_face' }, el: () => <Breathe /> },
  { id: 'anclar', path: 'calmarme', title: 'Volver al cuerpo', sub: '5 cosas que ves, 4 que tocás…', art: { img: 'herb' }, el: () => <Ground /> },
  { id: 'frasco', path: 'calmarme', title: 'Frasco de calma', sub: 'Brillitos que se agitan y bajan despacio.', art: { lottie: '1fae7' }, el: () => <Jar /> },
  { id: 'lluvia', path: 'calmarme', title: 'Lluvia en la ventana', sub: 'Un vidrio empañado para limpiar con el dedo.', art: { img: 'umbrella_with_rain_drops' }, el: () => <RainWindow /> },
  { id: 'cuerpo', path: 'calmarme', title: 'Soltar el cuerpo', sub: 'De la frente a los pies, despacito.', art: { lottie: '1f60c' }, el: () => <BodyScan /> },
  { id: 'ayudas', path: 'calmarme', title: 'Ayudas rápidas', sub: 'Cosas del cuerpo para cuando es mucho.', art: { lottie: '1f4a7' }, el: () => <QuickHelp /> },
  { id: 'colores', path: 'calmarme', title: 'Contar con colores', sub: 'Del 10 al 1, cada número un color.', art: { lottie: '1f308' }, el: () => <ColorCount /> },
  { id: 'sonidos', path: 'calmarme', title: 'Sonidos', sub: 'Lluvia, olas, fueguito, grillos…', art: { lottie: '1f327' }, el: () => <Sounds /> },
  { id: 'hojas', path: 'soltar', title: 'Escribir y soltar', sub: 'Las palabras se vuelven hojitas y se van.', art: { lottie: '1f343' }, el: () => <Leaves /> },
  { id: 'farolitos', path: 'soltar', title: 'Farolitos', sub: 'Escribí algo que pesa y soltalo.', art: { img: 'red_paper_lantern' }, el: () => <Lanterns /> },
  { id: 'nube', path: 'soltar', title: 'El pensamiento es una nube', sub: 'Miralo pasar, sin pelearte con él.', art: { lottie: '2601' }, el: () => <Clouds /> },
  { id: 'caja', path: 'soltar', title: 'Caja para después', sub: 'Una preocupación con llave hasta la hora que elijas.', art: { img: 'locked' }, el: () => <WorryBox /> },
  { id: 'dibujar', path: 'soltar', title: 'Dibujar sin pensar', sub: 'Pinceles suaves, sin borrar ni guardar.', art: { img: 'sparkles' }, el: () => <Draw /> },
  { id: 'mandala', path: 'soltar', title: 'Mandalas', sub: 'Pintar tocando, sin tener que terminar.', art: { img: 'lotus' }, el: () => <Mandala /> },
  { id: 'cierto', path: 'soltar', title: 'Lo que sé que es cierto', sub: 'Frases de un día bueno para uno malo.', art: { lottie: '1f31f' }, el: () => <Truths /> },
  { id: 'lugar', path: 'fluir', title: 'Mi lugar seguro', sub: 'Una escena tuya para entrar con los ojos.', art: { img: 'house_with_garden' }, el: () => <SafePlace /> },
  { id: 'estanque', path: 'fluir', title: 'El estanque', sub: 'Kois que nadan tranquilos. Tocá el agua.', art: { lottie: '1f41f' }, el: () => <Pond /> },
  { id: 'arena', path: 'fluir', title: 'Arena zen', sub: 'Rastrillar, dejar piedritas, alisar.', art: { img: 'rock' }, el: () => <Sand /> },
  { id: 'tejer', path: 'fluir', title: 'Tejer despacio', sub: 'Una bufanda que crece punto a punto.', art: { img: 'yarn' }, el: () => <Knit /> },
  { id: 'linda', path: 'fluir', title: 'Una cosa linda de hoy', sub: 'Una línea, y un frasco para releer.', art: { img: 'sunflower' }, el: () => <GoodThing /> },
  { id: 'animo', path: 'fluir', title: 'Mis colores', sub: 'Un color por día, solo para vos.', art: { lottie: '1f4ab' }, el: () => <MoodColors /> },
  { id: 'preguntas', path: 'fluir', title: 'Preguntas suaves', sub: 'Una pregunta amable para escribir.', art: { lottie: '1f4da' }, el: () => <SoftQuestions /> },
  { id: 'musica', path: 'fluir', title: 'Música del refugio', sub: 'Tu lista lenta, aparte.', art: { lottie: '1f3b6' }, el: () => <RefugeMusic /> },
  { id: 'grises', path: 'compania', title: 'Mensajitos para vos', sub: 'Lo que te dejaron para los días grises.', art: { lottie: '1f90d' }, el: () => <Grey /> },
  { id: 'audios', path: 'compania', title: 'Su voz', sub: 'Audios para respirar, dormir o un día feo.', art: { lottie: '1f4ac' }, el: () => <Voices /> },
  { id: 'cartas', path: 'compania', title: 'Cartas “abrir cuando…”', sub: 'Las que te escribieron para este momento.', art: { img: 'love_letter' }, el: () => <OpenWhen /> },
  { id: 'avisar', path: 'compania', title: 'Avisarle que estoy acá', sub: 'Sin explicar nada, si querés.', art: { lottie: '1fac2' }, el: () => <Accompany /> },
  { id: 'plan', path: 'plan', title: 'Mi plan para días difíciles', sub: 'Armado en un día tranquilo, para solo leer.', art: { img: 'books' }, el: () => <DayPlan /> },
]

export default function Calm() {
  const [params, setParams] = useSearchParams()
  const path = (params.get('camino') as Path | null) ?? null
  const act = params.get('act')
  const go = (p: { camino?: string | null; act?: string | null }) => {
    const n = new URLSearchParams()
    const c = p.camino === undefined ? path : p.camino
    if (c) n.set('camino', c)
    if (p.act) n.set('act', p.act)
    setParams(n, { replace: true })
    window.scrollTo({ top: 0 })
  }
  const word = useMemo(() => KIND_WORDS[new Date().getDate() % KIND_WORDS.length], [])
  const cur = ACTS.find((a) => a.id === act)
  const shown = PATHS.filter((p) => !path || p.id === path)
  return (
    <div className="stack-l">
      {!cur && <Nook word={word} />}
      <AnimatePresence mode="wait">
        {!cur ? (
          <motion.div key={'grid' + path} className="stack-l" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="paths">
              <button className={`chip ${!path ? 'on' : ''}`} onClick={() => go({ camino: null })}>Todo</button>
              {PATHS.map((p) => <button key={p.id} className={`chip ${path === p.id ? 'on' : ''}`} onClick={() => go({ camino: p.id })}>{p.label}</button>)}
            </div>
            {shown.map((p) => (
              <section key={p.id} className="stack-m">
                <div><h2 className="section-t">{p.label}</h2><p className="small muted">{p.sub}</p></div>
                <div className="act-grid">
                  {ACTS.filter((a) => a.path === p.id).map((a, i) => (
                    <motion.button key={a.id} className={`act act-${a.id} path-${a.path}`} onClick={() => go({ act: a.id })} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} whileHover={{ y: -3 }}>
                      <Art {...a.art} size={50} play="hover" />
                      <span><b>{a.title}</b><span className="small muted">{a.sub}</span></span>
                    </motion.button>
                  ))}
                </div>
              </section>
            ))}
            <RefugeSwitch />
            <HelpLines />
          </motion.div>
        ) : (
          <motion.div key={cur.id} className="stack-m" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="row gap-s act-head">
              <button className="btn ghost small" onClick={() => go({ act: null })}><ArrowLeft size={15} /> Volver al refugio</button>
              <h2 className="display grow">{cur.title}</h2>
            </div>
            {cur.el()}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function RefugeSwitch() {
  const on = useRefuge()
  return (
    <div className="card row between wrap gap-m refuge-switch">
      <div className="grow">
        <b>Modo refugio para toda la web</b>
        <p className="small muted">Apaga las animaciones, los soniditos y los avisos en todas las secciones. Queda guardado en este dispositivo hasta que lo apagues.</p>
      </div>
      <input type="checkbox" className="switch" checked={on} onChange={(e) => setRefuge(e.target.checked)} aria-label="Modo refugio" />
    </div>
  )
}

/** El rinconcito: una ventana (con lluvia si suena lluvia), una velita, un té que humea y algún animalito durmiendo. */
function Nook({ word }: { word: string }) {
  const a = useAmbient()
  const { pets } = useGame()
  const part = dayPart()
  const rain = (a.vols.lluvia ?? 0) > 0
  const fire = (a.vols.fuego ?? 0) > 0
  const pet = pets[0]
  const drops = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ x: hash('nr' + i) * 100, d: 0.6 + hash('nd' + i) * 0.5, delay: -hash('nl' + i) }) ), [])
  return (
    <section className={`nook part-${part}`}>
      <div className="nook-window">
        <div className={`nook-sky ${rain ? 'rainy' : ''}`}>
          {part === 'night' ? <Art img="crescent_moon" size={34} className="nook-orb" /> : !rain && <Art img="sun" size={34} className="nook-orb" />}
          {rain && drops.map((r, i) => <i key={i} className="nook-drop" style={{ left: `${r.x}%`, animationDuration: `${r.d}s`, animationDelay: `${r.delay}s` }} />)}
        </div>
      </div>
      <div className="nook-text">
        <p className="eyebrow">Refugio</p>
        <h1 className="display">{word}</h1>
        <p className="muted small">{a.playing.length ? `Sonando: ${CHANNELS.filter((c) => a.playing.includes(c.id)).map((c) => c.label.toLowerCase()).join(', ')}.` : 'Elegí lo que tengas ganas. No hay que hacer nada bien.'}</p>
      </div>
      <div className="nook-table">
        <span className="nook-candle"><i className="flame" /><Art img="candle" size={52} /></span>
        <span className="nook-tea"><i className="steam s1" /><i className="steam s2" /><i className="steam s3" /><Art img="hot_beverage" size={50} /></span>
        <Art img="books" size={46} />
        <Art img="potted_plant" size={48} />
        {pet && <span className="nook-pet" title={`${pet.data.name} duerme acá`}><Art img={petById(pet.data.species).img} size={54} /><span className="a-zzz"><i>z</i><i>z</i><i>z</i></span></span>}
        {fire && <span className="nook-fire"><Art lottie="1f525" size={40} /></span>}
      </div>
    </section>
  )
}

function Breathe() {
  const [p, setP] = useState<P>('suave')
  const [on, setOn] = useState(false)
  const [i, setI] = useState(0)
  const [left, setLeft] = useState(0)
  const steps = PATTERNS[p].steps
  useEffect(() => {
    if (!on) return
    setLeft(steps[i][1])
    const t = setInterval(() => setLeft((l) => l - 1), 1000)
    const n = setTimeout(() => setI((x) => (x + 1) % steps.length), steps[i][1] * 1000)
    return () => { clearInterval(t); clearTimeout(n) }
  }, [on, i, steps])
  const [label, secs, big] = steps[i]
  return (
    <div className="breathe">
      <div className="breathe-stage">
        <div className="breathe-ring" />
        <div className="breathe-orb" style={{ transform: `scale(${on ? 0.55 + 0.45 * big : 0.7})`, transitionDuration: `${on ? secs : 1}s` }} />
        <div className="breathe-text">
          <AnimatePresence mode="wait">
            <motion.span key={on ? label + i : 'idle'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="display">
              {on ? label : 'Cuando quieras'}
            </motion.span>
          </AnimatePresence>
          {on && <span className="muted">{left}</span>}
        </div>
      </div>
      <div className="row gap-s wrap center-x">
        <button className="btn primary" onClick={() => { setI(0); setOn(!on) }}>{on ? <><Pause size={16} /> Pausar</> : <><Play size={16} /> Empezar</>}</button>
        <div className="chips center-x">{(Object.keys(PATTERNS) as P[]).map((k) => <button key={k} className={`chip ${p === k ? 'on' : ''}`} onClick={() => { setP(k); setI(0) }}>{PATTERNS[k].label}</button>)}</div>
      </div>
      <p className="muted small center">No hay que hacerlo perfecto. Si te distraés, volvés y listo.</p>
    </div>
  )
}

const GROUND = [
  { n: 5, t: 'cosas que puedas ver', art: { lottie: '1f440' } },
  { n: 4, t: 'cosas que puedas tocar', art: { img: 'yarn' } },
  { n: 3, t: 'sonidos que puedas escuchar', art: { lottie: '1f3b6' } },
  { n: 2, t: 'olores que puedas sentir', art: { img: 'herb' } },
  { n: 1, t: 'cosa linda que te digas', art: { lottie: '1f90d' } },
]
function Ground() {
  const [s, setS] = useState(0)
  const done = s >= GROUND.length
  return (
    <div className="card center ground">
      <AnimatePresence mode="wait">
        <motion.div key={s} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="stack-m center">
          {done ? (
            <>
              <Art lottie="1f60c" size={80} />
              <h2 className="display">Acá estás</h2>
              <p className="muted">Lo hiciste muy bien. Quedate un ratito más si querés.</p>
              <button className="btn ghost" onClick={() => setS(0)}>Otra vez</button>
            </>
          ) : (
            <>
              <Art {...GROUND[s].art} size={72} />
              <p className="display big-num">{GROUND[s].n}</p>
              <p className="strong">{GROUND[s].t}</p>
              <p className="muted small">Nombralas despacito, en voz alta o en tu cabeza. Sin apuro.</p>
              <button className="btn primary" onClick={() => setS(s + 1)}>Listo</button>
            </>
          )}
        </motion.div>
      </AnimatePresence>
      <div className="dots">{GROUND.map((_, i) => <i key={i} className={i < s ? 'on' : ''} />)}</div>
    </div>
  )
}

type Comfort = { to: Who; text: string }
function Grey() {
  const { add, me } = useStore()
  const { other, P, name } = usePeople()
  const toast = useToast()
  const list = useItems<Comfort>('comfort')
  const forMe = list.filter((c) => c.data.to === me)
  const fromMe = list.filter((c) => c.author === me).length
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * 1000))
  const [writing, setWriting] = useState(false)
  const [text, setText] = useState('')
  const cur = forMe.length ? forMe[idx % forMe.length] : null
  return (
    <div className="stack-l">
      {cur ? (
        <motion.div key={cur.id} className="card comfort" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
          <Art lottie="1f90d" size={56} />
          <p className="comfort-text">{cur.data.text}</p>
          <p className="small muted">— {name(cur.author)}, para cuando lo necesites</p>
          {forMe.length > 1 && <button className="btn ghost small" onClick={() => setIdx((i) => i + 1)}><Shuffle size={14} /> Otro mensajito</button>}
        </motion.div>
      ) : (
        <Empty art={{ lottie: '1f90d' }}>Acá van a aparecer los mensajes que {P[other].name} te deje para los días difíciles.</Empty>
      )}
      <div className="card row between wrap gap-m">
        <p className="muted">Dejale a {P[other].name} algo para leer cuando no esté bien. {fromMe ? `Ya le dejaste ${fromMe}.` : ''}</p>
        <button className="btn primary" onClick={() => setWriting(true)}><Plus size={16} /> Escribir</button>
      </div>
      <Modal open={writing} onClose={() => setWriting(false)} label="Mensaje para días grises">
        <h2 className="display">Para cuando {P[other].name} esté mal</h2>
        <textarea className="input mt-m" rows={5} placeholder="Algo que te gustaría que lea en ese momento…" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn primary mt-m" disabled={!text.trim()} onClick={async () => {
          await add<Comfort>('comfort', { to: other, text: text.trim() })
          toast({ text: 'Guardado para cuando lo necesite', art: { lottie: '1f90d' } })
          setText('')
          setWriting(false)
        }}>Guardar</button>
      </Modal>
    </div>
  )
}
