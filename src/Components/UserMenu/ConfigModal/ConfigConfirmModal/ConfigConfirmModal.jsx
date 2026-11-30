'use client';

import { useEffect } from 'react';
import './ConfigConfirmModal.css';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import Button from '@/Components/Button/Button';
import { LuTriangleAlert } from 'react-icons/lu';

// Confirmación de una acción sensible dentro de ConfigModal (borrar un
// registro, cerrar un período). Estilos de andamiaje en ../shared/shared.css.
export default function ConfigConfirmModal({
  title, message, confirmLabel = 'Confirmar', tone = 'warning', onConfirm, onClose,
}) {
  useEffect(() => {
    // Captura: que Escape cierre solo este modal y no también ConfigModal.
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose]);

  return (
    <div className="cfg-overlay" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cfg-modal cfg-confirm" role="alertdialog" aria-modal="true" aria-labelledby="cfg-confirm-title" aria-describedby="cfg-confirm-msg">
        <ModalHeader
          icon={LuTriangleAlert}
          tone={tone}
          title={title}
          titleId="cfg-confirm-title"
          onClose={onClose}
        />
        <div className="cfg-modal-body">
          <p className="cfg-confirm-msg" id="cfg-confirm-msg">{message}</p>
        </div>
        <div className="cfg-modal-footer">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} autoFocus>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}
