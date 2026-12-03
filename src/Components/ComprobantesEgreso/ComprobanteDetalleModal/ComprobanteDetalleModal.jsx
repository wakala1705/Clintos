'use client';

import { useEffect } from 'react';
import { LuFileText, LuPrinter } from 'react-icons/lu';
import './ComprobanteDetalleModal.css';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import ComprobanteDetalle from '../ComprobanteDetalle/ComprobanteDetalle';
import { formatFecha } from '@/hooks/DocumentosPorPagar/formato';
import { ESTADO_LABEL, ESTADO_TONE } from '@/hooks/ComprobantesEgreso/mockComprobantes';

// Modal de "Ver detalle" del modo Lista (en el modo Dividida el mismo contenido
// ya está en pantalla, debajo de la lista). `comprobante` null = cerrado.
export default function ComprobanteDetalleModal({ comprobante, onClose, onAccion }) {
  useEffect(() => {
    if (!comprobante) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [comprobante, onClose]);

  if (!comprobante) return null;

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card ce-detalle-modal" role="dialog" aria-modal="true" aria-labelledby="ce-detalle-modal-title">
        <ModalHeader
          icon={LuFileText}
          tone="primary"
          title={`Comprobante ${comprobante.numero}`}
          titleId="ce-detalle-modal-title"
          subtitle={`${comprobante.concepto} · ${formatFecha(comprobante.fecha)}`}
          trailing={<Badge tone={ESTADO_TONE[comprobante.estado]}>{ESTADO_LABEL[comprobante.estado]}</Badge>}
          onClose={onClose}
          closeLabel="Cerrar detalle"
          autoFocusClose
        />
        <div className="ce-detalle-modal-body">
          <ComprobanteDetalle comprobante={comprobante} onNuevoDetalle={(c) => onAccion?.('nuevoDetalle', c)} />
        </div>
        <div className="modal-footer">
          <Button variant="secondary" onClick={onClose}>Cerrar</Button>
          <Button variant="secondary-accent" icon={LuPrinter} onClick={() => onAccion?.('imprimir', comprobante)}>Imprimir</Button>
        </div>
      </div>
    </div>
  );
}
