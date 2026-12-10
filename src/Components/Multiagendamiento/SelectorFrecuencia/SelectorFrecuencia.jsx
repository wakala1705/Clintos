'use client';

import './SelectorFrecuencia.css';
import { LuCalendarDays } from 'react-icons/lu';

const FRECUENCIAS = [
  { id: 'semanal', label: 'Semanal', activa: true },
  { id: 'diaria', label: 'Diaria', activa: false },
  { id: 'mensual', label: 'Mensual', activa: false },
];

// MVP: solo frecuencia semanal; las demás se muestran deshabilitadas.
export default function SelectorFrecuencia({ intervalo, onChange, error }) {
  return (
    <div className="mag-frecuencia">
      <div className="mag-frec-opciones" role="radiogroup" aria-label="Frecuencia de repetición">
        {FRECUENCIAS.map((f) => (
          <button key={f.id} type="button" role="radio" aria-checked={f.activa} disabled={!f.activa} className={`mag-frec-op${f.activa ? ' on' : ''}`}>
            <LuCalendarDays className="icon" aria-hidden="true" />
            {f.label}
            {!f.activa && <span className="mag-frec-pronto">Próximamente</span>}
          </button>
        ))}
      </div>
      <div className="mag-field mag-frec-intervalo">
        <label htmlFor="mag-intervalo">Repetir cada (semanas)</label>
        <input
          id="mag-intervalo"
          className="mag-input"
          type="number"
          min={1}
          max={8}
          step={1}
          value={Number.isNaN(intervalo) ? '' : intervalo}
          aria-invalid={!!error}
          onChange={(e) => onChange?.(e.target.value === '' ? Number.NaN : Number(e.target.value))}
        />
        {error ? <p className="mag-error" role="alert">{error}</p> : <p className="mag-hint">1 = cada semana, 2 = cada dos semanas…</p>}
      </div>
    </div>
  );
}
