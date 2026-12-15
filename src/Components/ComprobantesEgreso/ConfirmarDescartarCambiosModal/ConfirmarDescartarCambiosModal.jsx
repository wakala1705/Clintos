'use client';

import { useEffect } from 'react';
import { LuTriangleAlert } from 'react-icons/lu';
import './ConfirmarDescartarCambiosModal.css';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';

// Confirmación al cerrar el modal de detalle con cambios sin guardar. Se monta por encima
// de ese modal: Escape cierra solo este diálogo (= seguir editando). `comprobante` null = cerrado.
// `tipo` nombra el documento en el mensaje (también lo usan los anticipos).
export default function ConfirmarDescartarCambiosModal({ comprobante, onDescartar, onSeguir, tipo = 'comprobante' }) {
  const abierto = Boolean(comprobante);

  useEffect(() => {
    if (!abierto) return undefined;
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onSeguir();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [abierto, onSeguir]);

  if (!abierto) return null;

  return (
    <div className="modal-overlay ce-confirm-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onSeguir(); }}>
      <div className="modal-card ce-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="ce-descartar-title" aria-describedby="ce-descartar-msg">
        <ModalHeader
          icon={LuTriangleAlert}
          tone="warning"
          title="Cambios sin guardar"
          titleId="ce-descartar-title"
          onClose={onSeguir}
          closeLabel="Seguir editando"
        />
        <p className="ce-confirm-msg" id="ce-descartar-msg">
          {tipo === 'anticipo' ? 'El anticipo' : 'El comprobante'} <strong>{comprobante.numero}</strong> tiene cambios sin guardar. Si cierras, se perderán.
        </p>
        <div className="modal-footer">
          <Button variant="secondary" onClick={onSeguir} autoFocus>Seguir editando</Button>
          <Button variant="danger" onClick={() => onDescartar(comprobante)}>Descartar cambios</Button>
        </div>
      </div>
    </div>
  );
}
