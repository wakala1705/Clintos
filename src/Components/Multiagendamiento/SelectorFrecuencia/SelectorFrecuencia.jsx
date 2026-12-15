'use client';

import { useRef } from 'react';
import './SelectorFrecuencia.css';
import { LuCalendarDays, LuCalendarRange, LuCalendarSync } from 'react-icons/lu';
import { MAX_INTERVALO } from '@/hooks/Multiagendamiento/recurrencia';

const FRECUENCIAS = [
  { id: 'semanal', label: 'Semanal', icon: LuCalendarRange, unidad: ['semana', 'semanas'], hint: '1 = cada semana, 2 = cada dos semanas…' },
  { id: 'diaria', label: 'Diaria', icon: LuCalendarDays, unidad: ['día', 'días'], hint: '1 = cada día, 2 = día de por medio…' },
  { id: 'mensual', label: 'Mensual', icon: LuCalendarSync, unidad: ['mes', 'meses'], hint: '1 = cada mes, 3 = cada tres meses…' },
];

// Frecuencia de repetición (radiogroup con ←/→) + intervalo en la unidad de
// la frecuencia elegida. En Diaria y Mensual el intervalo va debajo de las opciones.
export default function SelectorFrecuencia({ frecuencia, intervalo, onChangeFrecuencia, onChangeIntervalo, error }) {
  const refs = useRef([]);
  const activa = FRECUENCIAS.find((f) => f.id === frecuencia) ?? FRECUENCIAS[0];
  const max = MAX_INTERVALO[activa.id];

  function onKeyDown(e, i) {
    const mov = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!mov) return;
    e.preventDefault();
    const j = (i + mov + FRECUENCIAS.length) % FRECUENCIAS.length;
    onChangeFrecuencia?.(FRECUENCIAS[j].id);
    refs.current[j]?.focus();
  }

  return (
    <div className={`mag-frecuencia${activa.id === 'semanal' ? '' : ' apilada'}`}>
      <div className="mag-field">
        <span id="mag-frec-label" className="mag-label">Se repite</span>
        <div className="mag-frec-opciones" role="radiogroup" aria-labelledby="mag-frec-label">
          {FRECUENCIAS.map((f, i) => {
            const on = f.id === activa.id;
            const Icon = f.icon;
            return (
              <button
                key={f.id}
                ref={(el) => { refs.current[i] = el; }}
                type="button"
                role="radio"
                aria-checked={on}
                tabIndex={on ? 0 : -1}
                className={`mag-frec-op${on ? ' on' : ''}`}
                onClick={() => onChangeFrecuencia?.(f.id)}
                onKeyDown={(e) => onKeyDown(e, i)}
              >
                <Icon className="icon" aria-hidden="true" />
                {f.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mag-field">
        <label htmlFor="mag-intervalo">Repetir cada</label>
        <div className="mag-frec-intervalo">
          <input
            id="mag-intervalo"
            className="mag-input"
            type="number"
            min={1}
            max={max}
            step={1}
            value={Number.isNaN(intervalo) ? '' : intervalo}
            aria-invalid={!!error}
            onChange={(e) => onChangeIntervalo?.(e.target.value === '' ? Number.NaN : Number(e.target.value))}
          />
          <span className="mag-frec-unidad">{activa.unidad[intervalo === 1 ? 0 : 1]}</span>
        </div>
        {error ? <p className="mag-error" role="alert">{error}</p> : <p className="mag-hint">{activa.hint}</p>}
      </div>
    </div>
  );
}
