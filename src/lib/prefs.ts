import type { Who } from './config'
import { useItems, useStore } from './store'

/** Tarjetas de "Hoy" que cada uno puede esconder (preferencia personal, no cambia lo que ve el otro). */
export const WIDGETS: { id: string; label: string }[] = [
  { id: 'hogar', label: 'En casa hoy (rituales)' },
  { id: 'clocks', label: 'Nuestras horas y el clima' },
  { id: 'thinking', label: 'Estoy pensando en vos y gestos' },
  { id: 'mood', label: '¿Cómo estamos hoy?' },
  { id: 'question', label: 'Pregunta del día' },
  { id: 'countdown', label: 'Próximo encuentro' },
  { id: 'throwback', label: 'Un día como hoy' },
  { id: 'activity', label: 'Lo último' },
  { id: 'glance', label: 'Jardín y casita' },
]

type Profile = { who: Who; tz?: string; seen?: string; hidden?: string[] }
export function useHomePrefs() {
  const { me, update } = useStore()
  const profiles = useItems<Profile>('profile')
  const mine = profiles.find((p) => p.data.who === me)
  const hidden = new Set(mine?.data.hidden ?? [])
  const toggle = (id: string) => {
    if (!mine) return
    const next = new Set(hidden)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    update<Profile>(mine.id, { ...mine.data, hidden: [...next] })
  }
  return { shows: (id: string) => !hidden.has(id), toggle, hidden }
}
