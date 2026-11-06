import './AutorizacionesKpiRow.css';
import { LuCircleCheck, LuClipboardList, LuClipboardPen, LuTriangleAlert, LuUserCheck } from 'react-icons/lu';
import KpiCard from '@/Components/KpiCard/KpiCard';

// 5 tarjetas KPI. Las 4 que corresponden a un filtro (3 estados + SLA vencido)
// son botones-toggle: click aplica el filtro, click de nuevo lo quita. "Cerrados
// hoy" es informativa (no hay estado "cerrado" en la bandeja).
const TILES = [
  { key: 'porAsignar', icon: LuClipboardList, label: 'Por asignar', variant: 'warning', campo: 'estado', valor: 'sin-asignar' },
  { key: 'asignados', icon: LuUserCheck, label: 'Asignados', variant: 'neutral', campo: 'estado', valor: 'asignado' },
  { key: 'enTramite', icon: LuClipboardPen, label: 'En trámite EPS', variant: 'info', campo: 'estado', valor: 'en-gestion' },
  { key: 'vencidos', icon: LuTriangleAlert, label: 'Vencidos (SLA)', variant: 'danger', campo: 'sla', valor: 'vencido' },
  { key: 'cerradosHoy', icon: LuCircleCheck, label: 'Cerrados hoy', variant: 'success' },
];

// Con `compact` (el estado por defecto) cada tarjeta pasa a una sola línea para ceder
// alto a la tabla.
export default function AutorizacionesKpiRow({ kpis, filtros, onChange, compact }) {
  return (
    <div className="ga-kpi-row">
      {TILES.map((t) => {
        const filtrable = Boolean(t.campo);
        const active = filtrable && filtros[t.campo] === t.valor;
        return (
          <KpiCard
            key={t.key}
            icon={t.icon}
            label={t.label}
            value={kpis[t.key]}
            variant={t.variant}
            compact={compact}
            active={active}
            onClick={filtrable ? () => onChange({ [t.campo]: active ? 'todos' : t.valor }) : undefined}
          />
        );
      })}
    </div>
  );
}
