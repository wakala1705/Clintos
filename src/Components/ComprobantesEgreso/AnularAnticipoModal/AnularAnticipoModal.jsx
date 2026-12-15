'use client';

import { useEffect, useState } from 'react';
import { LuBan } from 'react-icons/lu';
import './AnularAnticipoModal.css';
// Campos .cf-field/.cf-label/.cf-input/.cf-textarea del formulario de comprobante.
import '../NuevoComprobanteModal/NuevoComprobanteModal.css';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

// Confirmación de "Anular" un anticipo (menú ⋯ de AnticiposTable). Pide el motivo, que queda
// guardado con el anticipo; "Anular anticipo" se habilita cuando hay texto. El padre lo
// monta solo mientras hay un anticipo por anular, así el motivo arranca vacío cada vez.
// Clases .modal-* y .ce-confirm-* en ../shared/shared.css.
export default function AnularAnticipoModal({ anticipo, onConfirm, onClose }) {
  const [motivo, setMotivo] = useState('');
  const texto = motivo.trim();

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  function handleSubmit(e) {
    e.preventDefault();
    if (texto) onConfirm(texto);
  }

  return (
    <div className="modal-overlay ce-confirm-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="modal-card ce-confirm-modal aam-modal" role="alertdialog" aria-modal="true" aria-labelledby="aam-title" aria-describedby="aam-msg" onSubmit={handleSubmit}>
        <ModalHeader
          icon={LuBan}
          tone="danger"
          title="Anular anticipo"
          titleId="aam-title"
          onClose={onClose}
          closeLabel="Cancelar"
        />
        <div className="aam-body">
          <p className="ce-confirm-msg aam-msg" id="aam-msg">
            Se anulará el anticipo <strong>{anticipo.numero}</strong> de <strong>{anticipo.razonSocial}</strong> por{' '}
            <strong>{formatMoneda(anticipo.anticipo)}</strong>. Quedará en la lista como anulado, sin saldo por aplicar. Esta acción no se puede deshacer.
          </p>
          <div className="cf-field">
            <label className="cf-label" htmlFor="aam-motivo">Motivo de anulación <span className="cf-req" aria-hidden="true">*</span></label>
            <textarea
              id="aam-motivo"
              className="cf-input cf-textarea"
              rows={3}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Describe por qué se anula el anticipo"
              required
              autoFocus
            />
          </div>
        </div>
        <div className="modal-footer">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="danger" icon={LuBan} disabled={!texto}>Anular anticipo</Button>
        </div>
      </form>
    </div>
  );
}
