// Helpers puros de las tablas de Configuración → catálogos (sin React).

// Quita tildes para que la búsqueda no distinga "Período" de "Periodo".
export function normalizar(texto) {
  return Array.from(String(texto).normalize('NFD'))
    .filter((ch) => {
      const code = ch.codePointAt(0);
      return code < 0x300 || code > 0x36f;
    })
    .join('')
    .toLowerCase();
}

// Texto de una celda: `render` de la columna o el valor crudo.
export const celda = (col, fila, ctx) => (col.render ? col.render(fila, ctx) : fila[col.key] ?? '');

// `campos` de un catálogo: una lista fija, o una función de { filas } cuando sus opciones dependen de los datos (ej. otras bodegas).
export const resolverCampos = (campos, ctx) => (typeof campos === 'function' ? campos(ctx) : campos);

// Encabezado de 1 o 2 niveles: las columnas con `grupo` contiguo comparten una
// celda superior (colSpan); el resto ocupa las dos filas (rowSpan). Devuelve
// `{ fila1: null }` si ninguna columna tiene grupo (encabezado de 1 nivel).
export function armarEncabezado(columnas) {
  if (!columnas.some((c) => c.grupo)) return { fila1: null };
  const fila1 = [];
  columnas.forEach((col) => {
    const ultimo = fila1[fila1.length - 1];
    if (col.grupo && ultimo?.grupo === col.grupo) ultimo.span += 1;
    else fila1.push({ grupo: col.grupo, col, span: 1 });
  });
  return { fila1 };
}
