'use client';

import { useCallback, useRef, useState } from 'react';
import { borradorDeEscenario, borradorInicial, borradorReducer } from './borradorReducer';
import { claveBorrador, confirmarProgramacion } from './multiagendamientoService';
import { PASOS } from './pasos';
import { puedeContinuar, textoInvalidacion } from './validaciones';

// `paciente`: el wizard se abre ya con el paciente elegido en el buscador.
function estadoInicial(hoy, paciente = null) {
  const base = borradorInicial(hoy);
  return {
    borrador: paciente ? borradorReducer(base, { type: 'paciente', valor: paciente }) : base, pasoIdx: 0, aviso: null, resultado: null, enviando: false, cambio: null,
  };
}

// Estado del asistente. El borrador se actualiza con el reducer puro
// (borradorReducer) dentro de un único setState funcional, para que el aviso
// de "se restablecieron…" se calcule con el estado más reciente sin efectos.
export function useMultiagendamiento({ hoy, paciente = null }) {
  const [estado, setEstado] = useState(() => estadoInicial(hoy, paciente));
  const { borrador, pasoIdx } = estado;
  const ctx = { hoy };

  // Token de la solicitud en vuelo. Solo se lee/escribe en handlers (nunca en
  // el render): invalidar() hace que la respuesta tardía se ignore.
  const tokenRef = useRef(0);
  const enviandoRef = useRef(false);
  const invalidar = () => { tokenRef.current += 1; enviandoRef.current = false; };

  const actualizar = useCallback((accion) => {
    if (enviandoRef.current) { tokenRef.current += 1; enviandoRef.current = false; }
    setEstado((prev) => {
      const siguiente = borradorReducer(prev.borrador, accion);
      if (siguiente === prev.borrador) return prev.enviando ? { ...prev, enviando: false } : prev;
      const aviso = textoInvalidacion(prev.borrador, siguiente);
      return { ...prev, borrador: siguiente, aviso: aviso ?? prev.aviso, cambio: null, enviando: false };
    });
  }, []);

  const alcanzable = (idx) => PASOS.slice(0, idx).every((p) => puedeContinuar(p.id, borrador, ctx));
  const puede = puedeContinuar(PASOS[pasoIdx].id, borrador, ctx);

  const irA = (idx) => {
    if (idx < 0 || idx >= PASOS.length || !alcanzable(idx)) return;
    setEstado((prev) => ({ ...prev, pasoIdx: idx, aviso: null }));
  };
  const continuar = () => { if (puede) irA(pasoIdx + 1); };
  const atras = () => irA(pasoIdx - 1);

  const aplicarEscenario = (id) => {
    const b = borradorDeEscenario(id);
    if (!b) return;
    invalidar();
    setEstado((prev) => ({
      ...prev,
      enviando: false,
      borrador: { ...b, demo: prev.borrador?.demo },
      pasoIdx: PASOS.findIndex((p) => p.id === 'recurrencia'),
      aviso: null,
      resultado: null,
      cambio: null,
    }));
  };

  const confirmar = async () => {
    if (enviandoRef.current || estado.enviando) return;
    if (!alcanzable(pasoIdx)) return;
    enviandoRef.current = true;
    const token = ++tokenRef.current;
    const vigente = () => tokenRef.current === token;
    setEstado((prev) => ({ ...prev, enviando: true }));
    try {
      const r = await confirmarProgramacion(borrador, { clave: claveBorrador(borrador) });
      if (!vigente()) return;
      enviandoRef.current = false;
      setEstado((prev) => {
        if (r.tipo === 'creada') {
          return {
            ...prev,
            enviando: false,
            cambio: null,
            resultado: { tipo: r.resultado === 'completo' ? 'exito' : 'parcial', programacion: r.programacion, citas: r.citas },
          };
        }
        if (r.tipo === 'cambio') {
          return {
            ...prev,
            enviando: false,
            resultado: null,
            cambio: { antes: prev.borrador?.disponibilidad?.resumen, despues: r.resumen },
            borrador: { ...prev.borrador, disponibilidad: { ...prev.borrador?.disponibilidad, resultados: r.resultados, resumen: r.resumen } },
          };
        }
        return { ...prev, enviando: false, resultado: { tipo: 'error', mensaje: r.mensaje, reintentable: r.reintentable } };
      });
    } catch {
      if (!vigente()) return;
      enviandoRef.current = false;
      setEstado((prev) => ({
        ...prev,
        enviando: false,
        resultado: { tipo: 'error', mensaje: 'Ocurrió un error inesperado. No se creó ninguna cita.' },
      }));
    }
  };

  const volverAModificar = () => {
    invalidar();
    setEstado((prev) => ({
      ...prev,
      enviando: false,
      resultado: null,
      cambio: null,
      pasoIdx: PASOS.findIndex((p) => p.id === 'recurrencia'),
    }));
  };
  // "Nueva programación" vuelve al primer paso con el mismo paciente.
  const reiniciar = () => { invalidar(); setEstado((prev) => estadoInicial(hoy, prev.borrador?.paciente)); };
  const cerrarAviso = () => setEstado((prev) => ({ ...prev, aviso: null }));

  return {
    borrador,
    pasoIdx,
    paso: PASOS[pasoIdx],
    aviso: estado.aviso,
    resultado: estado.resultado,
    enviando: estado.enviando,
    cambio: estado.cambio,
    actualizar,
    irA,
    alcanzable,
    puede,
    continuar,
    atras,
    aplicarEscenario,
    confirmar,
    volverAModificar,
    reiniciar,
    cerrarAviso,
  };
}
