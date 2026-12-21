'use client';

import { useEffect, useState } from 'react';
import { LuArrowRight, LuBan, LuInfo } from 'react-icons/lu';
import './AnularDocumentoModal.css';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import { calcularTotales } from '@/hooks/DocumentosPorPagar/calculos';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import { totalAplicado } from '@/hooks/DocumentosPorPagar/anticipos';
import { ESTADO_LABEL, ESTADO_TONE } from '@/hooks/DocumentosPorPagar/mockCatalogo';

// "Anular" una factura contabilizada sin pagos (ver estados.js). Pide el motivo, que queda
// guardado con la factura; "Anular factura" se habilita cuando hay texto (mismo patrón que
// AnularAnticipoModal de Comprobantes de egreso). El padre lo monta solo mientras hay una
// factura por anular, así el motivo arranca vacío cada vez. Por encima del modal de detalle:
// Escape cierra solo este diálogo. Clases .modal-* y .dpp-confirm-* en ../shared/shared.css;
// el cambio de estado y la nota reusan .cdm-* de ContabilizarDocumentoModal.css.
export default function AnularDocumentoModal({ documento, onConfirm, onClose }) {
  const [motivo, setMotivo] = useState('');
  const texto = motivo.trim();
  const anticipos = totalAplicado(documento.anticipos ?? []);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose]);

  function handleSubmit(e) {
    e.preventDefault();
    if (texto) onConfirm(documento, texto);
  }

  return (
    <div className="modal-overlay dpp-confirm-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="modal-card dpp-confirm-modal adm-modal" role="alertdialog" aria-modal="true" aria-labelledby="adm-title" aria-describedby="adm-msg" onSubmit={handleSubmit}>
        <ModalHeader
          icon={LuBan}
          tone="danger"
          title="Anular factura"
          titleId="adm-title"
          subtitle={`Factura ${documento.numero}`}
          onClose={onClose}
          closeLabel="Cancelar"
        />
        <div className="adm-body">
          <div className="cdm-estados" aria-label="Cambio de estado">
            <Badge tone={ESTADO_TONE.contabilizado}>{ESTADO_LABEL.contabilizado}</Badge>
            <LuArrowRight className="cdm-flecha" aria-hidden="true" />
            <Badge tone={ESTADO_TONE.anulado}>{ESTADO_LABEL.anulado}</Badge>
          </div>
          <p className="dpp-confirm-msg adm-msg" id="adm-msg">
            Se anulará la factura de <strong>{documento.razonSocial}</strong> por{' '}
            <strong>{formatMoneda(calcularTotales(documento.items).total)}</strong>. Queda en el catálogo como anulada,
            para consulta, y ya no se podrá pagar ni modificar. Esta acción no se puede deshacer.
          </p>
          {anticipos > 0 && (
            <p className="cdm-nota">
              <LuInfo className="icon" aria-hidden="true" />
              Los anticipos aplicados ({formatMoneda(anticipos)}) vuelven a quedar disponibles para el tercero.
            </p>
          )}
          <div className="adm-field">
            <label className="adm-label" htmlFor="adm-motivo">
              Motivo de la anulación <span className="adm-req" aria-hidden="true">*</span>
            </label>
            <textarea
              id="adm-motivo"
              className="adm-textarea"
              rows={3}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Por ejemplo: factura duplicada o emitida con datos errados"
              required
              autoFocus
            />
          </div>
        </div>
        <div className="modal-footer">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="danger" icon={LuBan} disabled={!texto} title={texto ? undefined : 'Escribe el motivo para anular'}>
            Anular factura
          </Button>
        </div>
      </form>
    </div>
  );
}
