'use client';

import './PantallaResultado.css';
import { LuCircleAlert, LuCircleCheck, LuCircleX, LuRefreshCw } from 'react-icons/lu';
import { MOTIVOS } from '@/hooks/Multiagendamiento/disponibilidad';
import { fechaHoraLabel, fechaLabel } from '@/hooks/Multiagendamiento/fechasISO';
import EstadoExcepcion from '../EstadoExcepcion/EstadoExcepcion';

// Resultado de la confirmación: éxito, parcial (con detalle de conflictos) o error.
// .mag-estado* y .mag-table se estilan en shared/shared.css.
export default function PantallaResultado({
  resultado, enviando = false, onConsultar, onReintentar, onModificar, onNueva,
}) {
  const p = resultado?.programacion;

  if (resultado?.tipo === 'error') {
    return (
      <EstadoExcepcion
        icono={LuCircleX}
        tono="danger"
        titulo="No se pudo crear la programación"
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
  const primera = citas[0];
  const ultima = citas[citas.length - 1];
  return (
    <EstadoExcepcion
      icono={parcial ? LuCircleAlert : LuCircleCheck}
      tono={parcial ? 'warn' : 'success'}
      role="status"
      titulo={parcial ? 'Programación creada parcialmente' : 'Programación creada'}
      acciones={[
        { label: 'Consultar programación', onClick: () => onConsultar?.(p?.id) },
        { label: 'Nueva programación', variant: 'outline', onClick: onNueva },
      ]}
    >
      {parcial
        ? `Se crearon ${p?.creadas} citas y se omitieron ${p?.omitidas} por conflictos de disponibilidad.`
        : `Se crearon ${p?.creadas} citas para ${p?.paciente?.nombre}.`}
      {' '}
      <span className="mag-res-meta">
        <strong>{p?.id}</strong>
        {primera && <> · Primera cita: {fechaHoraLabel(primera.fecha, primera.hora)}</>}
        {ultima && <> · Última cita: {fechaHoraLabel(ultima.fecha, ultima.hora)}</>}
      </span>
      {parcial && (
        <details className="mag-res-detalle">
          <summary>Ver detalle de conflictos ({p?.omitidas})</summary>
          <div className="mag-table-wrap">
            <table className="mag-table" aria-label="Fechas omitidas">
              <thead><tr><th>Fecha</th><th>Hora</th><th>Motivo</th></tr></thead>
              <tbody>
                {(p?.conflictos ?? []).map((c) => (
                  <tr key={c.fecha}><td>{fechaLabel(c.fecha)}</td><td>{c.hora}</td><td>{MOTIVOS[c.motivo]}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </EstadoExcepcion>
  );
}
