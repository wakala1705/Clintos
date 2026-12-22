'use client';

import { useEffect, useRef, useState } from 'react';
import './VistaModoMenu.css';
import panel from '@/Components/DropdownPanel/DropdownPanel.module.css';
import {
  LuCheck, LuList, LuPanelBottom, LuRotateCcw, LuSettings2, LuSquare, LuSquareCheck,
} from 'react-icons/lu';

const VISTA_OPCIONES = [
  { value: 'lista', label: 'Lista', icon: LuList },
  { value: 'dividida', label: 'Dividida', icon: LuPanelBottom },
];

// Botón de "configuración de vista" que abre un dropdown con Lista / Dividida.
// Mismo componente y aspecto que VistaModoMenu de Facturación y de Insumos
// (que siguen con su copia propia: migrarlas a esta es un cambio aparte). Uso:
// `modo` ('lista' | 'dividida') y `onChange(modo)`.
//
// Opcional: `opciones` ([{ value, label, icon }]) y `titulo` reemplazan Lista / Dividida y
// "Modo de vista" para otra elección de vista (ej. cómo se ve el detalle de los ítems).
//
// Opcional: sección "Columnas" (columnas que el usuario puede mostrar/ocultar).
// `columnas`: [{ id, label, visible }], `onToggleColumna(id)` y
// `onRestablecerColumnas()`. Sin `columnas` el menú queda como antes. Marcar una
// columna no cierra el menú, para poder cambiar varias seguidas.
export default function VistaModoMenu({
  modo, onChange, columnas, onToggleColumna, onRestablecerColumnas,
  opciones = VISTA_OPCIONES, titulo = 'Modo de vista',
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function handleClickOutside(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  function handleSelect(value) {
    setOpen(false);
    if (value !== modo) onChange(value);
  }

  return (
    <div className="vmm-root" ref={rootRef}>
      <button
        type="button"
        className="vmm-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Configuración de vista"
        title="Configuración de vista"
      >
        <LuSettings2 className="icon" aria-hidden="true" />
      </button>

      {open && (
        <div className={`vmm-dropdown ${panel.panel}`} role="menu">
          <div className={panel.groupLabel}>{titulo}</div>
          {opciones.map(({ value, label, icon: Icon }) => (
            <button
              type="button"
              key={value}
              className={[panel.item, modo === value && panel.selected].filter(Boolean).join(' ')}
              role="menuitemradio"
              aria-checked={modo === value}
              onClick={() => handleSelect(value)}
            >
              <Icon className={panel.icon} aria-hidden="true" />
              {label}
              {modo === value && <LuCheck className={panel.check} aria-hidden="true" />}
            </button>
          ))}

          {columnas?.length > 0 && (
            <>
              <div className={panel.divider} role="separator" />
              <div className={panel.groupLabel}>Columnas</div>
              {columnas.map(({ id, label, visible }) => {
                const Icon = visible ? LuSquareCheck : LuSquare;
                return (
                  <button
                    type="button"
                    key={id}
                    className={[panel.item, visible && 'vmm-columna-on'].filter(Boolean).join(' ')}
                    role="menuitemcheckbox"
                    aria-checked={visible}
                    onClick={() => onToggleColumna?.(id)}
                  >
                    <Icon className={panel.icon} aria-hidden="true" />
                    {label}
                  </button>
                );
              })}
              {onRestablecerColumnas && (
                <>
                  <div className={panel.divider} role="separator" />
                  <button
                    type="button"
                    className={panel.item}
                    role="menuitem"
                    onClick={onRestablecerColumnas}
                  >
                    <LuRotateCcw className={panel.icon} aria-hidden="true" />
                    Restablecer columnas
                  </button>
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
