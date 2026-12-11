'use client';

import { useEffect, useState } from 'react';
import './PasoDisponibilidad.css';
import { LuCalendarX, LuPencil, LuTriangleAlert } from 'react-icons/lu';
import Button from '@/Components/Button/Button';
import { resultadosPendientes } from '@/hooks/Multiagendamiento/disponibilidad';
import { validarDisponibilidadServicio } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { PASOS } from '@/hooks/Multiagendamiento/pasos';
import { generarFechas } from '@/hooks/Multiagendamiento/recurrencia';
import { disponibilidadVigente, firmaDisponibilidad } from '@/hooks/Multiagendamiento/validaciones';
import EstadoExcepcion from '../EstadoExcepcion/EstadoExcepcion';
import IndicadoresDisponibilidad from '../IndicadoresDisponibilidad/IndicadoresDisponibilidad';
import TablaDisponibilidad from '../TablaDisponibilidad/TablaDisponibilidad';

const IDX_RECURRENCIA = PASOS.findIndex((p) => p.id === 'recurrencia');

// Valida la disponibilidad al entrar y cada vez que cambia un parámetro que
// la afecta (la firma ya no coincide). Mientras calcula muestra las fechas
// candidatas como "pendiente de validación".
export default function PasoDisponibilidad({ borrador, actualizar, irA }) {
  const [filtro, setFiltro] = useState('todas');
  const [error, setError] = useState(false);
  const [intento, setIntento] = useState(0);
  const vigente = disponibilidadVigente(borrador);
  const firma = firmaDisponibilidad(borrador);

  useEffect(() => {
    if (vigente) return undefined;
    let cancelado = false;
    validarDisponibilidadServicio(borrador)
      .then(({ resultados, resumen }) => {
        if (!cancelado) actualizar?.({ type: 'disponibilidad', valor: { firma, resultados, resumen } });
      })
      .catch(() => { if (!cancelado) setError(true); });
    return () => { cancelado = true; };
    // `intento` fuerza una nueva consulta al pulsar "Reintentar".
  }, [vigente, firma, borrador, actualizar, intento]);

  const reintentar = () => { setError(false); setIntento((n) => n + 1); };

  const modificar = () => irA?.(IDX_RECURRENCIA);

  if (!vigente && error) {
    return (
      <EstadoExcepcion
        icono={LuTriangleAlert}
        tono="danger"
        titulo="No se pudo validar la disponibilidad"
        acciones={[{ label: 'Reintentar', onClick: reintentar }]}
      >
        Ocurrió un error al consultar la agenda. Inténtalo de nuevo.
      </EstadoExcepcion>
    );
  }

  if (!vigente) {
    const pendientes = resultadosPendientes(generarFechas(borrador?.recurrencia));
    return (
      <>
        <IndicadoresDisponibilidad silencioso resumen={{ solicitadas: pendientes.length, disponibles: 0, conflictos: 0, estado: 'validando' }} />
        <p className="mag-hint" role="status">{pendientes.length === 1 ? 'Validando disponibilidad de 1 fecha…' : `Validando disponibilidad de ${pendientes.length} fechas…`}</p>
        <TablaDisponibilidad resultados={pendientes} filtro="todas" />
      </>
    );
  }

  const { resultados, resumen } = borrador.disponibilidad;
  if (resumen.estado === 'ninguna') {
    return (
      <>
        <IndicadoresDisponibilidad resumen={resumen} />
        <EstadoExcepcion
          icono={LuCalendarX}
          tono="danger"
          titulo="Ninguna fecha disponible"
          acciones={[{ label: 'Modificar recurrencia', icon: LuPencil, onClick: modificar }]}
        >
          {resumen.solicitadas === 1 ? 'La única fecha solicitada no se puede programar.' : `Ninguna de las ${resumen.solicitadas} fechas se puede programar.`} Cambia el profesional, los días, el horario o el periodo.
        </EstadoExcepcion>
        <TablaDisponibilidad resultados={resultados} filtro={filtro} onFiltro={setFiltro} />
      </>
    );
  }

  return (
    <>
      <IndicadoresDisponibilidad resumen={resumen} />
      <TablaDisponibilidad resultados={resultados} filtro={filtro} onFiltro={setFiltro} />
      <div>
        <Button variant="outline" icon={LuPencil} onClick={modificar}>Modificar recurrencia</Button>
      </div>
    </>
  );
}
