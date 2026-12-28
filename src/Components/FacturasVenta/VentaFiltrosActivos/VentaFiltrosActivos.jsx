import './VentaFiltrosActivos.css';
import ChipFilter from '@/Components/ChipFilter/ChipFilter';
import { filtrosActivos } from '@/hooks/FacturasVenta/filtros';

// Filtros aplicados desde el popover, bajo la barra: cada uno se quita con un clic.
export default function VentaFiltrosActivos({ filtros, onChange }) {
  const chips = filtrosActivos(filtros);
  if (chips.length === 0) return null;
  return (
    <div className="fve-activos" role="group" aria-label="Filtros aplicados">
      {chips.map((c) => (
        <ChipFilter key={c.key} size="sm" removable aria-label={`Quitar filtro: ${c.label}`} onClick={() => onChange(c.quitar)}>
          {c.label}
        </ChipFilter>
      ))}
    </div>
  );
}
