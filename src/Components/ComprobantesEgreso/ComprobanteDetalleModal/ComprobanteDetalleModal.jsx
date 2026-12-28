'use client';

import { useEffect } from 'react';
import { LuBookCheck, LuFileText, LuMail, LuPrinter, LuSave } from 'react-icons/lu';
import './ComprobanteDetalleModal.css';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import ComprobanteDetalle from '../ComprobanteDetalle/ComprobanteDetalle';
import { admiteCambios, motivoNoContabilizable } from '@/hooks/ComprobantesEgreso/estados';
import { ESTADO_LABEL, ESTADO_TONE } from '@/hooks/ComprobantesEgreso/mockComprobantes';

// Modal de "Ver detalle" del modo Lista (en el modo Dividida el mismo contenido
// ya está en pantalla, debajo de la lista). `comprobante` null = cerrado.
export default function ComprobanteDetalleModal({ comprobante, facturas, hoy, onClose, onGuardar, sucio = false, onAccion }) {
  useEffect(() => {
    if (!comprobante) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [comprobante, onClose]);

  if (!comprobante) return null;

  // Como en Documentos por pagar: "Editar encabezado" va en la banda y agregar, con la lista; un
  // comprobante activo tiene Guardar (secundario) y Contabilizar (siempre el principal; con
  // cambios pendientes los incluye y dice "Guardar y contabilizar"), y solo uno contabilizado se imprime.
  const activo = admiteCambios(comprobante);

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card ce-detalle-modal" role="dialog" aria-modal="true" aria-labelledby="ce-detalle-modal-title">
        <ModalHeader
          icon={LuFileText}
          tone="primary"
          title={`Comprobante ${comprobante.numero}`}
          titleId="ce-detalle-modal-title"
          titleAdornment={<Badge tone={ESTADO_TONE[comprobante.estado]}>{ESTADO_LABEL[comprobante.estado]}</Badge>}
          onClose={onClose}
          closeLabel="Cerrar detalle"
          autoFocusClose
        />
        <div className="ce-detalle-modal-body">
          <ComprobanteDetalle
            comprobante={comprobante}
            facturas={facturas}
            hoy={hoy}
            onEditar={(c) => onAccion?.('editar', c)}
            onNuevoDetalle={(c) => onAccion?.('nuevoDetalle', c)}
            onAgregarDocumentos={(c) => onAccion?.('agregarDocumentos', c)}
            onEditarDetalle={(c, detalle) => onAccion?.('editarDetalle', c, detalle)}
            onEliminarDetalle={(c, detalle) => onAccion?.('eliminarDetalle', c, detalle)}
          />
        </div>
        {activo ? (
          <div className="modal-footer">
            {sucio && <Badge tone="warn" dot className="ce-footer-aviso">Cambios sin guardar</Badge>}
            <Button variant="secondary-accent" icon={LuSave} disabled={!sucio} title={sucio ? undefined : 'No hay cambios por guardar'} onClick={() => onGuardar?.(comprobante)}>Guardar</Button>
            <Button icon={LuBookCheck} disabled={!!motivoNoContabilizable(comprobante)} title={motivoNoContabilizable(comprobante)} onClick={() => onAccion?.('contabilizar', comprobante)}>{sucio ? 'Guardar y contabilizar' : 'Contabilizar'}</Button>
          </div>
        ) : (
          <div className="modal-footer">
            {/* Enviar por correo al tercero: deshabilitado hasta que haya backend (PDF en servidor + correo). */}
            <Button variant="secondary-accent" icon={LuMail} disabled title="Enviar el comprobante al correo del tercero: disponible próximamente.">Enviar por correo</Button>
            <Button variant="secondary-accent" icon={LuPrinter} onClick={() => onAccion?.('imprimir', comprobante)}>Imprimir</Button>
          </div>
        )}
      </div>
    </div>
  );
}
