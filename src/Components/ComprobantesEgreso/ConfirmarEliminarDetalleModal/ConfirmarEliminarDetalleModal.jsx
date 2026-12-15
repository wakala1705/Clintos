'use client';

import { useEffect } from 'react';
import { LuTrash2 } from 'react-icons/lu';
import './ConfirmarEliminarDetalleModal.css';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';

// Confirmación antes de eliminar una fila del detalle de un comprobante. Se monta
// por encima del modal de detalle (si está abierto): Escape cierra solo este diálogo.
// `fila` null = cerrado. `tipo` nombra el documento en el mensaje (también lo usan los anticipos).
export default function ConfirmarEliminarDetalleModal({ comprobante, fila, onConfirm, onClose, tipo = 'comprobante' }) {
  const abierto = Boolean(comprobante && fila);

  useEffect(() => {
    if (!abierto) return undefined;
    // Captura: que Escape no cierre también el modal de detalle de debajo.
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [abierto, onClose]);

  if (!abierto) return null;

  return (
    <div className="modal-overlay ce-confirm-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card ce-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="ce-confirm-title" aria-describedby="ce-confirm-msg">
        <ModalHeader
          icon={LuTrash2}
          tone="danger"
          title="Eliminar ítem"
          titleId="ce-confirm-title"
          onClose={onClose}
          closeLabel="Cancelar"
        />
        <p className="ce-confirm-msg" id="ce-confirm-msg">
          Se eliminará el ítem <strong>{fila.item}</strong> del {tipo} <strong>{comprobante.numero}</strong>. Esta acción no se puede deshacer.
        </p>
        <div className="modal-footer">
          <Button variant="secondary" onClick={onClose} autoFocus>Cancelar</Button>
          <Button variant="danger" icon={LuTrash2} onClick={() => onConfirm(comprobante, fila)}>Eliminar</Button>
        </div>
      </div>
    </div>
  );
}
