'use client';

import { useEffect, useRef, useState } from 'react';
import { LuChevronDown, LuFilter } from 'react-icons/lu';
import './DocumentosMasFiltros.css';
import Button from '@/Components/Button/Button';
import FormSelect from '@/Components/FormSelect/FormSelect';
import ToggleSwitch from '@/Components/ToggleSwitch/ToggleSwitch';
import {
  ANIO_OPTIONS, C_COSTO_OPTIONS, KEYS_AVANZADOS, PAGO_ELECTRONICO_OPTIONS, SEDE_OPTIONS,
} from '@/hooks/DocumentosPorPagar/filtros';

const pickAvanzados = (f) => Object.fromEntries(KEYS_AVANZADOS.map((k) => [k, f[k]]));

// Botón "Filtros" + popover con los filtros secundarios ("Solo vencidas", año,
// centro de costo, sede, pago electrónico y "del día"). Los cambios quedan en un borrador hasta
// "Aplicar"; "Limpiar filtros" resetea los del popover y aplica de una vez.
// Estilos .filters-more-btn / .filter-popover / .fp-* en ../shared/shared.css.
export default function DocumentosMasFiltros({
  filtros, filtrosIniciales, onChange, activeCount, vencidasCount,
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => pickAvanzados(filtros));
  const rootRef = useRef(null);

  // Sembrar el borrador con los filtros vigentes justo al abrir, ajustado durante
  // el render (no en un efecto) — mismo patrón que AutorizacionesMasFiltros.
  const [lastOpen, setLastOpen] = useState(open);
  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) setDraft(pickAvanzados(filtros));
  }

  useEffect(() => {
    if (!open) return undefined;
    function handleClickOutside(e) {
      // El listbox de FormSelect vive en document.body.
      if (e.target.closest('.form-select-dropdown')) return;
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

  function handleAplicar() {
    onChange(draft);
    setOpen(false);
  }
  function handleLimpiar() {
    const limpio = pickAvanzados(filtrosIniciales);
    setDraft(limpio);
    onChange(limpio);
    setOpen(false);
  }

  return (
    <div className="filter-popover-wrap" ref={rootRef}>
      <button
        type="button"
        className={`filters-more-btn${activeCount > 0 ? ' active' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <LuFilter className="icon" aria-hidden="true" />
        Filtros
        {activeCount > 0 && <span className="badge-count">{activeCount}</span>}
        <LuChevronDown className="icon chev" aria-hidden="true" />
      </button>

      {open && (
        <div className="filter-popover filter-popover-right dpp-more-popover" role="dialog" aria-label="Filtros de facturas">
          <div className="dpp-more-body">
            {/* Lo que más se mira en cuentas por pagar: qué ya venció (borradores y contabilizadas). */}
            <div className="fp-section">
              <ToggleSwitch
                label={`Solo vencidas (${vencidasCount ?? 0})`}
                checked={draft.vencidos}
                onChange={(v) => set({ vencidos: v })}
              />
            </div>

            <div className="fp-section">
              <label htmlFor="dpp-mf-anio" className="fp-section-title">Año</label>
              <FormSelect id="dpp-mf-anio" value={draft.anio} onChange={(v) => set({ anio: v })} options={ANIO_OPTIONS} />
            </div>

            <div className="fp-section">
              <label htmlFor="dpp-mf-ccosto" className="fp-section-title">Centro de costo</label>
              <FormSelect id="dpp-mf-ccosto" value={draft.cCosto} onChange={(v) => set({ cCosto: v })} options={C_COSTO_OPTIONS} />
            </div>

            <div className="fp-section">
              <label htmlFor="dpp-mf-sede" className="fp-section-title">Sede</label>
              <FormSelect id="dpp-mf-sede" value={draft.sede} onChange={(v) => set({ sede: v })} options={SEDE_OPTIONS} />
            </div>

            <div className="fp-section">
              <label htmlFor="dpp-mf-pago" className="fp-section-title">Pago electrónico</label>
              <FormSelect id="dpp-mf-pago" value={draft.pagoElectronico} onChange={(v) => set({ pagoElectronico: v })} options={PAGO_ELECTRONICO_OPTIONS} />
            </div>

            <div className="fp-section">
              <ToggleSwitch label="Solo del día" checked={draft.delDia} onChange={(v) => set({ delDia: v })} />
            </div>
          </div>

          <div className="fp-actions">
            <Button variant="secondary" onClick={handleLimpiar}>Limpiar filtros</Button>
            <Button onClick={handleAplicar}>Aplicar</Button>
          </div>
        </div>
      )}
    </div>
  );
}
