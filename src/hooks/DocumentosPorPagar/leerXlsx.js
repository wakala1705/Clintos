// Lector mínimo de .xlsx (sin dependencias) — probado en __tests__/leerXlsx.test.mjs.
// Un .xlsx es un ZIP con XML adentro: se descomprime con DecompressionStream('deflate-raw')
// (nativo en el navegador y en Node) y se leen solo los valores de las celdas.
// No lee fórmulas (usa su último valor calculado), estilos ni formato: una fecha llega como
// el número de serie de Excel y quien la usa decide convertirla (ver importar.js).

const u16 = (b, o) => b[o] | (b[o + 1] << 8);
const u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;

/** Entradas del ZIP: nombre → { metodo, datos comprimidos }. */
function entradasZip(bytes) {
  let fin = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i -= 1) {
    if (u32(bytes, i) === 0x06054b50) { fin = i; break; }
  }
  if (fin === -1) throw new Error('no es un archivo .xlsx válido');
  const total = u16(bytes, fin + 10);
  let p = u32(bytes, fin + 16);
  const nombres = new TextDecoder();
  const entradas = new Map();
  for (let n = 0; n < total; n += 1) {
    if (u32(bytes, p) !== 0x02014b50) throw new Error('el .xlsx está dañado');
    const metodo = u16(bytes, p + 10);
    const tamano = u32(bytes, p + 20);
    const largoNombre = u16(bytes, p + 28);
    const local = u32(bytes, p + 42);
    const nombre = nombres.decode(bytes.subarray(p + 46, p + 46 + largoNombre));
    const inicio = local + 30 + u16(bytes, local + 26) + u16(bytes, local + 28);
    entradas.set(nombre, { metodo, datos: bytes.subarray(inicio, inicio + tamano) });
    p += 46 + largoNombre + u16(bytes, p + 30) + u16(bytes, p + 32);
  }
  return entradas;
}

async function texto(entradas, nombre) {
  const e = entradas.get(nombre);
  if (!e) return null;
  if (e.metodo === 0) return new TextDecoder().decode(e.datos);
  if (e.metodo !== 8) throw new Error('el .xlsx usa una compresión no soportada');
  const stream = new Blob([e.datos]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(stream).text();
}

const ENTIDADES = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const decodificar = (s) => s
  .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
    return ENTIDADES[e] ?? m;
  })
  .replace(/_x([0-9a-f]{4})_/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));

// Prefijo de namespace opcional: OpenXML SDK (p. ej. el reporte de la DIAN) escribe <x:sheet>,
// <x:row>, <x:c>… en vez de <sheet>, <row>, <c>. Mismo significado.
const P = '(?:\\w+:)?';
const re = (fuente, flags = 'g') => new RegExp(fuente.replaceAll('<', `<${P}`).replaceAll(`<${P}/`, `</${P}`), flags);

const atributos = (s) => Object.fromEntries([...s.matchAll(/([\w:]+)="([^"]*)"/g)].map(([, k, v]) => [k, decodificar(v)]));

/** Texto de un <si> o <is>: todos sus <t>, sin la guía fonética (<rPh>). */
const RE_RPH = re('<rPh\\b[\\s\\S]*?</rPh>');
const RE_T = re('<t\\b[^>]*>([\\s\\S]*?)</t>');
const textoRico = (xml) => [...xml.replace(RE_RPH, '').matchAll(RE_T)]
  .map(([, t]) => decodificar(t)).join('');

/** 'AB12' → 27 (columna base 0). */
function columna(ref) {
  let n = 0;
  for (const ch of ref.match(/^[A-Z]+/i)?.[0].toUpperCase() ?? '') n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

const RE_ROW = re('<row\\b([^>]*?)(?:/>|>([\\s\\S]*?)</row>)');
const RE_C = re('<c\\b([^>]*?)(?:/>|>([\\s\\S]*?)</c>)');
const RE_V = re('<v\\b[^>]*>([\\s\\S]*?)</v>', '');

function leerHoja(xml, compartidos) {
  const filas = [];
  for (const [, attrsFila, contenido = ''] of xml.matchAll(RE_ROW)) {
    const r = Number(atributos(attrsFila).r) || filas.length + 1;
    const fila = [];
    for (const [, attrsCelda, interior = ''] of contenido.matchAll(RE_C)) {
      const a = atributos(attrsCelda);
      const v = interior.match(RE_V)?.[1];
      let valor;
      if (a.t === 'inlineStr') valor = textoRico(interior);
      else if (v === undefined) continue;
      else if (a.t === 's') valor = compartidos[Number(v)] ?? '';
      else if (a.t === 'b') valor = v === '1';
      else if (a.t === 'str' || a.t === 'e' || a.t === 'd') valor = decodificar(v);
      else valor = Number(v);
      fila[a.r ? columna(a.r) : fila.length] = valor;
    }
    filas[r - 1] = Array.from(fila, (c) => (c === undefined ? '' : c));
  }
  return Array.from(filas, (f) => f ?? []);
}

/**
 * Hojas del libro, en orden: [{ nombre, filas }], donde `filas` es una matriz de valores
 * (string, number o boolean; '' en las celdas vacías). Las filas vacías quedan como [].
 * @param {ArrayBuffer | Uint8Array} datos contenido del archivo
 * @returns {Promise<Array<{ nombre: string, filas: Array<Array<string | number | boolean>> }>>}
 */
export async function leerXlsx(datos) {
  const bytes = datos instanceof Uint8Array ? datos : new Uint8Array(datos);
  if (bytes.length < 4 || u32(bytes, 0) !== 0x04034b50) throw new Error('no es un archivo .xlsx válido');
  const entradas = entradasZip(bytes);
  const libro = await texto(entradas, 'xl/workbook.xml');
  const rels = await texto(entradas, 'xl/_rels/workbook.xml.rels');
  if (!libro || !rels) throw new Error('no es un libro de Excel válido');

  const destinos = Object.fromEntries([...rels.matchAll(re('<Relationship\\b([^>]*)/?>'))].map(([, s]) => {
    const a = atributos(s);
    return [a.Id, a.Target.startsWith('/') ? a.Target.slice(1) : `xl/${a.Target}`];
  }));
  const ss = await texto(entradas, 'xl/sharedStrings.xml');
  const compartidos = ss ? [...ss.matchAll(re('<si\\b[^>]*>([\\s\\S]*?)</si>'))].map(([, si]) => textoRico(si)) : [];

  const hojas = [];
  for (const [, s] of libro.matchAll(re('<sheet\\b([^>]*)/?>'))) {
    const a = atributos(s);
    const id = a['r:id'] ?? Object.entries(a).find(([k]) => k.endsWith(':id'))?.[1];
    const xml = await texto(entradas, destinos[id]);
    hojas.push({ nombre: a.name, filas: xml ? leerHoja(xml, compartidos) : [] });
  }
  return hojas;
}
