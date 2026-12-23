'use client';

import { useEffect } from 'react';
import { LuTrash2, LuTriangleAlert } from 'react-icons/lu';
import './DescartarDocumentoModal.css';
import Button from '@/Components/Button/Button';

// Confirmación centrada para cerrar un formulario con cambios sin guardar (mismo patrón
// que .nc-discard-modal de nueva cita). Escape o clic afuera = seguir editando.
// `seguirLabel`/`descartarLabel`/`descartarIcon`: para cuando no se está editando ni borrando
// (ej. Importar: "Seguir revisando" / "Sí, cerrar" con una X).
export default function DescartarDocumentoModal({
  onSeguir, onDescartar, titulo = '¿Descartar esta factura?',
  descripcion = 'Perderás la información ingresada en este formulario. Esta acción no se puede deshacer.',
  seguirLabel = 'Seguir editando', descartarLabel = 'Sí, descartar', descartarIcon = LuTrash2,
}) {
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onSeguir();
    }
    // En captura, para ganarle al Escape del formulario que está debajo.
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [onSeguir]);

  return (
    <div className="modal-overlay dd-overlay" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onSeguir(); }}>
      <div className="dd-modal" role="alertdialog" aria-modal="true" aria-labelledby="dd-title" aria-describedby="dd-desc">
        <div className="dd-icon"><LuTriangleAlert className="icon" aria-hidden="true" /></div>
        <h3 id="dd-title">{titulo}</h3>
        <p id="dd-desc">{descripcion}</p>
        <div className="dd-actions">
          <Button variant="secondary" onClick={onSeguir}>{seguirLabel}</Button>
          <Button variant="danger-outline" icon={descartarIcon} onClick={onDescartar}>{descartarLabel}</Button>
        </div>
      </div>
    </div>
  );
}
