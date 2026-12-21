// Selección múltiple de documentos por pagar — lógica pura (sin React), probada en
// __tests__/seleccion.test.mjs. Igual que en Comprobantes de egreso: la selección es un Set
// de números que se conserva al paginar y filtrar (las casillas reusan su lógica). Lo propio
// de aquí es qué se puede hacer en lote con lo marcado: contabilizar los borradores e
// imprimir los contabilizados, en los dos casos solo si tienen al menos un ítem.

import { alternar, alternarTodos, estadoTodos } from '../ComprobantesEgreso/seleccion.js';
import { calcularTotales } from './calculos.js';
import { esImprimible, numeroDe } from './impresion.js';

export { alternar, alternarTodos, estadoTodos };

/** Documentos marcados (versión vigente, tomada de `todos`), de menor a mayor número. */
export function documentosMarcados(todos, marcados) {
  return todos.filter((d) => marcados.has(d.numero)).sort((a, b) => numeroDe(a) - numeroDe(b));
}

/**
 * Resumen de lo marcado: cantidad, valor total y qué documentos admite cada acción en lote.
 * @returns {{ cantidad: number, total: number, contabilizables: object[], imprimibles: object[] }}
 */
export function resumenSeleccion(todos, marcados) {
  const lista = documentosMarcados(todos, marcados);
  const total = lista.reduce((acc, d) => acc + calcularTotales(d.items).total, 0);
  return {
    cantidad: lista.length,
    total: Math.round(total * 100) / 100,
    contabilizables: lista.filter((d) => d.estado === 'borrador' && esImprimible(d)),
    imprimibles: lista.filter((d) => d.estado === 'contabilizado' && esImprimible(d)),
  };
}

/** Cuántos de los marcados no están en `visibles` (la página actual): otra página o fuera de los filtros. */
export function fueraDeVista(marcados, visibles) {
  const enVista = new Set(visibles.map((d) => d.numero));
  return [...marcados].filter((n) => !enVista.has(n)).length;
}
