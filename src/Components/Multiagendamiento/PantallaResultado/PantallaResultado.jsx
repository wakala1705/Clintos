'use client';

import './PantallaResultado.css';
import { LuCalendarDays, LuCircleAlert, LuCircleCheck, LuCircleX, LuRefreshCw } from 'react-icons/lu';
import { MOTIVOS } from '@/hooks/Multiagendamiento/disponibilidad';
import { fechaHoraLabel, fechaLabel } from '@/hooks/Multiagendamiento/fechasISO';
import EstadoExcepcion from '../EstadoExcepcion/EstadoExcepcion';

// Resultado de la confirmación: éxito, parcial (con detalle de conflictos) o error.
// .mag-estado* y .mag-table se estilan en shared/shared.css.
export default function PantallaResultado({
  resultado, enviando = false, onConsultar, onReintentar, onModificar, onNueva, onVerEnAgenda,
}) {
  const p = resultado?.programacion;

  if (resultado?.tipo === 'error') {
    return (
      <EstadoExcepcion
        icono={LuCircleX}
        tono="danger"
        titulo="No se pudo crear la programación"
        role="alert"
        acciones={[
          { label: 'Reintentar', icon: LuRefreshCw, onClick: onReintentar, disabled: enviando },
          { label: 'Modificar programación', variant: 'outline', onClick: onModificar, disabled: enviando },
        ]}
      >
        {resultado.mensaje?.includes('No se creó ninguna cita') ? '' : 'No se creó ninguna cita. '}{resultado.mensaje} Puedes reintentar de forma segura: no se duplicarán citas.
      </EstadoExcepcion>
    );
  }

  const parcial = resultado?.tipo === 'parcial';
  const citas = resultado?.citas ?? [];
  const nCreadas = p?.creadas ?? 0;
  const nOmitidas = p?.omitidas ?? 0;
  const citasTxt = (n) => (n === 1 ? '1 cita' : `${n} citas`);
  const primera = citas[0];
  const ultima = citas[citas.length - 1];
  return (
    <EstadoExcepcion
      icono={parcial ? LuCircleAlert : LuCircleCheck}
      tono={parcial ? 'warn' : 'success'}
      role="status"
      detalle={parcial ? (
          <details className="mag-res-detalle">
            <summary>Ver detalle de conflictos ({p?.omitidas})</summary>
            <div className="mag-table-wrap">
              <table className="mag-table" aria-label="Fechas omitidas">
                <thead><tr><th>Fecha</th><th>Hora</th><th>Motivo</th></tr></thead>
                <tbody>
                  {(p?.conflictos ?? []).map((c) => (
                    <tr key={`${c.fecha}-${c.hora}`}><td>{fechaLabel(c.fecha)}</td><td>{c.hora}</td><td>{MOTIVOS[c.motivo]}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
      ) : null}
      titulo={parcial ? 'Programación creada parcialmente' : 'Programación creada'}
      acciones={[
        { label: 'Ver en agenda', icon: LuCalendarDays, onClick: () => onVerEnAgenda?.(p?.id) },
        { label: 'Consultar programación', variant: 'outline', onClick: () => onConsultar?.(p?.id) },
        { label: 'Nueva programación', variant: 'outline', onClick: onNueva },
      ]}
    >
      {parcial
        ? `${nCreadas === 1 ? 'Se creó' : 'Se crearon'} ${citasTxt(nCreadas)} y se ${nOmitidas === 1 ? 'omitió' : 'omitieron'} ${nOmitidas} por ${nOmitidas === 1 ? 'conflicto' : 'conflictos'} de disponibilidad.`
        : `${nCreadas === 1 ? 'Se creó' : 'Se crearon'} ${citasTxt(nCreadas)} para ${p?.paciente?.nombre}.`}
      {' '}
      <span className="mag-res-meta">
        <strong>{p?.id}</strong>
        {primera && <> · Primera cita: {fechaHoraLabel(primera.fecha, primera.hora)}</>}
        {ultima && <> · Última cita: {fechaHoraLabel(ultima.fecha, ultima.hora)}</>}
      </span>
    </EstadoExcepcion>
  );
}
