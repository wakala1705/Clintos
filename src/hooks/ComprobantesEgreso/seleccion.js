// Selección múltiple de comprobantes de egreso — lógica pura (sin React), probada en
// __tests__/seleccion.test.mjs. La selección es un Set de números de comprobante: se
// mantiene al cambiar de página o de filtros, y el total siempre suma lo marcado.

import { calcularTotales } from './totales.js';
import { numeroDe } from './impresion.js';

/** Marca o desmarca un comprobante. No muta: devuelve un Set nuevo. */
export function alternar(marcados, numero) {
  const s = new Set(marcados);
  if (s.has(numero)) s.delete(numero);
  else s.add(numero);
  return s;
}

/**
 * Estado de la casilla del encabezado para los comprobantes visibles (la página actual).
 * @returns {'ninguno' | 'algunos' | 'todos'}
 */
export function estadoTodos(marcados, visibles) {
  if (visibles.length === 0) return 'ninguno';
  const n = visibles.filter((c) => marcados.has(c.numero)).length;
  if (n === 0) return 'ninguno';
  return n === visibles.length ? 'todos' : 'algunos';
}

/**
 * Casilla del encabezado: si todos los visibles están marcados los desmarca; si no, los
 * marca todos. Lo marcado en otras páginas no se toca.
 */
export function alternarTodos(marcados, visibles) {
  const s = new Set(marcados);
  if (estadoTodos(marcados, visibles) === 'todos') visibles.forEach((c) => s.delete(c.numero));
  else visibles.forEach((c) => s.add(c.numero));
  return s;
}

/**
 * Comprobantes marcados (versión vigente, tomada de `todos`), de menor a mayor número.
 * Un número marcado que ya no existe se ignora.
 */
export function comprobantesMarcados(todos, marcados) {
  return todos.filter((c) => marcados.has(c.numero)).sort((a, b) => numeroDe(a) - numeroDe(b));
}

/** Cantidad y valor total (suma del total egreso) de los comprobantes marcados. */
export function resumenSeleccion(todos, marcados) {
  const lista = comprobantesMarcados(todos, marcados);
  const total = lista.reduce((acc, c) => acc + calcularTotales(c).egreso, 0);
  return { items: lista.length, total: Math.round(total * 100) / 100 };
}
