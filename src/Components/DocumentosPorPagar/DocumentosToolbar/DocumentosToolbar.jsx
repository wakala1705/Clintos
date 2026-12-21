'use client';

import { LuFilterX } from 'react-icons/lu';
import './DocumentosToolbar.css';
import Button from '@/Components/Button/Button';
import ChipFilter from '@/Components/ChipFilter/ChipFilter';
import SearchField from '@/Components/SearchField/SearchField';
import SegmentedFilterBar from '@/Components/SegmentedFilterBar/SegmentedFilterBar';
import VistaModoMenu from '@/Components/VistaModoMenu/VistaModoMenu';
import DocumentosMasFiltros from '../DocumentosMasFiltros/DocumentosMasFiltros';
import {
  CAMPO_BUSQUEDA_OPTIONS, ESTADO_FILTER_OPTIONS, contarFiltrosAvanzados, hayFiltrosActivos,
} from '@/hooks/DocumentosPorPagar/filtros';

// Una sola fila (ver AGENTS.md "Barra de filtros de listado"): búsqueda, spacer,
// chips de estado, chip "Vencidas", popover "Filtros" y, solo con filtros activos,
// "Limpiar filtros". `counts` trae el conteo de cada estado y de vencidas (`counts.vencidos`)
// respetando el resto de filtros.
export default function DocumentosToolbar({
  filtros, filtrosIniciales, onChange, onLimpiar, counts, modo, onChangeModo,
  columnas, onToggleColumna, onRestablecerColumnas,
}) {
  const estadoOptions = ESTADO_FILTER_OPTIONS.map((o) => ({ ...o, count: counts[o.value] }));

  return (
    <div className="filter-bar dpp-toolbar">
      <SearchField
        className="dpp-search"
        value={filtros.query}
        onChange={(v) => onChange({ query: v })}
        placeholder="Buscar…"
        ariaLabel="Buscar facturas"
        fields={CAMPO_BUSQUEDA_OPTIONS}
        field={filtros.campoBusqueda ?? 'numero'}
        onChangeField={(v) => onChange({ campoBusqueda: v })}
      />

      <div className="filter-spacer" />

      <SegmentedFilterBar
        options={estadoOptions}
        value={filtros.estado}
        onChange={(v) => onChange({ estado: v })}
        ariaLabel="Estado de la factura"
      />

      <div className="filter-cluster">
        {/* Lo que más se mira en cuentas por pagar: qué ya venció (borradores y contabilizadas). */}
        <ChipFilter
          active={filtros.vencidos}
          count={counts.vencidos}
          aria-pressed={filtros.vencidos}
          onClick={() => onChange({ vencidos: !filtros.vencidos })}
        >
          Vencidas
        </ChipFilter>
        <DocumentosMasFiltros
          filtros={filtros}
          filtrosIniciales={filtrosIniciales}
          onChange={onChange}
          activeCount={contarFiltrosAvanzados(filtros)}
        />
      </div>

      {hayFiltrosActivos(filtros) && (
        <Button variant="secondary" icon={LuFilterX} onClick={onLimpiar}>
          Limpiar filtros
        </Button>
      )}

      <VistaModoMenu
        modo={modo}
        onChange={onChangeModo}
        columnas={columnas}
        onToggleColumna={onToggleColumna}
        onRestablecerColumnas={onRestablecerColumnas}
      />
    </div>
  );
}
