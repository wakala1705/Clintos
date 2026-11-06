'use client';

import './AutorizacionesFiltrosActivos.css';
import ChipFilter from '@/Components/ChipFilter/ChipFilter';
import { CAUSA_FILTER_OPTIONS, ORIGEN_OPTIONS, SLA_OPTIONS } from '@/hooks/GestionAutorizaciones/mockAutorizaciones';

const fechaCorta = (iso) => iso.split('-').reverse().join('.');
const labelDe = (options, value) => options.find((o) => o.value === value)?.label;

// Chips removibles bajo la barra, uno por cada filtro del popover "Filtros"
// con valor aplicado (mismo patrón que Facturación/FiltrosActivosChips). Así
// se ve por qué la tabla muestra lo que muestra sin abrir el popover.
export default function AutorizacionesFiltrosActivos({ filtros, epsOptions, gestorOptions, onRemove }) {
  const chips = [];
  if (filtros.origen !== 'todos') chips.push({ keys: ['origen'], label: `Origen: ${labelDe(ORIGEN_OPTIONS, filtros.origen)}` });
  if (filtros.causa !== 'todos') chips.push({ keys: ['causa'], label: `Causa: ${labelDe(CAUSA_FILTER_OPTIONS, filtros.causa)}` });
  if (filtros.sla !== 'todos') chips.push({ keys: ['sla'], label: `SLA: ${labelDe(SLA_OPTIONS, filtros.sla)}` });
  if (filtros.eps !== 'todos') chips.push({ keys: ['eps'], label: `EPS: ${labelDe(epsOptions, filtros.eps)}` });
  if (filtros.gestor !== 'todos') chips.push({ keys: ['gestor'], label: `Gestor: ${labelDe(gestorOptions, filtros.gestor)}` });
  if (filtros.desde || filtros.hasta) {
    chips.push({
      keys: ['desde', 'hasta'],
      label: `Creación: ${filtros.desde ? fechaCorta(filtros.desde) : '…'} – ${filtros.hasta ? fechaCorta(filtros.hasta) : '…'}`,
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className="chip-group ga-active-filters" aria-label="Filtros aplicados">
      {chips.map((c) => (
        <ChipFilter
          key={c.keys[0]}
          size="sm"
          removable
          onClick={() => onRemove(c.keys)}
          aria-label={`Quitar filtro ${c.label}`}
        >
          {c.label}
        </ChipFilter>
      ))}
    </div>
  );
}
