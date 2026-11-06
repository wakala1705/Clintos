import './AutorizacionesTable.css';
import { LuEye, LuSearchX } from 'react-icons/lu';
import Badge from '@/Components/Badge/Badge';
import { CAUSA_LABEL, ESTADO_LABEL, ESTADO_TONE } from '@/hooks/GestionAutorizaciones/mockAutorizaciones';

function SlaCell({ ticket }) {
  if (!ticket.slaTexto) {
    return <span className="ga-sla"><span className="ga-sla-dot ok" aria-hidden="true" />—</span>;
  }
  return (
    <span className={`ga-sla${ticket.vencido ? ' vencido' : ''}`}>
      <span className={`ga-sla-dot ${ticket.vencido ? 'late' : 'ok'}`} aria-hidden="true" />
      {ticket.slaTexto}
    </span>
  );
}

export default function AutorizacionesTable({ tickets, onVerDetalle }) {
  if (tickets.length === 0) {
    return (
      <div className="ga-empty" role="status">
        <LuSearchX className="icon" aria-hidden="true" />
        <p>No hay tickets que coincidan con los filtros.</p>
      </div>
    );
  }

  return (
    <div className="ga-table-wrap">
      <table className="ga-table">
        <thead>
          <tr>
            <th>N° Ticket</th>
            <th>Causa de entrada</th>
            <th>Estado</th>
            <th>Paciente</th>
            <th>Servicio solicitado</th>
            <th>EPS responsable</th>
            <th>Gestor asignado</th>
            <th className="ga-num">Días</th>
            <th>SLA</th>
            <th className="ga-th-acciones"><span className="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((t) => {
            const causa = CAUSA_LABEL[t.causa];
            return (
              <tr
                key={t.id}
                tabIndex={0}
                onClick={() => onVerDetalle(t)}
                onKeyDown={(e) => { if (e.key === 'Enter') onVerDetalle(t); }}
              >
                <td>
                  <div className="ga-cell-2">
                    <span className="ga-strong">{t.id}</span>
                    <span className="ga-sub">Nueva</span>
                  </div>
                </td>
                <td>
                  <div className="ga-cell-2">
                    <span className="ga-main">{causa.titulo}</span>
                    <span className="ga-sub">{causa.detalle}</span>
                  </div>
                </td>
                <td><Badge tone={ESTADO_TONE[t.estado]}>{ESTADO_LABEL[t.estado]}</Badge></td>
                <td>
                  <div className="ga-cell-2">
                    <span className="ga-main ga-ellipsis" title={t.paciente}>{t.paciente}</span>
                    <span className="ga-sub">Doc: {t.documento}</span>
                  </div>
                </td>
                <td>
                  <div className="ga-cell-2">
                    <span className="ga-main ga-ellipsis" title={t.servicio}>{t.servicio}</span>
                    <span className="ga-sub">Cód: {t.codServicio}</span>
                  </div>
                </td>
                <td>
                  <div className="ga-cell-2">
                    <span className="ga-main ga-ellipsis" title={t.eps}>{t.eps}</span>
                    <span className="ga-sub">Cód: {t.codEps}</span>
                  </div>
                </td>
                <td>
                  {t.gestor ? (
                    <div className="ga-cell-2">
                      <span className="ga-main ga-ellipsis" title={t.gestor}>{t.gestor}</span>
                      <span className="ga-sub">{t.gestorUsuario}</span>
                    </div>
                  ) : <span className="ga-muted">Sin asignar</span>}
                </td>
                <td className="ga-num">{t.dias} d</td>
                <td><SlaCell ticket={t} /></td>
                <td className="ga-td-acciones" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="ga-row-action-btn"
                    onClick={() => onVerDetalle(t)}
                    aria-label={`Ver detalle del ticket ${t.id}`}
                    title="Ver detalle"
                  >
                    <LuEye className="icon" />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
