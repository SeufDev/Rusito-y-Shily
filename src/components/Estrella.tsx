import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePeople } from '../lib/store'

/**
 * Una estrella chiquita en un rincón, siempre encendida, del color de la estrella de Rusito.
 * Al tocarla dice lo suyo y se vuelve a quedar quieta. No avisa nada ni pide nada.
 */
export function Estrella() {
  const { P } = usePeople()
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open])
  return createPortal(
    <>
      <button className="estrella" style={{ ['--c' as string]: P.b.color }} onClick={() => setOpen(!open)} aria-label="Una estrella encendida" aria-expanded={open}>
        <span className="estrella-glow" />
        <svg viewBox="0 0 24 24" aria-hidden><path d="M12 1.5c.6 4.9 2.3 7.9 10.5 10.5-8.2 2.6-9.9 5.6-10.5 10.5-.6-4.9-2.3-7.9-10.5-10.5C9.7 9.4 11.4 6.4 12 1.5Z" /></svg>
      </button>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="estrella-back" onClick={() => setOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.div className="estrella-note" style={{ ['--c' as string]: P.b.color }} role="dialog" aria-label="La estrella" initial={{ opacity: 0, y: -8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
              <p className="display">Esta estrella no se apaga.</p>
              <p>Siempre voy a estar cerca, aunque pasen los años.</p>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>,
    document.body,
  )
}
