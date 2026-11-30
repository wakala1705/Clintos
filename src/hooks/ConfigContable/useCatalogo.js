'use client';

import { useCallback, useEffect, useState } from 'react';
import { configContableService } from './configContableService';

// Carga un catálogo y expone sus acciones. Cada acción devuelve la promesa
// del servicio para que el formulario pueda mostrar el error si falla.
export function useCatalogo(catalogo) {
  const [estado, setEstado] = useState({ catalogo: null, filas: [] });

  useEffect(() => {
    let vigente = true;
    configContableService.listar(catalogo).then((filas) => {
      if (vigente) setEstado({ catalogo, filas });
    });
    return () => { vigente = false; };
  }, [catalogo]);

  const recargar = useCallback(async () => {
    const filas = await configContableService.listar(catalogo);
    setEstado({ catalogo, filas });
  }, [catalogo]);

  const crear = useCallback(async (fila) => {
    await configContableService.crear(catalogo, fila);
    await recargar();
  }, [catalogo, recargar]);

  const actualizar = useCallback(async (original, fila) => {
    await configContableService.actualizar(catalogo, original, fila);
    await recargar();
  }, [catalogo, recargar]);

  const borrar = useCallback(async (fila) => {
    await configContableService.borrar(catalogo, fila);
    await recargar();
  }, [catalogo, recargar]);

  // Mientras llega la primera lista del catálogo activo no hay filas válidas.
  const cargando = estado.catalogo !== catalogo;
  return {
    filas: cargando ? [] : estado.filas, cargando, crear, actualizar, borrar,
  };
}

// Carga otros catálogos de los que depende uno (ej. Clases usa los Tipos de
// artículo): devuelve { [id]: filas }, vacío hasta que llegan. `ids` debe ser
// una lista estable (la del catálogo), no un arreglo nuevo en cada render.
export function useCatalogosRelacionados(ids) {
  const [cargados, setCargados] = useState({});

  useEffect(() => {
    if (!ids?.length) return undefined;
    let vigente = true;
    Promise.all(ids.map((id) => configContableService.listar(id))).then((listas) => {
      if (vigente) setCargados(Object.fromEntries(ids.map((id, i) => [id, listas[i]])));
    });
    return () => { vigente = false; };
  }, [ids]);

  return cargados;
}
