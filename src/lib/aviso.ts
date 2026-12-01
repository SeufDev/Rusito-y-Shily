import { AVISO_EMAIL } from './config'

const SQL = "update public.refugio set reset_open_until = now() + interval '3 days' where id = 1;"
const LAST = 'nl-aviso'

/** Se puede volver a avisar después de unas horas (así un toque de más no llena el correo). */
export function avisoReciente(): boolean {
  try { return Date.now() - +(localStorage.getItem(LAST) || 0) < 6 * 3600_000 } catch { return false }
}

/**
 * "Me olvidé mi contraseña": le llega un correo a Rodri con los pasos para habilitarle una nueva.
 * Usa FormSubmit (gratis, sin cuenta). La primera vez FormSubmit manda un correo para activar el aviso:
 * hay que tocar "Activate form" una sola vez.
 */
export async function avisarOlvido(): Promise<void> {
  const body = {
    _subject: 'Shil necesita una contraseña nueva para su refugio',
    _template: 'box',
    _captcha: 'false',
    Que_paso: 'Shil tocó "Me olvidé mi contraseña" en la web.',
    Paso_1: 'Entrá a supabase.com, abrí el proyecto de la web y andá a SQL Editor.',
    Paso_2: `Pegá esta línea y tocá Run: ${SQL}`,
    Paso_3: 'Listo. Durante 3 días, cuando ella entre a la web le va a aparecer para elegir una contraseña nueva (y apenas la elige se cierra). Si pasan los 3 días, repetí el paso 2.',
    Cuando: new Date().toLocaleString('es-AR', { dateStyle: 'full', timeStyle: 'short' }),
  }
  const res = await fetch(`https://formsubmit.co/ajax/${AVISO_EMAIL}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  try { localStorage.setItem(LAST, String(Date.now())) } catch { /* */ }
}
