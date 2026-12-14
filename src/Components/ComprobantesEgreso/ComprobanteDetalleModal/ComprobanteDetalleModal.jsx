'use client';

import { useEffect } from 'react';
import { LuBookCheck, LuFileText, LuPencil, LuPrinter, LuSave } from 'react-icons/lu';
import './ComprobanteDetalleModal.css';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import ComprobanteDetalle from '../ComprobanteDetalle/ComprobanteDetalle';
import { admiteCambios, motivoNoContabilizable, motivoSinCambios } from '@/hooks/ComprobantesEgreso/estados';
import { ESTADO_LABEL, ESTADO_TONE } from '@/hooks/ComprobantesEgreso/mockComprobantes';

// Modal de "Ver detalle" del modo Lista (en el modo Dividida el mismo contenido
// ya está en pantalla, debajo de la lista). `comprobante` null = cerrado.
export default function ComprobanteDetalleModal({ comprobante, onClose, onGuardar, sucio = false, onAccion }) {
  useEffect(() => {
    if (!comprobante) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [comprobante, onClose]);

  if (!comprobante) return null;

  const sinCambios = !admiteCambios(comprobante);

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card ce-detalle-modal" role="dialog" aria-modal="true" aria-labelledby="ce-detalle-modal-title">
        <ModalHeader
          icon={LuFileText}
          tone="primary"
          title={`Comprobante ${comprobante.numero}`}
          titleId="ce-detalle-modal-title"
          titleAdornment={<Badge tone={ESTADO_TONE[comprobante.estado]}>{ESTADO_LABEL[comprobante.estado]}</Badge>}
          onClose={onClose}
          closeLabel="Cerrar detalle"
          autoFocusClose
        />
        <div className="ce-detalle-modal-body">
          <ComprobanteDetalle
            comprobante={comprobante}
            onNuevoDetalle={(c) => onAccion?.('nuevoDetalle', c)}
            onEditarDetalle={(c, detalle) => onAccion?.('editarDetalle', c, detalle)}
            onEliminarDetalle={(c, detalle) => onAccion?.('eliminarDetalle', c, detalle)}
          />
        </div>
        {/* Imprimir a la izquierda, separado de las acciones que cambian el comprobante. */}
        <div className="modal-footer ce-detalle-modal-footer">
          <Button variant="secondary-accent" icon={LuPrinter} onClick={() => onAccion?.('imprimir', comprobante)}>Imprimir</Button>
          <div className="ce-detalle-modal-acciones">
            <Button variant="secondary-accent" icon={LuPencil} disabled={sinCambios} title={motivoSinCambios(comprobante)} onClick={() => onAccion?.('editar', comprobante)}>Editar</Button>
            <Button variant="secondary-accent" icon={LuSave} disabled={!sucio} title={sucio ? undefined : 'No hay cambios por guardar'} onClick={() => onGuardar?.(comprobante)}>Guardar</Button>
            <Button variant="secondary-accent" icon={LuBookCheck} disabled={!!motivoNoContabilizable(comprobante)} title={motivoNoContabilizable(comprobante)} onClick={() => onAccion?.('contabilizar', comprobante)}>Contabilizar</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
