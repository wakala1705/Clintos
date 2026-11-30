'use client';

import './ConfigNavSeccion.css';
import ConfigSubNav from '../ConfigSubNav/ConfigSubNav';
import { LuArrowLeft } from 'react-icons/lu';

// Reemplaza al nav principal de ConfigModal mientras se está dentro de una
// sección con subnavegación: un botón con la flecha y el nombre de la sección
// (al hacer clic se vuelve a la lista de secciones) y debajo sus pestañas. Así
// nunca hay dos navegaciones verticales a la vez.
export default function ConfigNavSeccion({
  titulo, tabs, active, onChange, onBack,
}) {
  return (
    <>
      <button
        type="button"
        id="config-nav-back"
        className="cfg-navsec-back"
        aria-label={`Volver a las secciones: ${titulo}`}
        onClick={onBack}
      >
        <LuArrowLeft className="icon" aria-hidden="true" />
        {titulo}
      </button>
      <ConfigSubNav tabs={tabs} active={active} onChange={onChange} ariaLabel={`Configuración ${titulo}`} />
    </>
  );
}
