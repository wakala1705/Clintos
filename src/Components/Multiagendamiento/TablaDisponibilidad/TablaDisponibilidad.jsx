'use client';

import './TablaDisponibilidad.css';
import Badge from '@/Components/Badge/Badge';
import ChipFilter from '@/Components/ChipFilter/ChipFilter';
import { MOTIVOS } from '@/hooks/Multiagendamiento/disponibilidad';
import { DIAS_NOMBRE, fechaLabel } from '@/hooks/Multiagendamiento/fechasISO';

// Estilos de tabla (.mag-table*) y .chip-group en Multiagendamiento/shared/shared.css.
const TONO = { disponible: 'success', conflicto: 'danger', pendiente: 'neutral' };
const TEXTO = { disponible: 'Disponible', conflicto: 'Conflicto', pendiente: 'Pendiente de validación' };

export default function TablaDisponibilidad({ resultados, filtro, onFiltro }) {
  const total = resultados.length;
  const disp = resultados.filter((r) => r.estado === 'disponible').length;
  const conf = resultados.filter((r) => r.estado === 'conflicto').length;
  const filas = resultados.filter((r) => filtro === 'todas' || (filtro === 'disponibles' ? r.estado === 'disponible' : r.estado === 'conflicto'));
  const opciones = [['todas', 'Todas', total], ['disponibles', 'Disponibles', disp], ['conflictos', 'Conflictos', conf]];

  return (
    <div className="mag-disp-tabla">
      <div className="chip-group segmented" role="group" aria-label="Filtrar fechas">
        {opciones.map(([id, label, n]) => (
          <ChipFilter key={id} variant="segmented" active={filtro === id} count={n} aria-pressed={filtro === id} onClick={() => onFiltro?.(id)}>{label}</ChipFilter>
        ))}
      </div>
      <div className="mag-table-wrap mag-disp-scroll">
        <table className="mag-table" aria-label="Disponibilidad por fecha">
          <thead><tr><th>Fecha</th><th>Hora</th><th>Profesional asignado</th><th>Estado</th><th>Motivo del conflicto</th></tr></thead>
          <tbody>
            {filas.map((r) => (
              <tr key={r.fecha} className={r.estado === 'conflicto' ? 'mag-fila-conflicto' : undefined}>
                <td>
                  <span className="mag-disp-fecha">
                    <span className="mag-disp-dia">{DIAS_NOMBRE[r.diaIdx]}</span>
                    {fechaLabel(r.fecha)}
                  </span>
                </td>
                <td>{r.hora} – {r.horaFin}</td>
                <td>{r.profesional?.nombre ?? <span className="mag-muted">—</span>}</td>
                <td><Badge dot tone={TONO[r.estado]}>{TEXTO[r.estado]}</Badge></td>
                <td>{r.motivo ? MOTIVOS[r.motivo] : <span className="mag-muted">—</span>}</td>
              </tr>
            ))}
            {filas.length === 0 && (<tr><td colSpan={5} className="mag-muted">No hay fechas en este filtro.</td></tr>)}
          </tbody>
        </table>
      </div>
    </div>
  );
}
