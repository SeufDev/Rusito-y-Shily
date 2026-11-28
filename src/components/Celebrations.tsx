import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { ACHIEVEMENTS, useGame } from '../lib/game'
import { GESTURES, LABEL } from '../lib/activity'
import { useCalmMotion, useRefuge } from '../lib/motion'
import { usePeople, useStore } from '../lib/store'
import { Art } from './Art'
import { useSpace } from './HogarFx'
import { celebrate, useToast } from './ui'

const SEEN = 'nl-achievements-seen'
/** Logros nuevos y lo que hace el otro en vivo, siempre suave. */
export function Celebrations() {
  const { unlocked } = useGame()
  const { incoming } = useStore()
  const { name } = usePeople()
  const toast = useToast()
  const calm = useCalmMotion()
  const refuge = useRefuge()
  const space = useSpace().mine
  const [hearts, setHearts] = useState<number[]>([])
  const first = useRef(true)

  useEffect(() => {
    let seen: string[] | null = null
    try { seen = JSON.parse(localStorage.getItem(SEEN) || 'null') } catch { /* */ }
    const ids = unlocked.map((a) => a.id)
    if (seen === null || first.current) {
      first.current = false
      if (seen === null) {
        try { localStorage.setItem(SEEN, JSON.stringify(ids)) } catch { /* */ }
        return
      }
    }
    const fresh = ids.filter((id) => !seen!.includes(id))
    if (!fresh.length) return
    // en modo refugio no festejamos nada: se guardan como vistos y listo
    if (refuge) { try { localStorage.setItem(SEEN, JSON.stringify(ids)) } catch { /* */ } return }
    try { localStorage.setItem(SEEN, JSON.stringify(ids)) } catch { /* */ }
    if (fresh.length > 2) {
      toast({ text: <><b>{fresh.length} logros nuevos</b> · +{fresh.length * 10} semillas. Están en el Jardín.</>, art: { lottie: '2728' } })
      celebrate(calm)
      return
    }
    fresh.forEach((id, i) => {
      const a = ACHIEVEMENTS.find((x) => x.id === id)!
      setTimeout(() => {
        toast({ text: <><b>Logro: {a.name}</b> · +10 semillas</>, art: a })
        celebrate(calm)
      }, i * 900)
    })
  }, [unlocked, toast, calm, refuge])

  useEffect(() => {
    // con modo refugio o "hoy necesito espacio", no llega ningún aviso
    if (!incoming || refuge || space) return
    if (incoming.kind === 'mate') {
      toast({ group: 'mate-in', text: <><b>{name(incoming.author)}</b> se está haciendo un mate. Si querés, acompañalo con uno.</>, art: { lottie: '1f9c5' } })
      return
    }
    if (incoming.kind === 'morning') return // la carta del buen día es sorpresa: aparece a la mañana
    if (incoming.kind === 'refugenote') {
      toast({ group: 'refuge-in', text: <><b>{name(incoming.author)}</b> está un ratito en el Refugio. No hace falta preguntarle nada; si querés, dejale un mensajito o un audio.</>, art: { lottie: '1f54a_fe0f' } })
      return
    }
    if (incoming.kind === 'hug') {
      // como mucho tres corazones flotando a la vez, aunque lleguen muchos abrazos juntos
      setHearts((h) => (h.length >= 3 ? h : [...h, Date.now() + Math.random()]))
      toast({ group: 'hug-in', text: <><b>{name(incoming.author)}</b> está pensando en vos</>, art: { lottie: '1f497' } })
      return
    }
    if (incoming.kind === 'gesture') {
      const g = GESTURES.find((x) => x.id === incoming.data?.type)
      if (g) toast({ group: 'gesture-in', text: <><b>{name(incoming.author)}</b> {g.got}</>, art: { lottie: g.lottie } })
      return
    }
    const l = LABEL[incoming.kind]
    if (l) toast({ text: <><b>{name(incoming.author)}</b> {l}</>, art: { lottie: '2728' } })
  }, [incoming, name, toast, refuge, space])

  return (
    <div className="hug-layer" aria-hidden>
      <AnimatePresence>
        {hearts.map((h) => (
          <motion.div
            key={h}
            className="hug-burst"
            initial={{ opacity: 0, y: 40, scale: 0.6 }}
            animate={{ opacity: [0, 1, 1, 0], y: -120, scale: 1 }}
            transition={{ duration: calm ? 2 : 3.2, ease: 'easeOut' }}
            onAnimationComplete={() => setHearts((x) => x.filter((y) => y !== h))}
          >
            <Art lottie="1f497" size={110} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
