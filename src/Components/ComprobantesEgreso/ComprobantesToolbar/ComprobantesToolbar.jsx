'use client';

import { LuFilterX } from 'react-icons/lu';
import './ComprobantesToolbar.css';
import Button from '@/Components/Button/Button';
import SearchField from '@/Components/SearchField/SearchField';
import SegmentedFilterBar from '@/Components/SegmentedFilterBar/SegmentedFilterBar';
import VistaModoMenu from '@/Components/VistaModoMenu/VistaModoMenu';
import ComprobantesMasFiltros from '../ComprobantesMasFiltros/ComprobantesMasFiltros';
import {
  CAMPO_BUSQUEDA_OPTIONS, ESTADO_FILTER_OPTIONS, contarFiltrosAvanzados, hayFiltrosActivos,
} from '@/hooks/ComprobantesEgreso/filtros';

// Una sola fila (ver AGENTS.md "Barra de filtros de listado"): búsqueda por campo,
// spacer, chips de estado, popover "Filtros" y, solo con filtros activos, "Limpiar
// filtros". `counts` trae el conteo de cada estado respetando el resto de filtros.
export default function ComprobantesToolbar({
  filtros, filtrosIniciales, onChange, onLimpiar, counts, modo, onChangeModo,
  columnas, onToggleColumna, onRestablecerColumnas,
}) {
  const estadoOptions = ESTADO_FILTER_OPTIONS.map((o) => ({ ...o, count: counts[o.value] }));

  return (
    <div className="filter-bar ce-toolbar">
      <SearchField
        className="ce-search"
        value={filtros.query}
        onChange={(v) => onChange({ query: v })}
        placeholder="Buscar…"
        ariaLabel="Buscar comprobantes de egreso"
        fields={CAMPO_BUSQUEDA_OPTIONS}
        field={filtros.campoBusqueda}
        onChangeField={(v) => onChange({ campoBusqueda: v })}
      />

      <div className="filter-spacer" />

      <SegmentedFilterBar
        options={estadoOptions}
        value={filtros.estado}
        onChange={(v) => onChange({ estado: v })}
        ariaLabel="Estado del comprobante"
      />

      <div className="filter-cluster">
        <ComprobantesMasFiltros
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
