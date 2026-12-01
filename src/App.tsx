import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { HashRouter, MemoryRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { PrimeraClave } from './components/Clave'
import { Estrella } from './components/Estrella'
import { Lock } from './components/Lock'
import { Nav } from './components/Nav'
import { Player } from './components/Player'
import { Sky } from './components/Sky'
import { ToastHost } from './components/ui'
import { backend } from './lib/backend'
import { PREVIEW_RODRI, type Who } from './lib/config'
import { useCalmMotion } from './lib/motion'
import { StoreProvider } from './lib/store'
import Inicio from './pages/Inicio'
import Calm from './pages/Calm'
import { Diario } from './pages/Diario'
import Rincon from './pages/Rincon'
import Settings from './pages/Settings'
import { HogarFx } from './components/HogarFx'
const Universe = lazy(() => import('./pages/Universe'))
// La vista previa publicada usa un router en memoria (el visor no deja pasar rutas en el #).
const Router = import.meta.env.VITE_ROUTER === 'memory' ? MemoryRouter : HashRouter

export default function App() {
  const [me, setMe] = useState<Who | null | undefined>(undefined)
  // la primera vez que Shil entra después del cambio elige su contraseña propia
  const [needsPw, setNeedsPw] = useState<boolean | undefined>(undefined)
  const calm = useCalmMotion()
  useEffect(() => {
    backend.session().then(async (w) => {
      // el refugio es solo de ella: si quedó abierta otra sesión, se cierra
      if (w === 'b' && !PREVIEW_RODRI) { await backend.signOut(); w = null }
      setMe(w)
    })
  }, [])
  useEffect(() => {
    if (me !== 'a') { setNeedsPw(false); return }
    setNeedsPw(undefined)
    backend.estado().then((e) => {
      setNeedsPw(!!e?.needsPassword)
      if (e?.resetOpen && !e.needsPassword) backend.cerrarNueva().catch(() => {})
    }).catch(() => setNeedsPw(false))
  }, [me])
  return (
    <MotionConfig reducedMotion={calm ? 'always' : 'never'}>
      <Sky />
      {me === undefined ? null : !me ? (
        <Lock onOpen={setMe} />
      ) : needsPw === undefined ? null : needsPw ? (
        <PrimeraClave onDone={() => setNeedsPw(false)} />
      ) : (
        <ToastHost>
          <StoreProvider me={me}>
            <Router>
              <Shell />
            </Router>
          </StoreProvider>
        </ToastHost>
      )}
    </MotionConfig>
  )
}

function Shell() {
  const loc = useLocation()
  useEffect(() => { window.scrollTo({ top: 0 }) }, [loc.pathname])
  const full = loc.pathname === '/universo'
  return (
    <div className={`shell ${full ? 'full' : ''}`}>
      <Nav />
      <main className="main">
        <AnimatePresence mode="wait">
          <motion.div
            key={loc.pathname}
            initial={{ opacity: 0, y: 14, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="page"
          >
            <Suspense fallback={<div className="boot"><div className="boot-dot" /></div>}>
              <Routes location={loc}>
                <Route path="/" element={<Inicio />} />
                <Route path="/calma" element={<Calm />} />
                <Route path="/diario" element={<Diario />} />
                <Route path="/rincon" element={<Rincon />} />
                <Route path="/universo" element={<Universe />} />
                <Route path="/ajustes" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>
      <HogarFx />
      <Player />
      <Estrella />
    </div>
  )
}
