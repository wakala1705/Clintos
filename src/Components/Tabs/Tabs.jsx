'use client';

import './Tabs.css';

// Pestañas planas estilo panel de VS Code: texto, divisor fino entre ellas y la
// activa "elevada" que se funde con la línea de la fila. Solo consume tokens de la
// feature donde se monta (--bg/--surface/--gray-bg/--border/--primary/--primary-dark/
// --ink-500/--ink-900). El panel (`role="tabpanel"`) lo pinta quien lo usa.
//
// tabs:     [{ value, label, count?, disabled?, hint? }] — `disabled`: atenuada, no se elige
//           (ni con el teclado); `hint` explica por qué (title).
// value:    value de la pestaña activa
// onChange: recibe el value directo (no un evento)
// trailing: opcional — acción a la derecha de la fila (ej. "Nuevo detalle"); queda
//           fuera del tablist para no meter un botón dentro de un rol "tablist".
export default function Tabs({ tabs, value, onChange, ariaLabel, trailing, className = '' }) {
  // Las flechas/Inicio/Fin saltan las pestañas deshabilitadas.
  const habilitadas = tabs.map((t, i) => (t.disabled ? -1 : i)).filter((i) => i >= 0);
  const onKeyDown = (e) => {
    const pos = habilitadas.indexOf(tabs.findIndex((t) => t.value === value));
    const n = habilitadas.length;
    let next = null;
    if (e.key === 'ArrowRight') next = habilitadas[(pos + 1) % n];
    else if (e.key === 'ArrowLeft') next = habilitadas[(pos - 1 + n) % n];
    else if (e.key === 'Home') next = habilitadas[0];
    else if (e.key === 'End') next = habilitadas[n - 1];
    if (next == null) return;
    e.preventDefault();
    onChange(tabs[next].value);
    e.currentTarget.querySelectorAll('[role="tab"]')[next]?.focus();
  };

  return (
    <div className={`ui-tabs ${className}`.trim()}>
      <div className="ui-tabs-list" role="tablist" aria-label={ariaLabel} onKeyDown={onKeyDown}>
        {tabs.map((t) => {
          const activa = t.value === value;
          return (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={activa}
              aria-disabled={t.disabled || undefined}
              title={t.disabled ? t.hint : undefined}
              tabIndex={activa ? 0 : -1}
              className="ui-tab"
              onClick={() => { if (!t.disabled) onChange(t.value); }}
            >
              {t.label}
              {t.count != null && <span className="ui-tab-count">({t.count})</span>}
            </button>
          );
        })}
      </div>
      {trailing && <div className="ui-tabs-trailing">{trailing}</div>}
    </div>
  );
}
