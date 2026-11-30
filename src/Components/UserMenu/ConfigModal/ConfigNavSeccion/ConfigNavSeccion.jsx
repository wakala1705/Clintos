'use client';

import './ConfigNavSeccion.css';
import ConfigSubNav from '../ConfigSubNav/ConfigSubNav';
import { LuArrowLeft } from 'react-icons/lu';

// Reemplaza al nav principal de ConfigModal mientras se está dentro de una
// sección con subnavegación: botón "Atrás", nombre de la sección y sus
// pestañas. Así nunca hay dos navegaciones verticales a la vez.
export default function ConfigNavSeccion({
  titulo, tabs, active, onChange, onBack,
}) {
  return (
    <>
      <button type="button" id="config-nav-back" className="cfg-navsec-back" onClick={onBack}>
        <LuArrowLeft className="icon" aria-hidden="true" />
        Atrás
      </button>
      <div className="cfg-navsec-title">{titulo}</div>
      <ConfigSubNav tabs={tabs} active={active} onChange={onChange} ariaLabel={`Configuración ${titulo}`} />
    </>
  );
}
