'use client';

import { useEffect, useState } from 'react';
import { logSeguridadService } from './logSeguridadService';

// Entradas del log de seguridad ([] hasta que llegan).
export function useLogSeguridad() {
  const [entradas, setEntradas] = useState([]);

  useEffect(() => {
    let vigente = true;
    logSeguridadService.listar().then((lista) => {
      if (vigente) setEntradas(lista);
    });
    return () => { vigente = false; };
  }, []);

  return entradas;
}
