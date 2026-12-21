'use client';

import { useEffect } from 'react';
import { LuTrash2 } from 'react-icons/lu';
import './EliminarDocumentoModal.css';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import { calcularTotales } from '@/hooks/DocumentosPorPagar/calculos';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

// Confirmación antes de eliminar una factura en borrador (menú "⋯" de la fila o pie del modal
// de detalle). Un borrador nunca se contabilizó, así que se borra del catálogo; una contabilizada
// se anula (AnularDocumentoModal). Se monta por encima del modal de detalle: Escape cierra solo
// este diálogo. `documento` null = cerrado. Clases .dpp-confirm-* en ../shared/shared.css.
export default function EliminarDocumentoModal({ documento, onConfirm, onClose }) {
  const abierto = Boolean(documento);

  useEffect(() => {
    if (!abierto) return undefined;
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [abierto, onClose]);

  if (!abierto) return null;

  const nItems = documento.items.length;

  return (
    <div className="modal-overlay dpp-confirm-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card dpp-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="edm-title" aria-describedby="edm-msg">
        <ModalHeader
          icon={LuTrash2}
          tone="danger"
          title="Eliminar borrador"
          titleId="edm-title"
          subtitle={`Factura ${documento.numero}`}
          onClose={onClose}
          closeLabel="Cancelar"
        />
        <p className="dpp-confirm-msg" id="edm-msg">
          Se eliminará la factura <strong>{documento.numero}</strong> de <strong>{documento.razonSocial}</strong>
          {nItems > 0 ? <> con {nItems} {nItems === 1 ? 'ítem' : 'ítems'} por <strong>{formatMoneda(calcularTotales(documento.items).total)}</strong></> : ', sin ítems'}.
          {' '}Desaparece del catálogo y no se puede recuperar.
        </p>
        <div className="modal-footer">
          <Button variant="secondary" onClick={onClose} autoFocus>Cancelar</Button>
          <Button variant="danger" icon={LuTrash2} onClick={() => onConfirm(documento)}>Eliminar borrador</Button>
        </div>
      </div>
    </div>
  );
}
