'use client';

import './ModalidadAsignacion.css';
import { LuUserRound, LuUsersRound } from 'react-icons/lu';

const OPCIONES = [
  { modo: 'fija', icono: LuUserRound, titulo: 'Profesional específico', texto: 'Todas las citas se asignan al mismo profesional.', clave: 'fija' },
  { modo: 'automatica', icono: LuUsersRound, titulo: 'Asignación automática', texto: 'El sistema elige un profesional elegible según la disponibilidad de cada fecha.', clave: 'automatica' },
];

// Modalidad de asignación del profesional. Las modalidades salen de la
// configuración institucional; con una sola habilitada no se pide decisión
// (el paso la fija) y este control no se muestra.
export default function ModalidadAsignacion({ config, valor, onChange }) {
  const habilitadas = OPCIONES.filter((o) => config?.asignacion?.[o.clave]);
  if (habilitadas.length <= 1) return null;
  return (
    <div className="mag-modalidad" role="radiogroup" aria-label="Modalidad de asignación">
      {habilitadas.map((o) => {
        const Icono = o.icono;
        const on = valor === o.modo;
        return (
          <button
            key={o.modo}
            type="button"
            role="radio"
            aria-checked={on}
            className={`mag-modalidad-op${on ? ' on' : ''}`}
            onClick={() => onChange?.(o.modo)}
          >
            <Icono className="icon" aria-hidden="true" />
            <span className="mag-modalidad-txt"><strong>{o.titulo}</strong><span>{o.texto}</span></span>
          </button>
        );
      })}
    </div>
  );
}
