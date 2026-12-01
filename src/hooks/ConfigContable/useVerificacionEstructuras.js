'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { verificarTabla } from './validarEstructurasService';

// Recorre `tablas` en orden verificando una por una. `actual` es la tabla en
// curso, `resultados` el último resultado por tabla y `hechas` cuántas van.
// `detener` corta después de la tabla en curso.
export function useVerificacionEstructuras(tablas) {
  const [resultados, setResultados] = useState({});
  const [actual, setActual] = useState(null);
  const [hechas, setHechas] = useState(0);
  const [corriendo, setCorriendo] = useState(false);
  const detenido = useRef(false);

  // Al desmontar (cambiar de pestaña) se corta el recorrido.
  useEffect(() => () => { detenido.current = true; }, []);

  const iniciar = useCallback(async (modo) => {
    detenido.current = false;
    setResultados({});
    setHechas(0);
    setCorriendo(true);
    for (const nombre of tablas) {
      if (detenido.current) break;
      setActual(nombre);
      let resultado;
      try {
        resultado = await verificarTabla(nombre, modo);
      } catch (e) {
        resultado = { ok: false, mensaje: e.message || 'No se pudo verificar.' };
      }
      setResultados((prev) => ({ ...prev, [nombre]: resultado }));
      setHechas((h) => h + 1);
    }
    setActual(null);
    setCorriendo(false);
  }, [tablas]);

  const detener = useCallback(() => { detenido.current = true; }, []);

  return {
    resultados, actual, hechas, corriendo, iniciar, detener,
  };
}
