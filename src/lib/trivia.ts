// Trivia: temas de fábrica para arrancar. Los temas propios se cargan desde la web
// (Juegos → Trivia → Cargar un tema) y se guardan como 'trivtopic'.
// La primera opción de cada pregunta es la correcta: al jugar se mezclan.

export type TQ = { id: string; q: string; options: string[]; answer: number; note?: string }
export type Topic = { id: string; name: string; emoji: string; questions: TQ[]; builtin?: boolean; author?: string }

const t = (id: string, name: string, emoji: string, list: [string, string, string, string?, string?][]): Topic => ({
  id, name, emoji, builtin: true,
  questions: list.map(([q, right, w1, w2, note], i) => ({ id: `${id}-${i}`, q, options: [right, w1, ...(w2 ? [w2] : [])], answer: 0, note })),
})

export const BUILTIN_TOPICS: Topic[] = [
  t('arg', 'Argentina', '🇦🇷', [
    ['¿Cuál es el ave nacional de Argentina?', 'El hornero', 'El cóndor', 'El ñandú', 'Hace su casa de barro.'],
    ['¿En qué provincia están las Cataratas del Iguazú?', 'Misiones', 'Corrientes', 'Salta'],
    ['¿Cuál es la montaña más alta de América?', 'El Aconcagua', 'El Fitz Roy', 'El Lanín', 'Está en Mendoza y mide casi 7.000 metros.'],
    ['¿Qué se celebra el 25 de mayo?', 'La Revolución de Mayo de 1810', 'La Independencia', 'El Día de la Bandera', 'La Independencia es el 9 de julio de 1816.'],
    ['¿Quién creó la bandera argentina?', 'Manuel Belgrano', 'José de San Martín', 'Domingo F. Sarmiento'],
    ['¿En qué ciudad está el Glaciar Perito Moreno?', 'Cerca de El Calafate', 'Cerca de Ushuaia', 'Cerca de Bariloche'],
    ['¿Qué se come tradicionalmente el 29 de cada mes?', 'Ñoquis', 'Empanadas', 'Locro'],
    ['¿Cuántas provincias tiene Argentina?', '23', '24', '22', 'Son 23 provincias más la Ciudad Autónoma de Buenos Aires.'],
    ['¿En qué año ganó Argentina su tercer Mundial de fútbol?', '2022', '2018', '1986'],
    ['¿Cuál es la ciudad más austral del país?', 'Ushuaia', 'Río Gallegos', 'Puerto Madryn'],
  ]),
  t('animales', 'Animales', '🐾', [
    ['¿Cuántos corazones tiene un pulpo?', 'Tres', 'Uno', 'Dos'],
    ['¿Cuál es el animal más grande que existió?', 'La ballena azul', 'El megalodón', 'El brontosaurio'],
    ['¿Cuál es el único pájaro que puede volar hacia atrás?', 'El colibrí', 'La golondrina', 'El búho'],
    ['¿Qué animal duerme alrededor de 20 horas por día?', 'El koala', 'El perezoso', 'El gato'],
    ['¿Por qué los flamencos son rosados?', 'Por lo que comen', 'Por el sol', 'Nacen así', 'Nacen grisáceos y se vuelven rosados por los pigmentos de su comida.'],
    ['¿Cuál es el roedor más grande del mundo?', 'El carpincho', 'El castor', 'La vizcacha'],
    ['¿Qué animal se toma de la mano para dormir y no separarse?', 'La nutria marina', 'El pingüino', 'El panda'],
    ['¿Cuál es el felino más grande de América?', 'El yaguareté', 'El puma', 'El ocelote'],
    ['¿De qué color es la lengua de la jirafa?', 'Azul oscura, casi negra', 'Rosada', 'Roja'],
    ['¿Cuántas patas tiene una araña?', 'Ocho', 'Seis', 'Diez'],
  ]),
  t('cine', 'Cine y series', '🎬', [
    ['¿Qué película argentina ganó el Oscar en 2010?', 'El secreto de sus ojos', 'Relatos salvajes', 'Nueve reinas'],
    ['¿Cómo se llama el muñeco vaquero de Toy Story?', 'Woody', 'Buzz', 'Jessie'],
    ['¿En qué serie aparece el "Upside Down"?', 'Stranger Things', 'Dark', 'Black Mirror'],
    ['¿Quién dirigió "El viaje de Chihiro"?', 'Hayao Miyazaki', 'Isao Takahata', 'Makoto Shinkai'],
    ['En "Up", ¿cómo levanta vuelo la casa?', 'Con globos', 'Con un cohete', 'Con un tornado'],
    ['¿Cómo se llama la cafetería de "Friends"?', 'Central Perk', 'Monk\'s', 'Luke\'s'],
    ['¿Qué emoción es de color azul en "Intensa-Mente"?', 'Tristeza', 'Miedo', 'Desagrado'],
    ['¿En qué casa de Hogwarts está Harry Potter?', 'Gryffindor', 'Ravenclaw', 'Hufflepuff'],
    ['¿Qué película animada transcurre en el Día de Muertos?', 'Coco', 'Encanto', 'Luca'],
    ['¿Cómo se llama el ogro verde más famoso del cine?', 'Shrek', 'Fiona', 'Grinch'],
  ]),
  t('musica', 'Música', '🎵', [
    ['¿Quién fue el cantante de Soda Stereo?', 'Gustavo Cerati', 'Charly García', 'Fito Páez'],
    ['¿Cuántas cuerdas tiene una guitarra criolla?', 'Seis', 'Cuatro', 'Siete'],
    ['¿De qué país era la banda ABBA?', 'Suecia', 'Noruega', 'Dinamarca'],
    ['¿Qué instrumento tocaba Astor Piazzolla?', 'El bandoneón', 'El piano', 'El violín'],
    ['¿Con qué artista grabó Bizarrap la session que batió récords en 2023?', 'Shakira', 'Quevedo', 'Nicki Nicole'],
    ['¿Quién canta "Ojitos lindos" con Bomba Estéreo?', 'Bad Bunny', 'J Balvin', 'Ozuna'],
    ['¿Cuántas teclas tiene un piano clásico?', '88', '76', '100'],
    ['¿Cómo se llamaba la banda de Freddie Mercury?', 'Queen', 'The Who', 'Pink Floyd'],
    ['¿De qué provincia era Mercedes Sosa?', 'Tucumán', 'Salta', 'Jujuy'],
    ['¿Qué banda grabó "Here Comes the Sun"?', 'The Beatles', 'The Rolling Stones', 'Oasis'],
  ]),
  t('ciencia', 'Ciencia y espacio', '🔭', [
    ['¿Cuál es el planeta más grande del sistema solar?', 'Júpiter', 'Saturno', 'Neptuno'],
    ['¿Cuántos huesos tiene un adulto?', '206', '186', '256'],
    ['¿Qué gas toman las plantas para hacer la fotosíntesis?', 'Dióxido de carbono', 'Oxígeno', 'Nitrógeno'],
    ['¿Cuánto tarda la luz del Sol en llegar a la Tierra?', 'Unos 8 minutos', 'Unos 8 segundos', 'Unas 8 horas'],
    ['¿Cuál es el planeta más cercano al Sol?', 'Mercurio', 'Venus', 'Marte'],
    ['¿Qué metal es líquido a temperatura ambiente?', 'El mercurio', 'El plomo', 'El estaño'],
    ['¿A qué temperatura hierve el agua a nivel del mar?', '100 °C', '90 °C', '120 °C'],
    ['¿Qué planeta tiene los anillos más conocidos?', 'Saturno', 'Urano', 'Júpiter'],
    ['¿Cuál es el órgano más grande del cuerpo?', 'La piel', 'El hígado', 'El cerebro'],
    ['¿Cómo se llama nuestra galaxia?', 'La Vía Láctea', 'Andrómeda', 'Orión'],
  ]),
  t('mundo', 'Geografía', '🌍', [
    ['¿Cuál es la capital de Australia?', 'Canberra', 'Sídney', 'Melbourne'],
    ['¿Cuál es el río más caudaloso del mundo?', 'El Amazonas', 'El Nilo', 'El Paraná'],
    ['¿En qué país está Machu Picchu?', 'Perú', 'Bolivia', 'Ecuador'],
    ['¿Cuál es el país más grande del mundo?', 'Rusia', 'Canadá', 'China'],
    ['¿Cuál es la capital de Japón?', 'Tokio', 'Kioto', 'Osaka'],
    ['¿Qué océano es el más grande?', 'El Pacífico', 'El Atlántico', 'El Índico'],
    ['¿En qué país se habla portugués además de Portugal, en Sudamérica?', 'Brasil', 'Uruguay', 'Paraguay'],
    ['¿Cuál es el desierto cálido más grande del mundo?', 'El Sahara', 'Atacama', 'Gobi'],
    ['¿Qué país tiene forma de bota?', 'Italia', 'Grecia', 'Chile'],
    ['¿Cuál es la capital de Canadá?', 'Ottawa', 'Toronto', 'Montreal'],
  ]),
]

/** Mezcla estable según una semilla (cada persona ve las opciones en el mismo orden siempre). */
export function shuffled<T>(arr: T[], seed: string): T[] {
  const a = arr.map((x, i) => ({ x, k: hashStr(seed + i) }))
  return a.sort((p, q) => p.k - q.k).map((p) => p.x)
}
export function hashStr(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return (h >>> 0) / 4294967296
}
