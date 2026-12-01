import { motion } from 'motion/react'
import { ArrowRight, Heart } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Art } from '../components/Art'
import { celebrate, Modal, useToast } from '../components/ui'
import type { Who } from '../lib/config'
import { MOODS, NEEDS, QUESTIONS, speciesById } from '../lib/content'
import { ago, dayKey, daysBetween, fmtDay, greeting, parseDay } from '../lib/dates'
import { daysTogether, useGame } from '../lib/game'
import { useCalmMotion } from '../lib/motion'
import { useItems, usePeople, useStore } from '../lib/store'
import { cozyLine, minimal, season, useSouth } from '../lib/hogar'
import { HomeHogar } from './Hogar'

const stagger = { show: { transition: { staggerChildren: 0.07 } } }
const rise = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const } } }

export default function Home() {
  const { settings } = useStore()
  const { me, P } = usePeople()
  const n = daysTogether(settings.start) + 1
  const { visible } = useSections()
  const { shows } = useHomePrefs()
  const isMin = minimal.use()
  return (
    <motion.div className="stack-l" variants={stagger} initial="hidden" animate="show">
      <motion.section variants={rise} className="hero">
        <HousePet />
        <div>
          <p className="eyebrow">{new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="display xl">{greeting()}, {P[me].name}</h1>
          <CozyLine />
          <Beat />
          {visible('universo') ? <Link to="/universo" className="muted link-soft">Hoy brilla la estrella número {n} de nuestro universo <ArrowRight size={14} /></Link> : <p className="muted">Hoy es nuestro día número {n}.</p>}
        </div>
      </motion.section>

      <div className="grid-home">
        {shows('hogar') && visible('hogar') && <motion.div variants={rise} className="span-2"><HomeHogar /></motion.div>}
        {isMin ? null : <>
        {shows('clocks') && <motion.div variants={rise}><Clocks /></motion.div>}
        {shows('thinking') && <motion.div variants={rise}><Thinking /></motion.div>}
        {shows('mood') && <motion.div variants={rise} className="span-2"><MoodCheck /></motion.div>}
        {shows('question') && <motion.div variants={rise} className="span-2"><DailyQuestion /></motion.div>}
        {shows('countdown') && <motion.div variants={rise}><Countdown /></motion.div>}
        {shows('throwback') && <motion.div variants={rise}><Throwback /></motion.div>}
        {shows('activity') && <motion.div variants={rise}><Activity /></motion.div>}
        {shows('glance') && <motion.div variants={rise}><GardenGlance /></motion.div>}
        <motion.div variants={rise} className="span-2"><Vase /></motion.div>
        </>}
        {isMin && shows('thinking') && <motion.div variants={rise}><Thinking /></motion.div>}
      </div>
      <Link to="/ajustes" className="small muted link-soft center-x">Elegir qué tarjetas ver en Hoy <ArrowRight size={12} /></Link>
    </motion.div>
  )
}

function Clocks() {
  const { P, me } = usePeople()
  const profiles = useItems<{ who: Who; tz: string; seen: string; place?: Place }>('profile')
  const [now, setNow] = useState(new Date())
  const [wx, setWx] = useState<Partial<Record<Who, Weather | 'error'>>>({})
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15_000)
    return () => clearInterval(t)
  }, [])
  const placeOf = (w: Who) => profiles.find((x) => x.data.who === w)?.data.place
  const pa = placeOf('a')
  const pb = placeOf('b')
  const keyA = pa ? `${pa.lat},${pa.lon}` : ''
  const keyB = pb ? `${pb.lat},${pb.lon}` : ''
  useEffect(() => {
    // al entrar a la web (y cuando alguien cambia su ciudad) se pide el clima de los dos
    for (const [w, p] of [['a', pa], ['b', pb]] as const) {
      if (!p) continue
      getWeather(p).then((r) => setWx((x) => ({ ...x, [w]: r }))).catch(() => setWx((x) => ({ ...x, [w]: 'error' })))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyA, keyB])
  const km = pa && pb ? distanceKm(pa, pb) : null
  return (
    <div className="card">
      <p className="eyebrow">Nuestras horas y el clima</p>
      <div className="clocks">
        {(['a', 'b'] as const).map((w) => {
          const p = profiles.find((x) => x.data.who === w)?.data
          const tz = p?.tz ?? Intl.DateTimeFormat().resolvedOptions().timeZone
          const time = now.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: tz })
          const h = Number(now.toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: tz }))
          const night = h >= 21 || h < 6
          const place = p?.place
          const cur = wx[w]
          const d = cur && cur !== 'error' ? describe(cur.code, cur.isDay) : null
          return (
            <div key={w} className="clock">
              {d ? <Art lottie={d.lottie} size={36} /> : <Art img={night ? 'crescent_moon' : 'sun'} size={30} />}
              <div>
                <div className="clock-time">{time}</div>
                <div className="muted small">{P[w].name}{p?.seen ? ` · pasó ${ago(p.seen)}` : ''}</div>
                {place ? (
                  <div className="small wx">
                    {cur === 'error' ? <span className="muted">{place.name}: no pude ver el clima</span>
                      : cur ? <><b>{cur.temp}°</b> {d!.label.toLowerCase()} en {place.name}{cur.max != null ? <span className="muted"> · {cur.min}° / {cur.max}°</span> : null}</>
                      : <span className="muted">Mirando el cielo de {place.name}…</span>}
                  </div>
                ) : w === me ? (
                  <Link to="/ajustes" className="small link-soft">Elegí tu ciudad para ver el clima</Link>
                ) : <div className="small muted">Todavía no eligió su ciudad</div>}
              </div>
            </div>
          )
        })}
      </div>
      {km != null && km > 5 && <p className="small muted wx-km">Entre los dos hay unos {km.toLocaleString('es-AR')} km. El mismo cielo igual.</p>}
    </div>
  )
}

