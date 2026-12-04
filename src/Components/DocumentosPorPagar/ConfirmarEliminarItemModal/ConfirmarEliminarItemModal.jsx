'use client';

import { useEffect } from 'react';
import { LuTrash2 } from 'react-icons/lu';
import './ConfirmarEliminarItemModal.css';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';

// Confirmación antes de eliminar un ítem de un documento en borrador. Se monta por
// encima del modal de detalle: Escape cierra solo este diálogo. `item` null = cerrado.
export default function ConfirmarEliminarItemModal({ documento, item, onConfirm, onClose }) {
  const abierto = Boolean(documento && item);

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
    <div className="modal-overlay dpp-confirm-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card dpp-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="dpp-confirm-title" aria-describedby="dpp-confirm-msg">
        <ModalHeader
          icon={LuTrash2}
          tone="danger"
          title="Eliminar ítem"
          titleId="dpp-confirm-title"
          onClose={onClose}
          closeLabel="Cancelar"
        />
        <p className="dpp-confirm-msg" id="dpp-confirm-msg">
          Se eliminará el ítem <strong>{item.item}</strong> del documento <strong>{documento.numero}</strong>. Esta acción no se puede deshacer.
        </p>
        <div className="modal-footer">
          <Button variant="secondary" onClick={onClose} autoFocus>Cancelar</Button>
          <Button variant="danger" icon={LuTrash2} onClick={() => onConfirm(documento, item)}>Eliminar</Button>
        </div>
      </div>
    </div>
  );
}
