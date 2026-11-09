'use client';

import { useEffect, useMemo, useState } from 'react';
import './TicketDetalleModal.css';
import {
  LuArrowLeftRight, LuChevronDown, LuCircleCheck, LuCircleX, LuClipboardList, LuFileText, LuPaperclip, LuShieldAlert, LuTicket, LuTimer, LuUser,
} from 'react-icons/lu';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import PatientAvatar from '@/Components/PatientAvatar/PatientAvatar';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import NotaComposer from '../NotaComposer/NotaComposer';
import {
  BITACORA_TIPO, CAUSA_LABEL, ESTADO_LABEL, ESTADO_TONE, formatFechaHora, getDetalleTicket,
} from '@/hooks/GestionAutorizaciones/mockAutorizaciones';

function iniciales(nombre) {
  return nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}

// Detalle de un ticket de autorización: paciente, estado, evidencias, servicio,
// control de SLA/gestor y bitácora. Las acciones del pie son placeholders
// (window.ncToast) hasta que exista backend. `notas` son las notas que el
// usuario agregó a este ticket (las guarda el padre para que sobrevivan al
// cerrar el modal); se muestran al final de la bitácora y suman a los adjuntos.
export default function TicketDetalleModal({
  ticket, notas = [], onAgregarNota, onClose, onAccion,
}) {
  const detalle = useMemo(() => getDetalleTicket(ticket), [ticket]);
  const bitacora = [...detalle.bitacora, ...notas];
  const adjuntos = detalle.adjuntos + notas.reduce((n, x) => n + (x.adjuntos || 0), 0);
  const causa = CAUSA_LABEL[ticket.causa];
  const [bitacoraAbierta, setBitacoraAbierta] = useState(false);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      <div
        className="modal-card ga-detalle-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ga-detalle-title"
        onClick={(e) => e.stopPropagation()}
      >
        <ModalHeader
          icon={LuTicket}
          tone="primary"
          title={`Detalle del ticket ${ticket.id}`}
          titleId="ga-detalle-title"
          onClose={onClose}
          closeLabel="Cerrar detalle del ticket"
          autoFocusClose
        />

        <div className="modal-body ga-detalle-body">
          {/* Paciente */}
          <section className="ga-dcard ga-paciente">
            <PatientAvatar iniciales={iniciales(ticket.paciente)} className="ga-paciente-avatar" />
            <div className="ga-paciente-info">
              <div className="ga-paciente-linea">
                <h4>{ticket.paciente}</h4>
                <span className="ga-paciente-sep" aria-hidden="true" />
                <span className="ga-paciente-eps">{ticket.eps}</span>
              </div>
              <span className="ga-paciente-doc">{detalle.tipoDocumento} {ticket.documento}</span>
            </div>
          </section>

          {/* Franja de estado */}
          <div className="ga-dstrip">
            <div className="ga-dstrip-tags">
              <Badge tone="info">Ticket {ticket.id}</Badge>
              <Badge tone="success">Origen: Nueva</Badge>
              <Badge tone="info"><LuShieldAlert className="icon" aria-hidden="true" /> {causa.titulo}</Badge>
            </div>
            <Badge tone={ESTADO_TONE[ticket.estado]}>{ESTADO_LABEL[ticket.estado]}</Badge>
          </div>

          {/* Servicio + SLA */}
          <div className="ga-dgrid">
            <section className="ga-dcard">
              <div className="ga-dcard-row">
                <h5 className="ga-dtitle"><LuClipboardList className="icon" aria-hidden="true" />Servicio solicitado</h5>
                <span className="ga-dcode">Cód: {ticket.codServicio}</span>
              </div>
              <div className="ga-dcard-sep" />
              <p className="ga-dservicio">{ticket.servicio}</p>
              <div className="ga-dchips">
                <span className="ga-dchip"><b>EPS:</b> {ticket.eps}</span>
                <span className="ga-dchip"><b>Área:</b> {detalle.area}</span>
                <span className="ga-dchip"><b>Cant:</b> {detalle.cantidad}</span>
              </div>
            </section>

            <section className="ga-dcard">
              <div className="ga-dcard-row">
                <h5 className="ga-dtitle"><LuTimer className="icon" aria-hidden="true" />Control SLA y gestor</h5>
                {ticket.slaTexto && (
                  <Badge tone={ticket.vencido ? 'danger' : 'success'}>
                    {ticket.vencido ? ticket.slaTexto : `${ticket.slaTexto} restantes`}
                  </Badge>
                )}
              </div>
              <div className="ga-dcard-sep" />
              <p className="ga-dgestor">
                <LuUser className="icon" aria-hidden="true" />
                {ticket.gestor
                  ? <>{ticket.gestor} <span className="ga-dhint">({ticket.gestorUsuario})</span></>
                  : <span className="ga-dhint">Sin gestor asignado</span>}
              </p>
              <div className="ga-dchips">
                <span className="ga-dchip"><b>Creación:</b> {formatFechaHora(detalle.creacion)}</span>
                <span className="ga-dchip"><b>Límite SLA:</b> {formatFechaHora(detalle.limiteSla, { conHora: false })}</span>
                {detalle.asignado && <span className="ga-dchip"><b>Asignado:</b> {formatFechaHora(detalle.asignado)}</span>}
              </div>
            </section>
          </div>

          {/* Bitácora */}
          <section className="ga-dcard">
            <h5 className="ga-dtitle-wrap">
              <button
                type="button"
                className="ga-dtoggle"
                aria-expanded={bitacoraAbierta}
                aria-controls="ga-bitacora-panel"
                onClick={() => setBitacoraAbierta((v) => !v)}
              >
                <span className="ga-dtitle ga-dtitle-lg"><LuFileText className="icon" aria-hidden="true" />Bitácora de seguimiento y notas</span>
                <LuChevronDown className={`ga-dchev${bitacoraAbierta ? ' open' : ''}`} aria-hidden="true" />
              </button>
            </h5>
            {bitacoraAbierta && (
            <div id="ga-bitacora-panel" className="ga-dpanel">
            <div className="ga-dcard-sep" />
            <ol className="ga-bitacora">
              {bitacora.map((b, i) => {
                const tipo = BITACORA_TIPO[b.tipo];
                return (
                  <li key={i} className="ga-bitacora-item">
                    <span className={`ga-bitacora-dot ${b.tipo}`} aria-hidden="true" />
                    <div className="ga-bitacora-card">
                      <div className="ga-bitacora-top">
                        <Badge tone={tipo.tone}>{tipo.label}</Badge>
                        <time className="ga-dhint">{formatFechaHora(b.fecha)}</time>
                      </div>
                      <p className="ga-bitacora-texto">{b.texto}</p>
                      <span className="ga-dhint">{b.autor}</span>
                    </div>
                  </li>
                );
              })}
            </ol>
            <NotaComposer onGuardar={onAgregarNota} />
            </div>
            )}
          </section>

          {/* Evidencias */}
          <section className="ga-dcard">
            <div className="ga-dcard-row">
              <h5 className="ga-dtitle">
                <LuPaperclip className="icon" aria-hidden="true" />
                Evidencias y soportes adjuntos
                <Badge tone="neutral">{adjuntos} adjuntos</Badge>
              </h5>
              <span className="ga-dhint">Mesa de ayuda: sin archivos adjuntos registrados</span>
            </div>
            <p className="ga-dhint">
              Aún no se han adjuntado capturas en este ticket. Puedes pegar capturas en la bitácora con{' '}
              <b>Ctrl + V</b> o con el botón <b>Adjuntar capturas</b>.
            </p>
          </section>
        </div>

        <div className="modal-footer ga-detalle-footer">
          <Button variant="danger-outline" icon={LuCircleX} onClick={() => onAccion('Anular')}>
            Anular
          </Button>
          <Button variant="secondary" icon={LuArrowLeftRight} onClick={() => onAccion('Reasignar')}>
            Reasignar
          </Button>
          <Button className="ga-footer-cerrar" icon={LuCircleCheck} onClick={() => onAccion('Cerrar / montar autorización')}>
            Cerrar / Montar autorización
          </Button>
        </div>
      </div>
    </div>
  );
}