function Thinking() {
  const { add, me } = useStore()
  const { other, P } = usePeople()
  const hugs = useItems('hug')
  const toast = useToast()
  const calm = useCalmMotion()
  const today = dayKey()
  const received = hugs.filter((h) => h.author === other && dayKey(new Date(h.created_at)) === today).length
  const sent = hugs.filter((h) => h.author === me && dayKey(new Date(h.created_at)) === today).length
  const [pulse, setPulse] = useState(0)
  const [count, setCount] = useState(0)
  const last = useRef(0)
  return (
    <div className="card center thinking">
      <motion.button
        className="heart-btn"
        whileTap={{ scale: 0.9 }}
        onClick={() => {
          setPulse((p) => p + 1)
          // un abrazo por segundo como mucho: si se toca sin parar, el corazón late pero no se llena la base
          const now = Date.now()
          if (now - last.current < 1000) return
          last.current = now
          add('hug', {})
          const n = count + 1
          setCount(n)
          toast({ group: 'hug-out', text: n > 1 ? <>Le llegaron <b>{n} abrazos</b> a <b>{P[other].name}</b></> : <>Le llegó tu abrazo a <b>{P[other].name}</b></>, art: { lottie: '1f917' } })
          celebrate(calm, { particleCount: 25, spread: 50, origin: { y: 0.4 }, shapes: ['circle'] })
        }}
        aria-label={`Mandarle un abrazo a ${P[other].name}`}
      >
        <motion.span key={pulse} initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={{ type: 'spring', damping: 8 }}>
          <Heart size={34} fill="currentColor" strokeWidth={0} />
        </motion.span>
      </motion.button>
      <p className="strong">Estoy pensando en vos</p>
      <Gestures />
      <p className="muted small">
        {received ? `${P[other].name} te mandó ${received} ${received === 1 ? 'abrazo' : 'abrazos'} hoy` : 'Tocalo cuando te acuerdes del otro'}
        {sent ? ` · enviaste ${sent}` : ''}
      </p>
    </div>
  )
}

