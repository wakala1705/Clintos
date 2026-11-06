'use client';

import { LuMaximize2, LuMinimize2 } from 'react-icons/lu';
import './AutorizacionesToolbar.css';
import SearchField from '@/Components/SearchField/SearchField';
import SegmentedFilterBar from '@/Components/SegmentedFilterBar/SegmentedFilterBar';
import AutorizacionesMasFiltros from '../AutorizacionesMasFiltros/AutorizacionesMasFiltros';
import { ESTADO_FILTER_OPTIONS, contarFiltrosAvanzados } from '@/hooks/GestionAutorizaciones/mockAutorizaciones';

// Una sola fila (ver AGENTS.md "Barra de filtros de listado"): búsqueda,
// spacer, chips de estado (un solo eje, mismos nombres que los KPIs), un único
// botón "Filtros" (origen, causa, SLA, EPS, gestor, fechas) cuyo popover trae
// sus propios "Aplicar" y "Limpiar filtros", así la barra no suma más controles.
// `counts` trae los conteos de cada estado respetando el resto de filtros.
// Al extremo derecho, el botón expandir/contraer los KPIs (`expandida`, apagado
// por defecto: los KPIs arrancan compactos y el botón queda azul al expandirlos) — mismo botón que
// Enfermería → Panel general y HC Hospitalización.
export default function AutorizacionesToolbar({
  filtros, onChange, counts, epsOptions, gestorOptions, expandida, onToggleExpandida,
}) {
  const ExpandIcon = expandida ? LuMinimize2 : LuMaximize2;
  const estadoOptions = ESTADO_FILTER_OPTIONS.map((o) => ({ ...o, count: counts[o.value] }));

  return (
    <div className="filter-bar ga-toolbar">
      <SearchField
        className="ga-search"
        value={filtros.query}
        onChange={(v) => onChange({ query: v })}
        placeholder="Buscar ticket, paciente o EPS…"
        ariaLabel="Buscar por ticket, paciente, EPS o servicio"
      />

      <div className="filter-spacer" />

      <SegmentedFilterBar
        options={estadoOptions}
        value={filtros.estado}
        onChange={(v) => onChange({ estado: v })}
        ariaLabel="Estado del ticket"
      />

      <div className="filter-cluster">
        <AutorizacionesMasFiltros
          filtros={filtros}
          onChange={onChange}
          activeCount={contarFiltrosAvanzados(filtros)}
          epsOptions={epsOptions}
          gestorOptions={gestorOptions}
        />
      </div>

      <button
        type="button"
        className="ga-expand-btn"
        onClick={onToggleExpandida}
        aria-pressed={expandida}
        aria-label={expandida ? 'Contraer KPIs' : 'Expandir KPIs'}
        title={expandida ? 'Contraer KPIs' : 'Expandir KPIs'}
      >
        <ExpandIcon className="icon" aria-hidden="true" />
      </button>
    </div>
  );
}
