'use client';

import { useEffect, useRef, useState } from 'react';
import { LuChevronDown, LuFilter } from 'react-icons/lu';
import './VentaMasFiltros.css';
import Button from '@/Components/Button/Button';
import DatePicker from '@/Components/DatePicker/DatePicker';
import FormSelect from '@/Components/FormSelect/FormSelect';
import ToggleSwitch from '@/Components/ToggleSwitch/ToggleSwitch';
import {
  FILTROS_INICIALES, RADICACION_OPTIONS, TIPO_OPTIONS, contarFiltrosPopover,
} from '@/hooks/FacturasVenta/filtros';

const delPopover = ({ desde, hasta, tipo, radicacion, conSaldo }) => ({ desde, hasta, tipo, radicacion, conSaldo });

// Botón "Filtros" + popover (rango de fechas, tipo de documento, radicación y saldo). Los cambios quedan en un
// borrador hasta "Aplicar". Estilos .filter-popover / .fp-* en ../shared/shared.css.
export default function VentaMasFiltros({ filtros, onChange }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => delPopover(filtros));
  const rootRef = useRef(null);
  const activos = contarFiltrosPopover(filtros);

  useEffect(() => {
    if (!open) return undefined;
    function handleClickOutside(e) {
      // El listbox de FormSelect y el calendario de DatePicker viven en document.body.
      if (e.target.closest('.form-select-dropdown, .dp-panel')) return;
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

  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));

  function alternar() {
    if (!open) setDraft(delPopover(filtros));
    setOpen(!open);
  }
  function aplicar(valores) {
    onChange(valores);
    setOpen(false);
  }

  return (
    <div className="filter-popover-wrap" ref={rootRef}>
      <button
        type="button"
        className={`filters-more-btn${activos > 0 ? ' active' : ''}`}
        onClick={alternar}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <LuFilter className="icon" aria-hidden="true" />
        Filtros
        {activos > 0 && <span className="badge-count">{activos}</span>}
        <LuChevronDown className="icon chev" aria-hidden="true" />
      </button>

      {open && (
        <div className="filter-popover filter-popover-right fve-more-popover" role="dialog" aria-label="Filtros de facturas y notas">
          <div className="fve-more-body">
            <div className="fp-section" role="group" aria-labelledby="fve-mf-fechas">
              <div id="fve-mf-fechas" className="fp-section-title">Rango de fechas</div>
              <div className="fp-date-row">
                <div className="fp-date-field">
                  <DatePicker
                    value={draft.desde}
                    onChange={(v) => set({ desde: v })}
                    max={draft.hasta || undefined}
                    placeholder="Desde"
                    ariaLabel="Desde"
                    clearable
                  />
                </div>
                <div className="fp-date-field">
                  <DatePicker
                    value={draft.hasta}
                    onChange={(v) => set({ hasta: v })}
                    min={draft.desde || undefined}
                    placeholder="Hasta"
                    ariaLabel="Hasta"
                    clearable
                  />
                </div>
              </div>
            </div>
            <div className="fp-section">
              <label htmlFor="fve-mf-tipo" className="fp-section-title">Tipo de documento</label>
              <FormSelect id="fve-mf-tipo" value={draft.tipo} onChange={(v) => set({ tipo: v })} options={TIPO_OPTIONS} />
            </div>
            <div className="fp-section">
              <label htmlFor="fve-mf-radicacion" className="fp-section-title">Radicación</label>
              <FormSelect id="fve-mf-radicacion" value={draft.radicacion} onChange={(v) => set({ radicacion: v })} options={RADICACION_OPTIONS} />
            </div>
            <div className="fp-section">
              <ToggleSwitch label="Solo con saldo" checked={draft.conSaldo} onChange={(v) => set({ conSaldo: v })} />
            </div>
          </div>

          <div className="fp-actions">
            <Button variant="secondary" onClick={() => aplicar(delPopover(FILTROS_INICIALES))}>Limpiar filtros</Button>
            <Button onClick={() => aplicar(draft)}>Aplicar</Button>
          </div>
        </div>
      )}
    </div>
  );
}