type Mood = { day: string; mood: string; need?: string; note?: string }
function MoodCheck() {
  const { add, update, me } = useStore()
  const { other, P } = usePeople()
  const moods = useItems<Mood>('mood')
  const today = dayKey()
  const mine = moods.filter((m) => m.author === me && m.data.day === today).at(-1)
  // Es de cada día: el estado del otro se ve solo si es de su “hoy” (en su huso horario). Al día siguiente arranca en blanco.
  const profiles = useItems<{ who: Who; tz: string }>('profile')
  const theirTz = profiles.find((p) => p.data.who === other)?.data.tz
  const theirToday = theirTz ? new Date().toLocaleDateString('en-CA', { timeZone: theirTz }) : today
  const theirs = moods.filter((m) => m.author === other && (m.data.day === theirToday || m.data.day === today)).at(-1)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Mood>({ day: today, mood: '' })
  const start = () => {
    setDraft(mine?.data ?? { day: today, mood: '' })
    setEditing(true)
  }
  const save = async () => {
    if (mine) await update(mine.id, draft)
    else await add('mood', draft)
    setEditing(false)
  }
  const m = (id?: string) => MOODS.find((x) => x.id === id)
  const soft = ['triste', 'abrumo', 'malestar', 'agotamiento', 'sensible']
  return (
    <div className="card">
      <div className="row between wrap gap-m">
        <div>
          <p className="eyebrow">¿Cómo estamos hoy?</p>
          <p className="muted small">Sin obligación. Contalo solo si tenés ganas, y cambialo cuando quieras.</p>
        </div>
      </div>
      <div className="mood-pair">
        <div className="mood-side">
          <span className="small muted">{P[me].name}</span>
          {mine && !editing ? (
            <button className="mood-now" onClick={start}>
              <Art lottie={m(mine.data.mood)!.lottie} size={54} />
              <div>
                <b>{m(mine.data.mood)!.label}</b>
                {mine.data.need && <div className="small muted">{mine.data.need}</div>}
              </div>
            </button>
          ) : !editing ? (
            <button className="btn soft" onClick={start}>Contar cómo estoy</button>
          ) : null}
        </div>
        <div className="mood-side">
          <span className="small muted">{P[other].name}</span>
          {theirs ? (
            <div className="mood-now static">
              <Art lottie={m(theirs.data.mood)!.lottie} size={54} />
              <div>
                <b>{m(theirs.data.mood)!.label}</b>
                <div className="small muted">hoy, {ago(theirs.updated_at)}{theirs.data.need ? ` · ${theirs.data.need}` : ''}</div>
                {theirs.data.note && <div className="small quote">“{theirs.data.note}”</div>}
                {soft.includes(theirs.data.mood) && (
                  <Link to="/calma" className="small link-soft">Dejale un mensajito para días grises <ArrowRight size={12} /></Link>
                )}
              </div>
            </div>
          ) : (
            <p className="small muted">Todavía no contó nada hoy, y está perfecto así.</p>
          )}
        </div>
      </div>
      {editing && (
        <motion.div className="mood-edit" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
          <div className="mood-grid">
            {MOODS.map((x) => (
              <button key={x.id} className={`mood-opt ${draft.mood === x.id ? 'on' : ''}`} onClick={() => setDraft({ ...draft, mood: x.id })}>
                <Art lottie={x.lottie} size={44} play={draft.mood === x.id ? 'loop' : 'still'} />
                <span>{x.label}</span>
              </button>
            ))}
          </div>
          {draft.mood && (
            <>
              <p className="small muted mt-m">¿Qué te vendría bien? (opcional)</p>
              <div className="chips">
                {NEEDS.map((n) => (
                  <button key={n} className={`chip ${draft.need === n ? 'on' : ''}`} onClick={() => setDraft({ ...draft, need: draft.need === n ? undefined : n })}>{n}</button>
                ))}
              </div>
              <input className="input mt-s" placeholder="Algo más, si querés…" value={draft.note ?? ''} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
            </>
          )}
          <div className="row gap-s mt-m">
            <button className="btn primary" disabled={!draft.mood} onClick={save}>Guardar</button>
            <button className="btn ghost" onClick={() => setEditing(false)}>Mejor después</button>
          </div>
        </motion.div>
      )}
    </div>
  )
}

