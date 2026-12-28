import { useSyncExternalStore } from 'react';
import { COLUMNAS_DEFAULT, parseColumnas } from './columnas';

// Preferencias de Facturas de venta que se recuerdan entre visitas (mismo patrón que
// hooks/DocumentosPorPagar/vistaPrefs.js): modo de vista, divisor y columnas opcionales.
const MODO_KEY = 'clintos-facturas-venta-vista-modo';
const RATIO_KEY = 'clintos-facturas-venta-split-ratio';
const COLUMNAS_KEY = 'clintos-facturas-venta-columnas';

// Lista por defecto (a pedido): toda la altura para la tabla y el detalle en un modal.
const MODO_DEFAULT = 'lista';
export const SPLIT_RATIO_DEFAULT = 50;

const listeners = new Set();

function read(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // localStorage puede no estar disponible (modo privado, SSR).
  }
  listeners.forEach((callback) => callback());
}

function subscribe(callback) {
  listeners.add(callback);
  window.addEventListener('storage', callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener('storage', callback);
  };
}

function getModo() {
  const v = read(MODO_KEY);
  return v === 'lista' || v === 'dividida' ? v : MODO_DEFAULT;
}

function getRatio() {
  const n = Number(read(RATIO_KEY));
  return n > 0 && n < 100 ? n : SPLIT_RATIO_DEFAULT;
}

// Se cachea por el texto guardado: useSyncExternalStore exige el mismo objeto si nada cambió.
let columnasCache = { raw: null, value: COLUMNAS_DEFAULT };
function getColumnas() {
  const raw = read(COLUMNAS_KEY);
  if (raw !== columnasCache.raw) columnasCache = { raw, value: parseColumnas(raw) };
  return columnasCache.value;
}

export const setVistaModo = (modo) => write(MODO_KEY, modo);
export const setSplitRatio = (ratio) => write(RATIO_KEY, Math.round(ratio * 10) / 10);
export const setColumnasVisibles = (visibles) => write(COLUMNAS_KEY, JSON.stringify(visibles));

export const useVistaModo = () => useSyncExternalStore(subscribe, getModo, () => MODO_DEFAULT);
export const useSplitRatio = () => useSyncExternalStore(subscribe, getRatio, () => SPLIT_RATIO_DEFAULT);
export const useColumnasVisibles = () => useSyncExternalStore(subscribe, getColumnas, () => COLUMNAS_DEFAULT);
