'use client';

import { Fragment } from 'react';
import './ConfigSubNav.css';

// Pestañas de una sección de ConfigModal. Vertical (default): lista que ocupa
// el lugar del nav principal mientras se está dentro de la sección (ver
// ConfigNavSeccion); `separadorAntes` en una pestaña dibuja el divisor de
// grupo del menú original. Horizontal: barra de pestañas dentro del contenido,
// para un segundo nivel corto (Contable → Generales). `idPrefix`/`panelId`
// evitan ids repetidos cuando conviven dos niveles.
export default function ConfigSubNav({
  tabs, active, onChange, ariaLabel, orientacion = 'vertical', idPrefix = 'cfg-tab', panelId = 'cfg-tabpanel',
}) {
  const horizontal = orientacion === 'horizontal';
  return (
    <div
      className={`cfg-subnav${horizontal ? ' horizontal' : ''}`}
      role="tablist"
      aria-label={ariaLabel}
      aria-orientation={orientacion}
    >
      {tabs.map((tab) => (
        <Fragment key={tab.id}>
          {tab.separadorAntes && <div className={`cfg-subnav-sep${horizontal ? ' horizontal' : ''}`} aria-hidden="true" />}
          <button
            type="button"
            role="tab"
            id={`${idPrefix}-${tab.id}`}
            aria-selected={active === tab.id}
            aria-controls={panelId}
            className={`cfg-subnav-tab${active === tab.id ? ' active' : ''}`}
            onClick={() => onChange(tab.id)}
          >
            {tab.label}
          </button>
        </Fragment>
      ))}
    </div>
  );
}
