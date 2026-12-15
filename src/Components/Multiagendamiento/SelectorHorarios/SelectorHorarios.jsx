'use client';

import './SelectorHorarios.css';
import ChipFilter from '@/Components/ChipFilter/ChipFilter';
import FormSelect from '@/Components/FormSelect/FormSelect';
import { DIAS_NOMBRE, opcionesHora, sumarMinutos } from '@/hooks/Multiagendamiento/fechasISO';

// Horas cada 15 min de 06:00 a 20:00 (jornada de atención; antes el
// <input type="time"> nativo, paso de 5 min y todo el día).
const HORAS = opcionesHora(15, '06:00', '20:00');

// Horario común (misma hora para todas las fechas) u horario por día. Las
// modalidades salen de la configuración institucional; con una sola
// habilitada se muestra directa, sin pedir decisión. `soloComun` (frecuencias
// diaria y mensual, sin días de la semana fijos) deja solo el horario común.
export default function SelectorHorarios({ horario, dias, duracionMin, config, onChange, errores = {}, soloComun = false }) {
  const habilitadas = soloComun
    ? ['comun']
    : ['comun', 'por-dia'].filter((m) => (m === 'comun' ? config.horario.comun : config.horario.porDia));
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
        <div className={`mag-field mag-hora-campo${errores.hora ? ' invalida' : ''}`}>
          <label htmlFor="mag-hora-comun">Hora de inicio<span className="mag-req">*</span></label>
          <FormSelect
            id="mag-hora-comun"
            value={horario.modo === 'comun' ? horario.hora : ''}
            options={HORAS}
            placeholder="Selecciona la hora"
            onChange={(hora) => onChange?.({ modo: 'comun', hora })}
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
              <div key={d} className={`mag-field mag-hora-campo${errores.horas?.[d] ? ' invalida' : ''}`}>
                <label htmlFor={`mag-hora-${d}`}>{DIAS_NOMBRE[d]}<span className="mag-req">*</span></label>
                <FormSelect
                  id={`mag-hora-${d}`}
                  value={hora}
                  options={HORAS}
                  placeholder="Selecciona la hora"
                  onChange={(v) => onChange?.({ modo: 'por-dia', horas: { ...(horario.modo === 'por-dia' ? horario.horas : {}), [d]: v } })}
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
