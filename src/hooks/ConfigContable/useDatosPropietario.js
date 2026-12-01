'use client';

import { useCallback, useEffect, useState } from 'react';
import { datosPropietarioService } from './datosPropietarioService';

// Carga la ficha del propietario (null mientras llega) y expone `guardar`, que
// devuelve la promesa del servicio para que la pantalla muestre el error si falla.
export function useDatosPropietario() {
  const [datos, setDatos] = useState(null);

  useEffect(() => {
    let vigente = true;
    datosPropietarioService.obtener().then((d) => {
      if (vigente) setDatos(d);
    });
    return () => { vigente = false; };
  }, []);

  const guardar = useCallback(async (nuevos) => {
    setDatos(await datosPropietarioService.guardar(nuevos));
  }, []);

  return { datos, guardar };
}
