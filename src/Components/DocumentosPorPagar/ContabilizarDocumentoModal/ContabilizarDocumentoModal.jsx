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

// Confirmación antes de contabilizar: el cambio de estado es definitivo (después solo se
// puede imprimir). Sirve para uno (detalle o menú de la fila) o varios borradores (selección
// múltiple de la lista). Se monta por encima del modal de detalle: Escape cierra solo este
// diálogo. `documentos` null o vacío = cerrado. `sucio`: el borrador del modal de detalle
// tiene cambios sin guardar, que se contabilizan igual (se avisa). `omitidos`: cuántos de
// los marcados no se contabilizan (ya contabilizados o sin ítems).
// Clases .dpp-confirm-* en ../shared/shared.css.
export default function ContabilizarDocumentoModal({
  documentos, sucio = false, omitidos = 0, onConfirm, onClose,
}) {
  const abierto = Boolean(documentos?.length);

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

  const varios = documentos.length > 1;
  const [primero] = documentos;
  const total = documentos.reduce((acc, d) => acc + calcularTotales(d.items).total, 0);
  const nItems = documentos.reduce((acc, d) => acc + d.items.length, 0);

  return (
    <div className="modal-overlay dpp-confirm-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card dpp-confirm-modal cdm-modal" role="alertdialog" aria-modal="true" aria-labelledby="cdm-title" aria-describedby="cdm-msg">
        <ModalHeader
          icon={LuBookCheck}
          tone="warning"
          title={varios ? `Contabilizar ${documentos.length} facturas` : 'Contabilizar factura'}
          titleId="cdm-title"
          subtitle={varios ? undefined : `Factura ${primero.numero}`}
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
            {varios ? 'Una vez contabilizadas, las facturas y sus ítems ' : 'Una vez contabilizada, la factura y sus ítems '}
            <strong>no podrán modificarse</strong>.
            {varios ? ' Solo podrás imprimirlas o anularlas.' : ' Solo podrás imprimirla o anularla.'}
          </p>

          <dl className="cdm-resumen">
            {varios
              ? <div><dt>Facturas</dt><dd>{documentos.length}</dd></div>
              : <div><dt>Razón social</dt><dd>{primero.razonSocial}</dd></div>}
            <div><dt>Ítems</dt><dd>{nItems} {nItems === 1 ? 'ítem' : 'ítems'}</dd></div>
            <div><dt>Total</dt><dd className="cdm-total">{formatMoneda(Math.round(total * 100) / 100)}</dd></div>
          </dl>

          {/* En lote se nombra cada factura: la selección se conserva al filtrar y paginar, así que
              puede incluir facturas que no están a la vista. */}
          {varios && (
            <div className="cdm-lista-wrap">
              <p className="cdm-lista-titulo" id="cdm-lista-titulo">Facturas que se contabilizan</p>
              <ul className="cdm-lista" aria-labelledby="cdm-lista-titulo">
                {documentos.map((d) => (
                  <li key={d.numero}>
                    <span className="cdm-lista-num">{d.numero}</span>
                    <span className="cdm-lista-tercero" title={d.razonSocial}>{d.razonSocial}</span>
                    <span className="cdm-lista-total">{formatMoneda(calcularTotales(d.items).total)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {sucio && (
            <p className="cdm-nota">
              <LuInfo className="icon" aria-hidden="true" />
              Los cambios que aún no guardaste se incluirán al contabilizar.
            </p>
          )}
          {omitidos > 0 && (
            <p className="cdm-nota">
              <LuInfo className="icon" aria-hidden="true" />
              {omitidos === 1
                ? '1 factura marcada no se contabiliza: no es borrador o no tiene ítems.'
                : `${omitidos} facturas marcadas no se contabilizan: no son borradores o no tienen ítems.`}
            </p>
          )}
        </div>

        <div className="modal-footer">
          <Button variant="secondary" onClick={onClose} autoFocus>Cancelar</Button>
          <Button icon={LuBookCheck} onClick={() => onConfirm(documentos)}>
            {varios ? `Sí, contabilizar ${documentos.length}` : 'Sí, contabilizar'}
          </Button>
        </div>
      </div>
    </div>
  );
}
