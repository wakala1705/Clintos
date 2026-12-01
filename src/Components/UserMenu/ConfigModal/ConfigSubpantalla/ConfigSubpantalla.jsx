'use client';

import { useEffect } from 'react';
import './ConfigSubpantalla.css';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import Button from '@/Components/Button/Button';

// Modal de una subpantalla de un registro (ej. las sedes asignadas de un
// usuario): un catálogo hijo con su propia tabla, sobre ConfigModal. El
// contenido (`children`) es un ConfigCatalogoDetalle. Andamiaje: ../shared/shared.css.
export default function ConfigSubpantalla({ titulo, onClose, children }) {
  useEffect(() => {
    // Captura: que Escape cierre solo este modal y no también ConfigModal. Si hay
    // otro modal encima (el formulario/confirmación del detalle), Escape es suyo.
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      if (document.querySelectorAll('.cfg-overlay').length > 1) return;
      e.stopPropagation();
      onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose]);

  return (
    <div className="cfg-overlay" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cfg-modal cfg-sub" role="dialog" aria-modal="true" aria-labelledby="cfg-sub-title">
        <ModalHeader title={titulo} titleId="cfg-sub-title" onClose={onClose} closeLabel="Cerrar" />
        <div className="cfg-modal-body cfg-sub-body">{children}</div>
        <div className="cfg-modal-footer">
          <Button variant="secondary" onClick={onClose}>Cerrar</Button>
        </div>
      </div>
    </div>
  );
}
