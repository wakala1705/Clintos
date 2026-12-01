'use client';

import { useCallback, useEffect, useState } from 'react';
import { licenciaService } from './licenciaService';

// Carga el registro de licencia (null mientras llega) y expone `guardar`, que
// devuelve la promesa del servicio para que la pantalla muestre el error si falla.
export function useLicencia() {
  const [licencia, setLicencia] = useState(null);

  useEffect(() => {
    let vigente = true;
    licenciaService.obtener().then((l) => {
      if (vigente) setLicencia(l);
    });
    return () => { vigente = false; };
  }, []);

  const guardar = useCallback(async (nueva) => {
    setLicencia(await licenciaService.guardar(nueva));
  }, []);

  return { licencia, guardar };
}
