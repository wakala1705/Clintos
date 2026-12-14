'use client';

import { useEffect } from 'react';
import { LuArrowRight, LuBookCheck, LuInfo } from 'react-icons/lu';
import './ContabilizarDocumentoModal.css';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import { calcularTotales } from '@/hooks/DocumentosPorPagar/calculos';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import { ESTADO_LABEL, ESTADO_TONE } from '@/hooks/DocumentosPorPagar/mockCatalogo';

// Confirmación antes de contabilizar un borrador: el cambio de estado es definitivo
// (después solo se puede imprimir). Se monta por encima del modal de detalle: Escape
// cierra solo este diálogo. `documento` null = cerrado. `sucio`: el borrador tiene
// cambios sin guardar, que se contabilizan igual (se avisa).
// Clases .dpp-confirm-* en ../shared/shared.css.
export default function ContabilizarDocumentoModal({ documento, sucio = false, onConfirm, onClose }) {
  const abierto = Boolean(documento);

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

  const { total } = calcularTotales(documento.items);
  const nItems = documento.items.length;

  return (
    <div className="modal-overlay dpp-confirm-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card dpp-confirm-modal cdm-modal" role="alertdialog" aria-modal="true" aria-labelledby="cdm-title" aria-describedby="cdm-msg">
        <ModalHeader
          icon={LuBookCheck}
          tone="warning"
          title="Contabilizar documento"
          titleId="cdm-title"
          subtitle={`Documento ${documento.numero}`}
          onClose={onClose}
          closeLabel="Cancelar"
        />

        <div className="cdm-body">
          <div className="cdm-estados" aria-label="Cambio de estado">
            <Badge tone={ESTADO_TONE.borrador}>{ESTADO_LABEL.borrador}</Badge>
            <LuArrowRight className="cdm-flecha" aria-hidden="true" />
            <Badge tone={ESTADO_TONE.contabilizado}>{ESTADO_LABEL.contabilizado}</Badge>
          </div>

          <p className="dpp-confirm-msg cdm-msg" id="cdm-msg">
            Una vez contabilizado, el documento <strong>ya no podrá modificarse</strong>: no podrás
            editar sus datos ni agregar, editar o eliminar detalles. Solo podrás imprimirlo.
          </p>

          <dl className="cdm-resumen">
            <div><dt>Razón social</dt><dd>{documento.razonSocial}</dd></div>
            <div><dt>Detalles</dt><dd>{nItems} {nItems === 1 ? 'ítem' : 'ítems'}</dd></div>
            <div><dt>Total</dt><dd className="cdm-total">{formatMoneda(total)}</dd></div>
          </dl>

          {sucio && (
            <p className="cdm-nota">
              <LuInfo className="icon" aria-hidden="true" />
              Los cambios que aún no guardaste se incluirán al contabilizar.
            </p>
          )}
        </div>

        <div className="modal-footer">
          <Button variant="secondary" onClick={onClose} autoFocus>Cancelar</Button>
          <Button icon={LuBookCheck} onClick={() => onConfirm(documento)}>Sí, contabilizar</Button>
        </div>
      </div>
    </div>
  );
}