export function questionOfDay(day = dayKey()) {
  const idx = daysBetween(new Date(2026, 0, 1), parseDay(day))
  return QUESTIONS[((idx % QUESTIONS.length) + QUESTIONS.length) % QUESTIONS.length]
}
type Answer = { day: string; q: string; text: string }
function DailyQuestion() {
  const { add, me } = useStore()
  const { other, P } = usePeople()
  const answers = useItems<Answer>('answer')
  const today = dayKey()
  const q = questionOfDay(today)
  const mine = answers.find((a) => a.author === me && a.data.day === today)
  const theirs = answers.find((a) => a.author === other && a.data.day === today)
  const [text, setText] = useState('')
  const [past, setPast] = useState(false)
  const history = useMemo(() => {
    const days = [...new Set(answers.map((a) => a.data.day))].filter((d) => d !== today).sort().reverse()
    return days.map((d) => ({ d, list: answers.filter((a) => a.data.day === d) }))
  }, [answers, today])
  return (
    <div className="card question">
      <div className="row between gap-m">
        <p className="eyebrow">Pregunta del día</p>
        {history.length > 0 && <button className="btn ghost small" onClick={() => setPast(true)}>Ver anteriores</button>}
      </div>
      <h2 className="display q">{q}</h2>
      <div className="answers">
        <div className="answer">
          <span className="small muted">{P[me].name}</span>
          {mine ? (
            <p>{mine.data.text}</p>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) add<Answer>('answer', { day: today, q, text: text.trim() }) }}>
              <textarea className="input" rows={2} placeholder="Tu respuesta…" value={text} onChange={(e) => setText(e.target.value)} />
              <button className="btn primary small mt-s" disabled={!text.trim()}>Responder</button>
            </form>
          )}
        </div>
        <div className="answer">
          <span className="small muted">{P[other].name}</span>
          {theirs ? (
            mine ? <motion.p initial={{ opacity: 0, filter: 'blur(6px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }}>{theirs.data.text}</motion.p>
                 : <p className="blurred" title="Respondé para verla">{theirs.data.text}</p>
          ) : (
            <p className="muted small">Todavía no respondió.</p>
          )}
          {theirs && !mine && <span className="small muted">Ya respondió. Se destapa cuando respondas vos.</span>}
        </div>
      </div>
      <Modal open={past} onClose={() => setPast(false)} wide label="Preguntas anteriores">
        <h2 className="display">Lo que nos fuimos contando</h2>
        <div className="stack-m mt-m">
          {history.map(({ d, list }) => (
            <div key={d} className="past-q">
              <p className="small muted">{parseDay(d).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })}</p>
              <p className="strong">{list[0].data.q}</p>
              {list.map((a) => <p key={a.id}><span className="tag">{P[a.author!].name}</span> {a.data.text}</p>)}
            </div>
          ))}
        </div>
      </Modal>
    </div>
  )
}

