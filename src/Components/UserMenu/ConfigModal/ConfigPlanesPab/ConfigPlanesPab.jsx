'use client';

import { useState } from 'react';
import './ConfigPlanesPab.css';
import ConfigCatalogoDetalle from '../ConfigCatalogoDetalle/ConfigCatalogoDetalle';
import { useCatalogo } from '@/hooks/ConfigContable/useCatalogo';
import {
  CONDICIONES_PAB, PAB, descripcionTarifa, SERVICIOS_PAB, TARIFAS_PAB,
} from '@/hooks/ConfigContable/planesPab';

// Planes de Atención Básica (PAB): 4 tablas encadenadas en una cuadrícula. Arriba,
// la lista de PAB y las tarifas del PAB elegido; abajo, sus servicios y las
// condiciones del servicio elegido. Cada tabla es un ConfigCatalogoDetalle
// (Nuevo + menú "⋯" Editar/Borrar); la selección la lleva esta pantalla.
export default function ConfigPlanesPab() {
  const {
    filas, crear, actualizar, borrar,
  } = useCatalogo('pab');
  const [pabId, setPabId] = useState(null);
  const [servicioId, setServicioId] = useState(null);

  // Si no hay elegido (o el elegido ya no existe), se muestra el primero.
  const pab = filas.find((f) => f.idPab === pabId) ?? filas[0] ?? null;
  const servicios = pab?.servicios ?? [];
  const servicio = servicios.find((s) => s.idServicio === servicioId) ?? servicios[0] ?? null;

  // La lista de PAB llega completa desde ConfigCatalogoDetalle: se compara con lo
  // guardado para saber qué crear, actualizar o borrar.
  async function guardarPabs(lista) {
    const previos = new Map(filas.map((f) => [f.idPab, f]));
    const nuevos = new Set(lista.map((f) => f.idPab));
    for (const f of lista) {
      const previo = previos.get(f.idPab);
      // Al crear, el formulario pide la tarifa inicial: pasa a la tabla de tarifas del PAB.
      if (!previo) {
        const { idTarifa, ...pabNuevo } = f;
        await crear({ ...pabNuevo, tarifas: [{ idTarifa, descripcion: descripcionTarifa(idTarifa) }] });
      }
      else if (previo !== f) await actualizar(previo, f);
    }
    for (const previo of filas) if (!nuevos.has(previo.idPab)) await borrar(previo);
  }

  const guardarTarifas = (tarifas) => actualizar(pab, { ...pab, tarifas });
  const guardarServicios = (lista) => actualizar(pab, { ...pab, servicios: lista });
  const guardarCondiciones = (condiciones) => actualizar(pab, {
    ...pab,
    servicios: servicios.map((s) => (s.idServicio === servicio.idServicio ? { ...s, condiciones } : s)),
  });

  return (
    <div className="cfg-pab">
      <div className="cfg-pab-fila cfg-pab-arriba">
        <div className="cfg-pab-caja">
          <ConfigCatalogoDetalle
            detalle={PAB}
            filas={filas}
            contexto={{}}
            seleccion={pab?.idPab}
            onSeleccionar={(id) => { setPabId(id); setServicioId(null); }}
            onGuardarLista={guardarPabs}
          />
        </div>
        <div className="cfg-pab-caja">
          {pab ? (
            <ConfigCatalogoDetalle
              key={pab.idPab}
              detalle={TARIFAS_PAB}
              filas={pab.tarifas ?? []}
              nombreMaestro={pab.idPab}
              contexto={{}}
              maestro={pab}
              onGuardarLista={guardarTarifas}
            />
          ) : <p className="cfg-cat-vacio">Crea un PAB para configurar sus tarifas.</p>}
        </div>
      </div>

      <div className="cfg-pab-fila cfg-pab-abajo">
        <div className="cfg-pab-caja">
          {pab ? (
            <ConfigCatalogoDetalle
              key={pab.idPab}
              detalle={SERVICIOS_PAB}
              filas={servicios}
              nombreMaestro={pab.idPab}
              contexto={{}}
              maestro={pab}
              seleccion={servicio?.idServicio}
              onSeleccionar={setServicioId}
              onGuardarLista={guardarServicios}
            />
          ) : <p className="cfg-cat-vacio">Crea un PAB para configurar sus servicios.</p>}
        </div>
        <div className="cfg-pab-caja">
          {servicio ? (
            <ConfigCatalogoDetalle
              key={`${pab.idPab}-${servicio.idServicio}`}
              detalle={CONDICIONES_PAB}
              filas={servicio.condiciones ?? []}
              nombreMaestro={servicio.idServicio}
              contexto={{}}
              maestro={servicio}
              onGuardarLista={guardarCondiciones}
            />
          ) : <p className="cfg-cat-vacio">Elige un servicio para ver sus condiciones.</p>}
        </div>
      </div>
    </div>
  );
}
