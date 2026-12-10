'use client';

import { useEffect, useState } from 'react';

/**
 * Carga asíncrona identificada por `clave`: al cambiar la clave vuelve a
 * cargar y mientras tanto `datos` es null. Descarta respuestas de claves viejas.
 * `cargar` suele ser un closure nuevo en cada render: por eso la dependencia
 * del efecto es solo `clave`.
 */
export function useCargaAsync(cargar, clave) {
  const [estado, setEstado] = useState({ clave: null, datos: null, error: null });

  useEffect(() => {
    let cancelado = false;
    cargar()
      .then((datos) => { if (!cancelado) setEstado({ clave, datos, error: null }); })
      .catch((error) => { if (!cancelado) setEstado({ clave, datos: null, error }); });
    return () => { cancelado = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  const vigente = estado.clave === clave;
  return {
    datos: vigente ? estado.datos : null,
    cargando: !vigente,
    error: vigente ? estado.error : null,
  };
}