function GardenGlance() {
  const { activePlots, growths, pets, readyTotal, k } = useGame()
  const { me, other, name } = usePeople()
  const { visible } = useSections()
  const thirsty = activePlots.filter((p) => !growths.get(p.id)!.today.has(me) && growths.get(p.id)!.stage < 4).length
  const gift = k<{ for: Who; name: string }>('outfit').filter((o) => o.data.for === me && o.author === other).at(-1)
  if (!visible('jardin') && !visible('casita')) return null
  return (
    <div className="card glance">
      {visible('jardin') && (
        <Link to="/jardin" className="glance-row">
          <Art lottie="1f331" size={46} />
          <div className="grow">
            <b>Jardín</b>
            <div className="small muted">
              {activePlots.length === 0 ? 'Listo para la primera semillita' : readyTotal ? `Hay ${readyTotal} ${readyTotal === 1 ? 'gotita' : 'gotitas'} de néctar para juntar` : thirsty ? `${thirsty} ${thirsty === 1 ? 'plantita se alegraría' : 'plantitas se alegrarían'} con agüita tuya` : 'Todo regado por vos hoy'}
            </div>
          </div>
          <ArrowRight size={16} />
        </Link>
      )}
      {visible('casita') && (
        <Link to="/casita" className="glance-row">
          {pets.length ? <Art img={petById(pets[0].data.species).img} size={46} /> : <Art lottie="1f43e" size={46} />}
          <div className="grow">
            <b>La casita</b>
            <div className="small muted">
              {gift && Date.now() - Date.parse(gift.created_at) < 7 * 86400000 ? `${name(other)} te armó un outfit: “${gift.data.name}”` : pets.length ? `${pets.map((p) => p.data.name).join(', ')} ${pets.length === 1 ? 'te espera' : 'te esperan'}` : 'Adopten al primer animalito'}
            </div>
          </div>
          <ArrowRight size={16} />
        </Link>
      )}
    </div>
  )
}
import { petById } from '../lib/content'
import { useSections } from '../lib/sections'
import { useAgenda } from './Agenda'
import { useHomePrefs } from '../lib/prefs'
import { describe, distanceKm, getWeather, type Place, type Weather } from '../lib/weather'
import { detail, GESTURES, LABEL } from '../lib/activity'
import { Photo } from '../components/Photo'

function Countdown() {
  const { settings } = useStore()
  const { nextMeet, upcoming } = useAgenda()
  const { visible } = useSections()
  const date = nextMeet?.date ?? (settings.nextMeet && settings.nextMeet >= dayKey() ? settings.nextMeet : undefined)
  const soon = upcoming.find((e) => e.type !== 'encuentro' && daysBetween(new Date(), parseDay(e.date)) <= 14)
  if (!date)
    return (
      <Link to={visible('agenda') ? '/agenda' : '/ajustes'} className="card glance-row tall">
        <Art lottie="1f30d" size={52} />
        <div className="grow">
          <b>Próximo encuentro</b>
          <div className="small muted">{soon ? `Mientras tanto: ${soon.title}, ${fmtDay(soon.date)}.` : 'Cuando sepan la fecha, la anotan en la Agenda y la contamos juntos.'}</div>
        </div>
        <ArrowRight size={16} />
      </Link>
    )
  const d = daysBetween(new Date(), parseDay(date))
  const inside = nextMeet?.end && nextMeet.date <= dayKey() && dayKey() <= nextMeet.end
  return (
    <Link to={visible('agenda') ? '/agenda' : '/'} className="card center countdown">
      <Art lottie={d <= 0 ? '1f973' : '1f30d'} size={56} />
      <p className="eyebrow">Próximo encuentro{nextMeet?.tentative ? ' · a confirmar' : ''}</p>
      <p className="display big-num">{d > 0 ? d : '¡Hoy!'}</p>
      <p className="muted small">{inside ? 'Estamos juntos' : d > 1 ? `días para abrazarnos${nextMeet?.title && nextMeet.title !== 'Nos vemos' ? ` · ${nextMeet.title}` : ''}` : d === 1 ? 'día. ¡Mañana!' : 'Hoy nos vemos'}</p>
    </Link>
  )
}

