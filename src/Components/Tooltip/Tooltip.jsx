'use client';

import { useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './Tooltip.css';

const GAP = 8;
const MARGEN = 8;

// Tooltip de texto corto. Se abre con hover y con foco de teclado (a diferencia
// del `title` nativo), se cierra con Escape y se porta a document.body con
// position:fixed para que ningún overflow lo recorte. Va arriba del disparador y
// pasa abajo si no entra.
//
//   <Tooltip content="Documento vencido"><LuTriangleAlert className="icon" /></Tooltip>
//
// focusable={false}: el disparador no entra al orden de tabulación (úsalo cuando el hijo ya
// es enfocable, como un link; su foco igual abre el tooltip porque onFocus burbujea).
export default function Tooltip({ content, children, className, focusable = true }) {
  const id = useId();
  const triggerRef = useRef(null);
  const [pos, setPos] = useState(null); // { top, left, abajo } | null = cerrado

  function abrir() {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const abajo = r.top < 48;
    const left = Math.min(
      Math.max(r.left + r.width / 2, MARGEN + 60),
      window.innerWidth - MARGEN - 60,
    );
    setPos({ top: abajo ? r.bottom + GAP : r.top - GAP, left, abajo });
  }

  const cerrar = () => setPos(null);

  return (
    <>
      <span
        ref={triggerRef}
        className={['tt-trigger', className].filter(Boolean).join(' ')}
        tabIndex={focusable ? 0 : undefined}
        aria-describedby={pos ? id : undefined}
        onMouseEnter={abrir}
        onMouseLeave={cerrar}
        onFocus={abrir}
        onBlur={cerrar}
        onKeyDown={(e) => { if (e.key === 'Escape') cerrar(); }}
      >
        {children}
      </span>
      {pos && createPortal(
        <div
          id={id}
          role="tooltip"
          className={`tt-bubble${pos.abajo ? ' tt-below' : ''}`}
          style={{ top: pos.top, left: pos.left }}
        >
          {content}
        </div>,
        document.body,
      )}
    </>
  );
}
