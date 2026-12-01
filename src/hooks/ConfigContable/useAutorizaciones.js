'use client';

import { useEffect, useState } from 'react';
import { correccionesService } from './correccionesService';

// Autorizaciones del catálogo ([] hasta que llegan).
export function useAutorizaciones() {
  const [autorizaciones, setAutorizaciones] = useState([]);

  useEffect(() => {
    let vigente = true;
    correccionesService.listarAutorizaciones().then((lista) => {
      if (vigente) setAutorizaciones(lista);
    });
    return () => { vigente = false; };
  }, []);

  return autorizaciones;
}