function Vase() {
  const { gifted } = useGame()
  const { me, name } = usePeople()
  const mine = gifted.filter((g) => g.data.giftedTo === me)
  if (!mine.length) return null
  return (
    <div className="card">
      <p className="eyebrow">Tu florero</p>
      <div className="vase">
        {mine.map((g) => {
          const sp = speciesById(g.data.species)
          return (
            <div key={g.id} className="vase-item" title={`${sp.name}, de ${name(g.data.giftedBy ?? g.author)}`}>
              <Art lottie={sp.lottie} img={sp.img} size={52} />
              <span className="small muted">de {name(g.data.giftedBy ?? g.author)}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- Gestos rápidos: uno de cada tipo cada 10 minutos, sin presión de responder ---------- */
function Gestures() {
  const { add, me } = useStore()
  const { other, P } = usePeople()
  const toast = useToast()
  const list = useItems<{ type: string }>('gesture')
  const today = dayKey()
  const got = list.filter((g) => g.author === other && dayKey(new Date(g.created_at)) === today)
  const lastGot = got.at(-1)
  const send = (id: string) => {
    const g = GESTURES.find((x) => x.id === id)!
    const recent = list.find((x) => x.author === me && x.data.type === id && Date.now() - Date.parse(x.created_at) < 10 * 60_000)
    if (!recent) add('gesture', { type: id })
    toast({ group: 'gesture-out', text: <>{g.sent} a <b>{P[other].name}</b></>, art: { lottie: g.lottie } })
  }
  return (
    <div className="gestures">
      {GESTURES.map((g) => (
        <button key={g.id} className="gesture" onClick={() => send(g.id)} title={g.label} aria-label={`Mandar: ${g.label}`}>
          <Art lottie={g.lottie} size={26} play="still" />
          <span>{g.label}</span>
        </button>
      ))}
      {lastGot && <p className="small muted gesture-got">{P[other].name} {GESTURES.find((x) => x.id === lastGot.data.type)?.got ?? 'te mandó algo'} · {ago(lastGot.created_at)}</p>}
    </div>
  )
}

/* ---------- Un día como hoy (o un recuerdo al azar) ---------- */
type Mem = { title: string; date: string; text?: string; photo?: string; place?: string }
function Throwback() {
  const memories = useItems<Mem>('memory')
  const { visible } = useSections()
  const today = dayKey()
  const md = today.slice(5)
  const d = today.slice(8)
  const same = memories.filter((m) => m.data.date < today && m.data.date.slice(5) === md)
  const sameDay = memories.filter((m) => m.data.date < today && m.data.date.slice(8) === d)
  const pool = same.length ? same : sameDay.length ? sameDay : memories
  const pick = pool.length ? pool[Math.abs(Math.floor(hashDay(today) * pool.length)) % pool.length] : undefined
  if (!visible('recuerdos')) return null
  if (!pick)
    return (
      <Link to="/recuerdos" className="card glance-row tall">
        <Art lottie="1f4f8" size={52} />
        <div className="grow"><b>Un día como hoy</b><div className="small muted">Cuando guarden recuerdos, acá aparece uno cada día.</div></div>
        <ArrowRight size={16} />
      </Link>
    )
  const label = same.length ? `Un día como hoy, en ${pick.data.date.slice(0, 4)}` : sameDay.length ? `Un ${Number(d)} como hoy, en ${fmtDay(pick.data.date, { month: 'long' })}` : 'Un recuerdo al azar'
  return (
    <Link to="/recuerdos" className="card throwback">
      {pick.data.photo && <Photo path={pick.data.photo} className="throwback-img" alt={pick.data.title} />}
      <div>
        <p className="eyebrow">{label}</p>
        <b className="display">{pick.data.title}</b>
        {pick.data.text && <p className="small muted clamp-2">{pick.data.text}</p>}
      </div>
    </Link>
  )
}
const hashDay = (k: string) => {
  let h = 0
  for (const c of k) h = (h * 31 + c.charCodeAt(0)) % 100003
  return h / 100003
}

/* ---------- Lo último que hizo el otro ---------- */
function Activity() {
  const { items, version } = useStore()
  const { other, name } = usePeople()
  const list = useMemo(() => {
    const out = [...items.values()].filter((i) => i.author === other && LABEL[i.kind] && !i.data?.private && i.kind !== 'mood' && i.kind !== 'water' && i.kind !== 'care')
    return out.sort((a, b) => (a.created_at < b.created_at ? 1 : -1)).slice(0, 5)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, version, other])
  return (
    <div className="card">
      <p className="eyebrow">Lo último de {name(other)}</p>
      {list.length ? (
        <ul className="activity">
          {list.map((i) => {
            const det = detail(i.kind, i.data ?? {})
            return <li key={i.id}><span>{LABEL[i.kind].replace(/^te /, 'te ')}{det ? <>: <b>{det.length > 40 ? det.slice(0, 40) + '…' : det}</b></> : null}</span><span className="small muted">{ago(i.created_at)}</span></li>
          })}
        </ul>
      ) : <p className="small muted">Todavía nada por acá.</p>}
    </div>
  )
}

/* ---------- El saludo según la hora, el clima y la estación ---------- */
export function CozyLine() {
  const { me } = useStore()
  const south = useSouth()
  const profiles = useItems<{ who: Who; place?: Place }>('profile')
  const place = profiles.find((p) => p.data.who === me)?.data.place
  const [wx, setWx] = useState<Weather | null>(null)
  useEffect(() => { if (place) getWeather(place).then(setWx).catch(() => {}) }, [place?.lat, place?.lon]) // eslint-disable-line react-hooks/exhaustive-deps
  return <p className="cozy-line">{cozyLine(wx?.code, wx?.temp, place?.name, season(new Date(), south))}</p>
}

/* ---------- "Pensé en vos": si el otro mandó un abrazo hace poco, un corazoncito late acá ---------- */
function Beat() {
  const { other, P } = usePeople()
  const hugs = useItems('hug')
  const last = hugs.filter((h) => h.author === other).at(-1)
  if (!last || Date.now() - Date.parse(last.created_at) > 3 * 3600_000) return null
  return <p className="beat small"><motion.span className="beat-heart" animate={{ scale: [1, 1.25, 1, 1.18, 1] }} transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 0.6 }}><Heart size={14} fill="currentColor" strokeWidth={0} /></motion.span> {P[other].name} pensó en vos {ago(last.created_at)}</p>
}

/* ---------- La mascota de la casa: duerme cuando no estás y se alegra cuando volvés ---------- */
function HousePet() {
  const { me, P } = usePeople()
  const { pets } = useGame()
  const pet = pets.find((p) => p.author === me) ?? pets[0]
  const sp = pet ? petById(pet.data.species) : null
  const [state, setState] = useState<'sleep' | 'wake' | 'idle'>(() => {
    try {
      const last = +(localStorage.getItem('nl-last-visit') || 0)
      return last && Date.now() - last > 45 * 60_000 && !sessionStorage.getItem('nl-pet-greeted') ? 'sleep' : 'idle'
    } catch { return 'idle' }
  })
  const [away] = useState(() => { try { return Date.now() - +(localStorage.getItem('nl-last-visit') || Date.now()) } catch { return 0 } })
  useEffect(() => {
    const mark = () => { try { localStorage.setItem('nl-last-visit', String(Date.now())) } catch { /* */ } }
    mark()
    const t = setInterval(mark, 60_000)
    if (state === 'sleep') {
      try { sessionStorage.setItem('nl-pet-greeted', '1') } catch { /* */ }
      setTimeout(() => setState('wake'), 1400)
      setTimeout(() => setState('idle'), 7000)
    }
    return () => clearInterval(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const hrs = Math.round(away / 3600_000)
  const nap = hrs >= 24 ? 'una siesta larguísima' : hrs >= 2 ? `una siesta de ${hrs} horas` : 'una siestita'
  return (
    <div className={`house-pet ${state}`}>
      <motion.div animate={state === 'wake' ? { y: [0, -18, 0, -8, 0] } : { y: 0 }} transition={{ duration: 0.9 }}>
        {sp ? <Art img={sp.img} size={88} /> : <Art lottie={P[me].animal} size={88} />}
      </motion.div>
      {state === 'sleep' && <span className="hp-z" aria-hidden>z z</span>}
      {state === 'wake' && <motion.span className="hp-bubble" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>¡Volviste! Me eché {nap}.</motion.span>}
    </div>
  )
}
