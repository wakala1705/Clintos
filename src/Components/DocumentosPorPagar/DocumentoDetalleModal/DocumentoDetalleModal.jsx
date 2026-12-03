'use client';

import { useEffect } from 'react';
import { LuFileText, LuPrinter } from 'react-icons/lu';
import './DocumentoDetalleModal.css';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import DocumentoDetalle from '../DocumentoDetalle/DocumentoDetalle';
import { formatFecha } from '@/hooks/DocumentosPorPagar/formato';
import { ESTADO_LABEL, ESTADO_TONE } from '@/hooks/DocumentosPorPagar/mockCatalogo';

// Modal de "Ver detalle" del modo Lista (en el modo Dividida el mismo contenido
// ya está en pantalla, debajo de la lista). `documento` null = cerrado.
export default function DocumentoDetalleModal({ documento, onClose, onAccion }) {
  useEffect(() => {
    if (!documento) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [documento, onClose]);

  if (!documento) return null;

  // En borrador se puede imprimir (una vez que tenga detalle).
  const esBorrador = documento.estado === 'borrador';

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card dpp-detalle-modal" role="dialog" aria-modal="true" aria-labelledby="dpp-detalle-modal-title">
        <ModalHeader
          icon={LuFileText}
          tone="primary"
          title={`Documento ${documento.numero}`}
          titleId="dpp-detalle-modal-title"
          subtitle={`${documento.tipoDoc} N° ${documento.noDocumento} · ${formatFecha(documento.fecha)}`}
          trailing={<Badge tone={ESTADO_TONE[documento.estado]}>{ESTADO_LABEL[documento.estado]}</Badge>}
          onClose={onClose}
          closeLabel="Cerrar detalle"
          autoFocusClose
        />
        <div className="dpp-detalle-modal-body">
          <DocumentoDetalle
            documento={documento}
            itemsConPanel
            onAgregarItems={esBorrador ? () => onAccion?.('agregarItems', documento) : undefined}
          />
        </div>
        <div className="modal-footer">
          <Button variant="secondary" onClick={onClose}>Cerrar</Button>
          {esBorrador && (
            <Button
              icon={LuPrinter}
              disabled={documento.items.length === 0}
              title={documento.items.length === 0 ? 'Agrega al menos un detalle para imprimir' : undefined}
              onClick={() => onAccion?.('imprimir', documento)}
            >
              Imprimir
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
