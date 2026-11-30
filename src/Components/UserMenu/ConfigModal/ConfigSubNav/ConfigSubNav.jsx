'use client';

import { Fragment } from 'react';
import './ConfigSubNav.css';

// Lista vertical de pestañas de una sección de ConfigModal (Contable →
// Tipos de terceros, Períodos...). Ocupa el lugar del nav principal mientras
// se está dentro de la sección (ver ConfigNavSeccion). `separadorAntes` en una
// pestaña dibuja el divisor de grupo del menú original.
export default function ConfigSubNav({
  tabs, active, onChange, ariaLabel,
}) {
  return (
    <div className="cfg-subnav" role="tablist" aria-label={ariaLabel} aria-orientation="vertical">
      {tabs.map((tab) => (
        <Fragment key={tab.id}>
          {tab.separadorAntes && <div className="cfg-subnav-sep" aria-hidden="true" />}
          <button
            type="button"
            role="tab"
            id={`cfg-tab-${tab.id}`}
            aria-selected={active === tab.id}
            aria-controls="cfg-tabpanel"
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
