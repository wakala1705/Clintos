'use client';

import './SelectorDias.css';
import { DIAS_CORTO, DIAS_NOMBRE } from '@/hooks/Multiagendamiento/fechasISO';

export default function SelectorDias({ dias, onChange, error }) {
  function alternar(i) {
    const siguiente = dias.includes(i) ? dias.filter((d) => d !== i) : [...dias, i].sort((a, b) => a - b);
    onChange?.(siguiente);
  }
  return (
    <div className="mag-field">
      <div className="mag-dias" role="group" aria-label="Días de atención">
        {DIAS_NOMBRE.map((nombre, i) => (
          <button
            key={nombre}
            type="button"
            className={`mag-dia${dias.includes(i) ? ' on' : ''}`}
            aria-pressed={dias.includes(i)}
            aria-label={nombre}
            onClick={() => alternar(i)}
          >
            <span className="mag-dia-corto">{DIAS_CORTO[i]}</span>
            <span className="mag-dia-largo">{nombre}</span>
          </button>
        ))}
      </div>
      {error && <p className="mag-error" role="alert">{error}</p>}
    </div>
  );
}
