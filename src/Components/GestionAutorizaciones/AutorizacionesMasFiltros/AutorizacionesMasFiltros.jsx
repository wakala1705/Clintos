'use client';

import { useEffect, useRef, useState } from 'react';
import { LuChevronDown, LuFilter } from 'react-icons/lu';
import './AutorizacionesMasFiltros.css';
import Button from '@/Components/Button/Button';
import FormSelect from '@/Components/FormSelect/FormSelect';
import DatePicker from '@/Components/DatePicker/DatePicker';
import {
  CAUSA_FILTER_OPTIONS, FILTROS_INICIALES, ORIGEN_OPTIONS, SLA_OPTIONS,
} from '@/hooks/GestionAutorizaciones/mockAutorizaciones';

// Los filtros que viven en el popover (el estado está en los chips/KPIs y la
// búsqueda en la barra).
const KEYS_AVANZADOS = ['origen', 'causa', 'sla', 'eps', 'gestor', 'desde', 'hasta'];
const pickAvanzados = (f) => Object.fromEntries(KEYS_AVANZADOS.map((k) => [k, f[k]]));
const AVANZADOS_INICIALES = pickAvanzados(FILTROS_INICIALES);

// Botón único "Filtros" + popover con los filtros secundarios: origen, causa,
// SLA, EPS, gestor y fecha de creación. Los cambios quedan en un borrador
// (draft) hasta "Aplicar"; "Limpiar filtros" resetea los del popover y aplica
// de una vez. Así la barra no suma ningún control extra. Estilos
// .filters-more-btn / .filter-popover / .fp-* en ../shared/shared.css.
export default function AutorizacionesMasFiltros({
  filtros, onChange, activeCount, epsOptions, gestorOptions,
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => pickAvanzados(filtros));
  const rootRef = useRef(null);

  // Sembrar el borrador con los filtros vigentes justo al abrir — ajustado
  // durante el render (no en un efecto) para evitar el cascading-render que
  // marca react-hooks/set-state-in-effect; mismo patrón que
  // Facturacion/FiltrosFacturasPopover.
  const [lastOpen, setLastOpen] = useState(open);
  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) setDraft(pickAvanzados(filtros));
  }

  useEffect(() => {
    if (!open) return undefined;
    function handleClickOutside(e) {
      // Listbox de FormSelect y calendario de DatePicker viven en document.body.
      if (e.target.closest('.form-select-dropdown') || e.target.closest('.dp-panel')) return;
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
    setDraft(AVANZADOS_INICIALES);
    onChange(AVANZADOS_INICIALES);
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
        <div className="filter-popover filter-popover-right ga-more-popover" role="dialog" aria-label="Filtros de tickets">
          <div className="ga-more-body">
            <div className="fp-section">
              <label htmlFor="ga-mf-origen" className="fp-section-title">Origen del trámite</label>
              <FormSelect id="ga-mf-origen" value={draft.origen} onChange={(v) => set({ origen: v })} options={ORIGEN_OPTIONS} />
            </div>

            <div className="fp-section">
              <label htmlFor="ga-mf-causa" className="fp-section-title">Causa de gestión</label>
              <FormSelect id="ga-mf-causa" value={draft.causa} onChange={(v) => set({ causa: v })} options={CAUSA_FILTER_OPTIONS} />
            </div>

            <div className="fp-section">
              <label htmlFor="ga-mf-sla" className="fp-section-title">SLA</label>
              <FormSelect id="ga-mf-sla" value={draft.sla} onChange={(v) => set({ sla: v })} options={SLA_OPTIONS} />
            </div>

            <div className="fp-section">
              <label htmlFor="ga-mf-eps" className="fp-section-title">EPS responsable</label>
              <FormSelect id="ga-mf-eps" value={draft.eps} onChange={(v) => set({ eps: v })} options={epsOptions} />
            </div>

            <div className="fp-section">
              <label htmlFor="ga-mf-gestor" className="fp-section-title">Gestor asignado</label>
              <FormSelect id="ga-mf-gestor" value={draft.gestor} onChange={(v) => set({ gestor: v })} options={gestorOptions} />
            </div>

            <div className="fp-section">
              <div className="fp-section-title">Fecha de creación</div>
              <div className="fp-date-row">
                <div className="fp-date-field">
                  <label htmlFor="ga-mf-desde">Desde</label>
                  <DatePicker
                    id="ga-mf-desde"
                    ariaLabel="Fecha de creación desde"
                    value={draft.desde}
                    max={draft.hasta || undefined}
                    onChange={(v) => set({ desde: v })}
                    clearable
                    size="sm"
                  />
                </div>
                <div className="fp-date-field">
                  <label htmlFor="ga-mf-hasta">Hasta</label>
                  <DatePicker
                    id="ga-mf-hasta"
                    ariaLabel="Fecha de creación hasta"
                    value={draft.hasta}
                    min={draft.desde || undefined}
                    onChange={(v) => set({ hasta: v })}
                    clearable
                    size="sm"
                  />
                </div>
              </div>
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
