'use client';

import { useEffect } from 'react';
import { LuArrowRight, LuBookCheck, LuInfo, LuTriangleAlert } from 'react-icons/lu';
import './ConfirmarContabilizarModal.css';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import { cantidadDetalles } from '@/hooks/ComprobantesEgreso/estados';
import { ESTADO_LABEL, ESTADO_TONE } from '@/hooks/ComprobantesEgreso/mockComprobantes';
import { calcularTotales } from '@/hooks/ComprobantesEgreso/totales';
import { itemsAnticipo } from '@/hooks/ComprobantesEgreso/anticipos';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

// Qué cambia según el documento: nombre, cantidad de ítems y el valor que se muestra.
const TIPOS = {
  comprobante: {
    nombre: 'comprobante', titulo: 'Comprobante', etiquetaTotal: 'Total egreso',
    detalles: cantidadDetalles, total: (c) => calcularTotales(c).egreso,
  },
  anticipo: {
    nombre: 'anticipo', titulo: 'Anticipo', etiquetaTotal: 'Valor del anticipo',
    detalles: (a) => itemsAnticipo(a).length, total: (a) => a.anticipo,
  },
};

// Confirmación antes de contabilizar un comprobante activo (mismo diálogo que
// ContabilizarDocumentoModal de Documentos por pagar): el cambio de estado es definitivo,
// después solo se puede imprimir. Se monta por encima del modal de detalle: Escape cierra
// solo este diálogo. `comprobante` null = cerrado. `sucio`: hay cambios sin guardar, que
// se contabilizan igual (se avisa). `tipo="anticipo"`: el mismo diálogo para un anticipo
// (`comprobante` = su registro). `problemas` (problemasDePago): facturas o liquidaciones que impiden
// contabilizar; se listan en lugar de la confirmación y no se ofrece "Sí, contabilizar".
// Clases .ce-confirm-* en ../shared/shared.css.
export default function ConfirmarContabilizarModal({ comprobante, problemas = [], sucio = false, onConfirm, onClose, tipo = 'comprobante' }) {
  const abierto = Boolean(comprobante);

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

  const t = TIPOS[tipo] ?? TIPOS.comprobante;
  const total = t.total(comprobante);
  const nDetalles = t.detalles(comprobante);
  const bloqueado = problemas.length > 0;

  return (
    <div className="modal-overlay ce-confirm-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card ce-confirm-modal ccc-modal" role="alertdialog" aria-modal="true" aria-labelledby="ccc-title" aria-describedby="ccc-msg">
        <ModalHeader
          icon={bloqueado ? LuTriangleAlert : LuBookCheck}
          tone="warning"
          title={bloqueado ? `No se puede contabilizar el ${t.nombre}` : `Contabilizar ${t.nombre}`}
          titleId="ccc-title"
          subtitle={`${t.titulo} ${comprobante.numero}`}
          onClose={onClose}
          closeLabel={bloqueado ? 'Cerrar' : 'Cancelar'}
        />

        {bloqueado ? (
          <div className="ccc-body">
            <p className="ce-confirm-msg ccc-msg" id="ccc-msg">
              {problemas.length === 1
                ? `Corrige esta ${problemas[0].liquidacion ? 'liquidación' : 'factura'} en el comprobante, o quítala, para contabilizarlo.`
                : `Corrige ${problemas.some((p) => p.liquidacion) ? 'estos pagos' : 'estas facturas'} en el comprobante, o ${problemas.some((p) => p.liquidacion) ? 'quítalos' : 'quítalas'}, para contabilizarlo.`}
            </p>
            <ul className="ccc-problemas">
              {problemas.map((p) => (
                <li key={p.numero}>
                  <strong>{p.liquidacion ? 'Liquidación' : 'Factura'} {p.numero}</strong>
                  <span>{p.motivo}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
        <div className="ccc-body">
          <div className="ccc-estados" aria-label="Cambio de estado">
            <Badge tone={ESTADO_TONE.activo}>{ESTADO_LABEL.activo}</Badge>
            <LuArrowRight className="ccc-flecha" aria-hidden="true" />
            <Badge tone={ESTADO_TONE.contabilizado}>{ESTADO_LABEL.contabilizado}</Badge>
          </div>

          <p className="ce-confirm-msg ccc-msg" id="ccc-msg">
            Una vez contabilizado, el {t.nombre} y sus detalles <strong>no podrán modificarse</strong>.
            Solo podrás imprimirlo.
          </p>

          <dl className="ccc-resumen">
            <div><dt>Razón social</dt><dd>{comprobante.razonSocial}</dd></div>
            <div><dt>Detalles</dt><dd>{nDetalles} {nDetalles === 1 ? 'ítem' : 'ítems'}</dd></div>
            <div><dt>{t.etiquetaTotal}</dt><dd className="ccc-total">{formatMoneda(total)}</dd></div>
          </dl>

          {sucio && (
            <p className="ccc-nota">
              <LuInfo className="icon" aria-hidden="true" />
              Los cambios que aún no guardaste se incluirán al contabilizar.
            </p>
          )}
        </div>
        )}

        <div className="modal-footer">
          <Button variant="secondary" onClick={onClose} autoFocus>{bloqueado ? 'Cerrar' : 'Cancelar'}</Button>
          {!bloqueado && <Button icon={LuBookCheck} onClick={() => onConfirm(comprobante)}>Sí, contabilizar</Button>}
        </div>
      </div>
    </div>
  );
}
