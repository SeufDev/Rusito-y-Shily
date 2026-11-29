import { AnimatePresence, motion } from 'motion/react'
import { BookHeart, CalendarHeart, House, Compass, Languages, Dices, Flower2, Gamepad2, Home, Leaf, Mail, MoreHorizontal, PawPrint, Settings, Sparkles, UsersRound, X, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Seeds } from './ui'
import { Door } from './Door'
import { useSections, type SectionId } from '../lib/sections'
import { minimal } from '../lib/hogar'

type Sec = { id?: SectionId; to: string; label: string; icon: LucideIcon; group: string; main?: boolean }
export const SECTIONS: Sec[] = [
  { to: '/', label: 'Hoy', icon: Home, group: 'Día a día', main: true },
  { id: 'hogar', to: '/hogar', label: 'Hogar', icon: House, group: 'Día a día' },
  { id: 'cartas', to: '/cartas', label: 'Cartas', icon: Mail, group: 'Día a día', main: true },
  { id: 'agenda', to: '/agenda', label: 'Agenda', icon: CalendarHeart, group: 'Día a día', main: true },
  { id: 'recuerdos', to: '/recuerdos', label: 'Recuerdos', icon: BookHeart, group: 'Lo nuestro', main: true },
  { id: 'nosotros', to: '/nosotros', label: 'Nosotros', icon: UsersRound, group: 'Lo nuestro' },
  { id: 'futuro', to: '/futuro', label: 'Futuro', icon: Compass, group: 'Lo nuestro' },
  { id: 'juntos', to: '/juntos', label: 'Citas y pelis', icon: Dices, group: 'Para hacer de a dos' },
  { id: 'juegos', to: '/juegos', label: 'Juegos', icon: Gamepad2, group: 'Para hacer de a dos' },
  { id: 'deutsch', to: '/deutsch', label: 'Deutsch', icon: Languages, group: 'Para hacer de a dos' },
  { id: 'universo', to: '/universo', label: 'Universo', icon: Sparkles, group: 'Nuestro mundo' },
  { id: 'jardin', to: '/jardin', label: 'Jardín', icon: Flower2, group: 'Nuestro mundo' },
  { id: 'casita', to: '/casita', label: 'Casita', icon: PawPrint, group: 'Nuestro mundo' },
  { id: 'calma', to: '/calma', label: 'Refugio', icon: Leaf, group: 'Nuestro mundo' },
]

function Link({ s, on, layoutId }: { s: Sec; on: boolean; layoutId: string }) {
  const { building } = useSections()
  const Icon = s.icon
  return (
    <NavLink to={s.to} className={`nav-link ${on ? 'on' : ''}`} aria-label={s.label}>
      {s.id && building(s.id) && <i className="nav-wip" title="Solo la ves vos (en obra)" />}
      {on && <motion.span layoutId={layoutId} className="nav-pill" transition={{ type: 'spring', damping: 30, stiffness: 380 }} />}
      <Icon size={20} strokeWidth={1.7} />
      <span className="nav-label">{s.label}</span>
    </NavLink>
  )
}

export function Nav() {
  const loc = useLocation()
  const { visible } = useSections()
  const [more, setMore] = useState(false)
  useEffect(() => setMore(false), [loc.pathname])
  const isMin = minimal.use()
  // modo minimalista: solo lo esencial
  const shown = SECTIONS.filter((x) => (!x.id || visible(x.id)) && (!isMin || !x.id || ['hogar', 'cartas', 'calma'].includes(x.id)))
  const isOn = (to: string) => (to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(to))
  const groups = [...new Set(shown.map((s) => s.group))]
  const main = shown.filter((s) => s.main)
  const rest = shown.filter((s) => !s.main)
  const restOn = rest.some((s) => isOn(s.to)) || loc.pathname === '/ajustes'
  return (
    <>
      <nav className="nav" aria-label="Secciones">
        <div className="nav-brand">
          <span className="display">S & R</span>
        </div>
        <div className="nav-links desk">
          {groups.map((g) => (
            <div key={g} className="nav-group">
              <span className="nav-group-t">{g}</span>
              {shown.filter((s) => s.group === g).map((s) => <Link key={s.to} s={s} on={isOn(s.to)} layoutId="nav-pill" />)}
            </div>
          ))}
        </div>
        <div className="nav-links mob">
          {main.map((s) => <Link key={s.to} s={s} on={isOn(s.to)} layoutId="nav-pill-m" />)}
          <button className={`nav-link ${restOn || more ? 'on' : ''}`} onClick={() => setMore((m) => !m)} aria-label="Más secciones" aria-expanded={more}>
            {(restOn || more) && <motion.span layoutId="nav-pill-m" className="nav-pill" transition={{ type: 'spring', damping: 30, stiffness: 380 }} />}
            {more ? <X size={20} strokeWidth={1.7} /> : <MoreHorizontal size={20} strokeWidth={1.7} />}
          </button>
        </div>
        <div className="nav-foot">
          <Door />
          <Seeds />
          <NavLink to="/ajustes" className="icon-btn" aria-label="Ajustes"><Settings size={18} strokeWidth={1.7} /></NavLink>
        </div>
      </nav>
      <AnimatePresence>
        {more && (
          <>
            <motion.div className="more-back" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMore(false)} />
            <motion.div className="more-sheet" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} transition={{ type: 'spring', damping: 28, stiffness: 320 }}>
              {groups.map((g) => {
                const list = rest.filter((s) => s.group === g)
                if (!list.length) return null
                return (
                  <div key={g} className="more-group">
                    <span className="nav-group-t">{g}</span>
                    <div className="more-grid">
                      {list.map(({ to, label, icon: Icon }) => (
                        <NavLink key={to} to={to} className={`more-item ${isOn(to) ? 'on' : ''}`}><Icon size={22} strokeWidth={1.7} /><span>{label}</span></NavLink>
                      ))}
                    </div>
                  </div>
                )
              })}
              <NavLink to="/ajustes" className="more-item wide"><Settings size={18} strokeWidth={1.7} /><span>Ajustes y exportar</span></NavLink>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <div className="topbar">
        <span className="display">S & R</span>
        <div className="row gap-s">
          <Door />
          <Seeds />
          <NavLink to="/ajustes" className="icon-btn" aria-label="Ajustes"><Settings size={18} strokeWidth={1.7} /></NavLink>
        </div>
      </div>
    </>
  )
}
