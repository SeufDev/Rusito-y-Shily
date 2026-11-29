// Qué se cuenta cuando el otro hace algo (avisos en vivo y "Lo último" en Hoy).
// Lo privado nunca aparece: el store ya lo filtra antes.
export const LABEL: Record<string, string> = {
  water: 'regó el jardín',
  plot: 'plantó algo nuevo',
  letter: 'te escribió una carta',
  note: 'escondió algo para vos en algún lado…',
  memory: 'guardó un recuerdo',
  capsule: 'enterró una cápsula del tiempo',
  answer: 'respondió la pregunta del día',
  mood: 'contó cómo está hoy',
  care: 'pasó por la casita a mimar a los animalitos',
  outfit: 'te armó un outfit',
  pet: 'adoptó un animalito nuevo',
  song: 'agregó una canción',
  voucher: 'te dejó una raspadita',
  wish: 'pidió un deseo en una estrella',
  comfort: 'dejó un mensaje para tus días grises',
  comfortaudio: 'te dejó un audio para cuando lo necesites',
  plan: 'te compartió su plan para días difíciles',
  event: 'anotó algo en la agenda',
  media: 'sumó algo a Pelis y más',
  recipe: 'sumó una receta',
  love: 'escribió algo que ama de vos',
  word: 'sumó una palabra a nuestro diccionario',
  ficha: 'actualizó su ficha',
  trip: 'sumó un viaje',
  goal: 'sumó una meta',
  homeidea: 'soñó algo para nuestra casa',
  saving: 'abrió una alcancía',
  goodnight: 'prendió su estrella de las buenas noches',
  window: 'abrió la ventana a su día',
  jarslip: 'tiró un papelito al frasco',
  first: 'sumó un aniversario chiquito',
  realplant: 'sumó una planta de verdad',
  helps: 'escribió lo que le ayuda en días difíciles',
  bucket: 'sumó algo para hacer algún día',
  ttt: 'arrancó una partida de ta-te-tí',
  hang: 'te dejó una palabra para adivinar',
  diary: 'te compartió una página de su diario',
  de_log: 'estudió alemán',
  de_res: 'sumó algo a la Mediathek',
  guesschal: 'te mandó un desafío en Adiviná',
  trivtopic: 'cargó un tema nuevo de trivia',
  deck: 'armó un mazo nuevo para Adiviná',
  bet: 'propuso una apuesta para esta semana',
}

/** Detalle corto para "Lo último", si el dato lo tiene. */
export function detail(kind: string, data: Record<string, unknown>): string | undefined {
  const t = (k: string) => (typeof data[k] === 'string' ? (data[k] as string) : undefined)
  if (kind === 'letter' || kind === 'note' || kind === 'capsule' || kind === 'hang' || kind === 'diary' || kind === 'jarslip' || kind === 'morning') return undefined
  return t('title') ?? t('place') ?? t('text') ?? t('word')
}

export const GESTURES: { id: string; label: string; sent: string; got: string; lottie: string }[] = [
  { id: 'beso', label: 'Beso', sent: 'Le mandaste un beso', got: 'te mandó un beso', lottie: '1f48b' },
  { id: 'buendia', label: 'Buen día', sent: 'Le diste los buenos días', got: 'te da los buenos días', lottie: '1f60a' },
  { id: 'noches', label: 'Buenas noches', sent: 'Le dijiste buenas noches', got: 'te dice buenas noches', lottie: '1f634' },
  { id: 'extrano', label: 'Te extraño', sent: 'Le dijiste que lo extrañás', got: 'te extraña', lottie: '1f97a' },
  { id: 'orgullo', label: 'Orgullo', sent: 'Le dijiste que estás orgulloso/a', got: 'está orgulloso/a de vos', lottie: '1f31f' },
]
