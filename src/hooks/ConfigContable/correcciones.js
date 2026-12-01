// Lógica pura de "Correcciones y estados" (Configuración → Sistemas). Sin React
// ni `new Date()` (la fecha se la pasa quien llama).
import { normalizar } from './tabla.js';

// Correcciones disponibles (las de la pantalla original: por ahora una).
export const CORRECCIONES = [
  {
    id: 'permitir-imprimir-autorizaciones',
    label: 'Permitir imprimir más autorizaciones',
    descripcion: 'Habilita volver a imprimir una autorización que ya alcanzó su límite de impresiones.',
  },
];

// Campos por los que se busca en el catálogo de autorizaciones (las 2 pestañas
// de la pantalla original: "No. Autorización" e "ID Afiliado").
export const CAMPOS_BUSQUEDA_AUTORIZACION = [
  { value: 'noAutorizacion', label: 'No. autorización' },
  { value: 'idAfiliado', label: 'ID afiliado' },
];

// Autorizaciones cuyo `campo` contiene `texto` (sin distinguir mayúsculas ni tildes).
export function filtrarAutorizaciones(lista, campo, texto) {
  const q = normalizar(texto.trim());
  return q ? lista.filter((a) => normalizar(a[campo] ?? '').includes(q)) : lista;
}

// Mensaje de error si `texto` no es una autorización existente, o null si lo es.
export function validarNoAutorizacion(texto, lista) {
  const t = texto.trim();
  if (!t) return 'Campo obligatorio';
  return lista.some((a) => a.noAutorizacion === t) ? null : `La autorización ${t} no existe.`;
}

const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const dos = (n) => String(n).padStart(2, '0');

// "DD.MES.AAAA - HH:mm" (ej. 21.AGO.2026 - 07:00), el formato de toda fecha con hora del proyecto.
export function formatoFechaHora(fecha) {
  return `${dos(fecha.getDate())}.${MESES[fecha.getMonth()]}.${fecha.getFullYear()} - ${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`;
}
