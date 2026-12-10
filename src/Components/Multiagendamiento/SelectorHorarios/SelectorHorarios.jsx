'use client';

import './SelectorHorarios.css';
import ChipFilter from '@/Components/ChipFilter/ChipFilter';
import { DIAS_NOMBRE, sumarMinutos } from '@/hooks/Multiagendamiento/fechasISO';

// Horario común (misma hora para todas las fechas) u horario por día. Las
// modalidades salen de la configuración institucional; con una sola
// habilitada se muestra directa, sin pedir decisión.
export default function SelectorHorarios({ horario, dias, duracionMin, config, onChange, errores = {} }) {
  const habilitadas = ['comun', 'por-dia'].filter((m) => (m === 'comun' ? config.horario.comun : config.horario.porDia));
  const modo = habilitadas.includes(horario.modo) ? horario.modo : habilitadas[0];

  function cambiarModo(m) {
    if (m === 'comun') onChange?.({ modo: 'comun', hora: horario.modo === 'comun' ? horario.hora : '' });
    else onChange?.({ modo: 'por-dia', horas: horario.modo === 'por-dia' ? horario.horas : {} });
  }
  const fin = (hora) => (hora ? sumarMinutos(hora, duracionMin) : '—');

  return (
    <div className="mag-horarios">
      {habilitadas.length > 1 && (
        <div className="chip-group segmented" role="group" aria-label="Modalidad de horario">
          <ChipFilter variant="segmented" active={modo === 'comun'} aria-pressed={modo === 'comun'} onClick={() => cambiarModo('comun')}>Horario común</ChipFilter>
          <ChipFilter variant="segmented" active={modo === 'por-dia'} aria-pressed={modo === 'por-dia'} onClick={() => cambiarModo('por-dia')}>Horario por día</ChipFilter>
        </div>
      )}

      {modo === 'comun' ? (
        <div className="mag-field mag-hora-campo">
          <label htmlFor="mag-hora-comun">Hora de inicio<span className="mag-req">*</span></label>
          <input
            id="mag-hora-comun"
            className="mag-input"
            type="time"
            step={300}
            value={horario.modo === 'comun' ? horario.hora : ''}
            aria-invalid={!!errores.hora}
            onChange={(e) => onChange?.({ modo: 'comun', hora: e.target.value })}
          />
          {errores.hora && <p className="mag-error" role="alert">{errores.hora}</p>}
          <p className="mag-hint">Termina a las {fin(horario.modo === 'comun' ? horario.hora : '')}</p>
        </div>
      ) : (
        <div className="mag-horas-dia">
          {dias.length === 0 && <p className="mag-hint">Selecciona primero los días de atención.</p>}
          {dias.map((d) => {
            const hora = horario.modo === 'por-dia' ? (horario.horas?.[d] ?? '') : '';
            return (
              <div key={d} className="mag-field mag-hora-campo">
                <label htmlFor={`mag-hora-${d}`}>{DIAS_NOMBRE[d]}<span className="mag-req">*</span></label>
                <input
                  id={`mag-hora-${d}`}
                  className="mag-input"
                  type="time"
                  step={300}
                  value={hora}
                  aria-invalid={!!errores.horas?.[d]}
                  onChange={(e) => onChange?.({ modo: 'por-dia', horas: { ...(horario.modo === 'por-dia' ? horario.horas : {}), [d]: e.target.value } })}
                />
                {errores.horas?.[d] ? <p className="mag-error" role="alert">{errores.horas[d]}</p> : <p className="mag-hint">Termina a las {fin(hora)}</p>}
              </div>
            );
          })}
        </div>
      )}
      <p className="mag-hint">Duración del servicio: {duracionMin} min (la define el servicio elegido).</p>
    </div>
  );
}
