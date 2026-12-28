'use client';

import { LuFilterX } from 'react-icons/lu';
import './VentaToolbar.css';
import Button from '@/Components/Button/Button';
import DatePicker from '@/Components/DatePicker/DatePicker';
import SearchField from '@/Components/SearchField/SearchField';
import SegmentedFilterBar from '@/Components/SegmentedFilterBar/SegmentedFilterBar';
import VistaModoMenu from '@/Components/VistaModoMenu/VistaModoMenu';
import VentaMasFiltros from '../VentaMasFiltros/VentaMasFiltros';
import { CAMPO_BUSQUEDA_OPTIONS, DIAN_OPTIONS, hayFiltrosActivos } from '@/hooks/FacturasVenta/filtros';

// Una sola fila (AGENTS.md "Barra de filtros de listado"): búsqueda, chips de la DIAN,
// rango de fechas, popover "Filtros" y configuración de vista.
export default function VentaToolbar({
  filtros, onChange, onLimpiar, counts, modo, onChangeModo, columnas, onToggleColumna, onRestablecerColumnas,
}) {
  return (
    <div className="filter-bar fve-toolbar">
      <SearchField
        className="fve-search"
        value={filtros.query}
        onChange={(v) => onChange({ query: v })}
        placeholder="Buscar…"
        ariaLabel="Buscar facturas y notas"
        fields={CAMPO_BUSQUEDA_OPTIONS}
        field={filtros.campoBusqueda}
        onChangeField={(v) => onChange({ campoBusqueda: v })}
      />

      <div className="filter-spacer" />

      <SegmentedFilterBar
        options={DIAN_OPTIONS.map((o) => ({ ...o, count: counts[o.value] }))}
        value={filtros.dian}
        onChange={(v) => onChange({ dian: v })}
        ariaLabel="Validación de la DIAN"
      />

      <div className="fve-fechas" role="group" aria-label="Rango de fechas">
        <DatePicker
          value={filtros.desde}
          onChange={(v) => onChange({ desde: v })}
          max={filtros.hasta || undefined}
          placeholder="Desde"
          ariaLabel="Desde"
          triggerClassName="fve-fecha"
          clearable
        />
        <span aria-hidden="true">–</span>
        <DatePicker
          value={filtros.hasta}
          onChange={(v) => onChange({ hasta: v })}
          min={filtros.desde || undefined}
          placeholder="Hasta"
          ariaLabel="Hasta"
          triggerClassName="fve-fecha"
          clearable
        />
      </div>

      <VentaMasFiltros filtros={filtros} onChange={onChange} />

      {hayFiltrosActivos(filtros) && (
        <Button variant="secondary" icon={LuFilterX} onClick={onLimpiar}>Limpiar filtros</Button>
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
