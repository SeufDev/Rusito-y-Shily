import { AnimatePresence, motion } from 'motion/react'
import { Leaf, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useSections } from '../lib/sections'
import { usePeople } from '../lib/store'
import { MiniBreath } from './refugio/Calmarme'
import '../styles/refugio.css'

/**
 * La puerta "No estoy bien": siempre a mano, no pregunta por qué.
 * Abre tres caminos y lleva al Refugio con el que se elija.
 */
export function Door() {
  const { visible } = useSections()
  const { other, P } = usePeople()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const [breathe, setBreathe] = useState(false)
  useEffect(() => {
    if (!open) { setBreathe(false); return }
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open])
  if (!visible('calma')) return null
  const go = (camino: string, act?: string) => {
    setOpen(false)
    nav(`/calma?camino=${camino}${act ? `&act=${act}` : ''}`)
  }
  return (
    <>
      <button className="door-btn" onClick={() => setOpen(true)}><Leaf size={15} strokeWidth={1.8} /> <span>No estoy bien</span></button>
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div className="door" role="dialog" aria-label="No estoy bien" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
              <button className="icon-btn door-x" onClick={() => setOpen(false)} aria-label="Cerrar"><X size={18} /></button>
              <motion.div className="door-in stack-l" initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25, duration: 0.8 }}>
                <div className="stack-s center">
                  <h1 className="display">Acá estás.</h1>
                  <p className="door-sub">No hace falta explicar nada. ¿Qué necesitás ahora?</p>
                </div>
                {breathe ? (
                  <div className="stack-m center-x">
                    <MiniBreath />
                    <button className="btn ghost small" onClick={() => setBreathe(false)}>Volver</button>
                  </div>
                ) : (
                  <div className="door-paths">
                    <button onClick={() => go('calmarme')}><b>Necesito calmarme</b><span>Respirar, un sonido y algo para mirar.</span></button>
                    <button onClick={() => go('soltar')}><b>Necesito sacarlo de adentro</b><span>Escribir, soltar, dibujar.</span></button>
                    <button onClick={() => go('compania')}><b>Necesito compañía</b><span>Lo que {P[other].name} te dejó para este momento, y avisarle si querés.</span></button>
                  </div>
                )}
                {!breathe && <button className="door-link" onClick={() => setBreathe(true)}>Solo quiero respirar acá un ratito</button>}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  )
}
