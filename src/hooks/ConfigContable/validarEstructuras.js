// Lógica pura de "Validar estructuras" (Configuración → Sistemas): las tablas
// que se pueden verificar y el filtro de la lista. Sin React.
import { normalizar } from './tabla.js';

// Nombres de tabla de la pantalla original (los visibles; la lista seguía con
// scroll). Con backend esta lista la daría el servidor.
export const TABLAS_ESTRUCTURA = [
  'AAUT', 'AAUTS', 'AEC', 'AFI', 'AFIAA', 'AFIDOC', 'AFIDOCHC',
  'AFIEE', 'AFIES', 'AFIIA', 'AFIM', 'AFIN', 'AFINOP', 'AFIPE',
];

// Modos de verificación (los dos botones de la pantalla original): solo la
// estructura de la tabla, o además una lectura de sus registros.
export const MODOS_VERIFICACION = {
  estructura: 'Verificar estructuras',
  lectura: 'Verificar con lectura',
};

// Tablas cuyo nombre contiene `texto` (sin distinguir mayúsculas ni tildes).
export function filtrarTablas(tablas, texto) {
  const q = normalizar(texto.trim());
  return q ? tablas.filter((t) => normalizar(t).includes(q)) : tablas;
}

// Porcentaje (0-100, entero) de `hechas` sobre `total`; 0 si no hay tablas.
export function porcentaje(hechas, total) {
  return total === 0 ? 0 : Math.round((hechas / total) * 100);
}
