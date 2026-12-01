export type Who = 'a' | 'b'
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
/** Cada uno tiene su propia cuenta en Supabase. Al entrar solo se elige quién sos y se escribe la clave. */
export const EMAILS = {
  a: (import.meta.env.VITE_EMAIL_SHILY as string | undefined) ?? '',
  b: (import.meta.env.VITE_EMAIL_RUSITO as string | undefined) ?? '',
}

/** Sin Supabase configurado la web corre en modo vista previa (guarda en este navegador). */
export const DEMO = !SUPABASE_URL || !SUPABASE_ANON_KEY
/** Claves de la vista previa (solo sin Supabase). */
export const DEMO_PASSWORDS = { a: 'shily', b: 'rusito' } as const

/** 'a' es ella (el centro de todo), 'b' es Rusito (Rodri). Los nombres se cambian en Ajustes. */
export const DEFAULT_PEOPLE: Record<Who, { name: string; animal: string; color: string }> = {
  a: { name: 'Shil', animal: '1f431', color: '#e8a3a3' },
  b: { name: 'Rusito', animal: '1f43b', color: '#8fb3a0' },
}
export const DEFAULT_START = '2026-11-14'
/** Empezamos a las 14:00 (hora de Rusito, salvo que se cambie en Ajustes). */
export const DEFAULT_START_TIME = '14:00'

/**
 * La web es el refugio de Shil: solo ella entra, con una contraseña que elige ella.
 * Si se la olvida, el botón "Me olvidé mi contraseña" le manda un aviso a este correo
 * (con los pasos para habilitarle una nueva: ver supabase/nueva-clave.sql).
 */
export const AVISO_EMAIL = 'jestemrodri@gmail.com'
/** Mientras Rodri revisa cómo quedó, él también puede entrar. Con su ok pasa a false y queda solo ella. */
export const PREVIEW_RODRI = false
