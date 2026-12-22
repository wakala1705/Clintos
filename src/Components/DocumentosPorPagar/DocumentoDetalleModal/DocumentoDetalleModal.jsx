'use client';

import { useEffect } from 'react';
import {
  LuBan, LuBookCheck, LuFileText, LuMail, LuPencil, LuPrinter, LuSave, LuTrash2,
} from 'react-icons/lu';
import './DocumentoDetalleModal.css';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import DocumentoDetalle from '../DocumentoDetalle/DocumentoDetalle';
import { ESTADO_LABEL, ESTADO_TONE } from '@/hooks/DocumentosPorPagar/mockCatalogo';
import { motivoNoAnulable } from '@/hooks/DocumentosPorPagar/estados';

// Modal de "Ver detalle" del modo Lista (en el modo Dividida el mismo contenido
// ya está en pantalla, debajo de la lista). `documento` null = cerrado.
// `hoy` ('YYYY-MM-DD'): para "Vence" en la banda (vencida / vencimiento relativo).
export default function DocumentoDetalleModal({
  documento, onClose, sucio = false, onAccion, hoy,
}) {
  useEffect(() => {
    if (!documento) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [documento, onClose]);

  if (!documento) return null;

  // Borrador: Eliminar, Guardar y Contabilizar. Contabilizada: Anular (sin pagos) e Imprimir.
  // Anulada: solo consulta (el motivo va en la banda del detalle). Las acciones destructivas
  // van a la izquierda del pie, separadas de las que avanzan el documento.
  const esBorrador = documento.estado === 'borrador';
  const esContabilizado = documento.estado === 'contabilizado';
  const noAnulable = esContabilizado ? motivoNoAnulable(documento) : undefined;
  const sinItems = documento.items.length === 0;

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card dpp-detalle-modal" role="dialog" aria-modal="true" aria-labelledby="dpp-detalle-modal-title">
        <ModalHeader
          icon={LuFileText}
          tone="primary"
          title={`Factura ${documento.numero}`}
          titleId="dpp-detalle-modal-title"
          titleAdornment={<Badge tone={ESTADO_TONE[documento.estado]}>{ESTADO_LABEL[documento.estado]}</Badge>}
          onClose={onClose}
          closeLabel="Cerrar detalle"
          autoFocusClose
        />
        <div className="dpp-detalle-modal-body">
          <DocumentoDetalle
            documento={documento}
            itemsConDesglose
            conDatosDocumento
            hoy={hoy}
            // La banda solo edita el encabezado. "Agregar ítem" vive con la lista: debajo de la
            // última fila, o como botón principal del estado vacío (no repetirlo aquí).
            bandaAccion={esBorrador && (
              <Button variant="secondary-accent" icon={LuPencil} onClick={() => onAccion?.('editar', documento)}>
                Editar encabezado
              </Button>
            )}
            onEditarItem={esBorrador ? (it) => onAccion?.('editarItem', documento, it) : undefined}
            onEliminarItem={esBorrador ? (it) => onAccion?.('eliminarItem', documento, it) : undefined}
            onAgregarItem={esBorrador ? () => onAccion?.('agregarItems', documento) : undefined}
          />
        </div>
        {/* Jerarquía del pie de un borrador: con cambios pendientes el principal es Guardar y el
            aviso "Cambios sin guardar" va junto a él (no en la esquina opuesta, junto a la X);
            Contabilizar incluye esos cambios, así que lo dice ("Guardar y contabilizar").
            Sin cambios, el principal es Contabilizar. */}
        {esBorrador && (
          <div className="modal-footer">
            <Button variant="danger-outline" icon={LuTrash2} className="dpp-footer-izq" onClick={() => onAccion?.('eliminar', documento)}>
              Eliminar borrador
            </Button>
            {sucio && <Badge tone="warn" dot className="dpp-footer-aviso">Cambios sin guardar</Badge>}
            <Button
              variant={sucio ? 'primary' : 'secondary-accent'}
              icon={LuSave}
              disabled={!sucio}
              title={sucio ? undefined : 'No hay cambios por guardar'}
              onClick={() => onAccion?.('guardar', documento)}
            >
              Guardar
            </Button>
            <Button
              variant={sucio ? 'secondary-accent' : 'primary'}
              icon={LuBookCheck}
              disabled={sinItems}
              title={sinItems ? 'Agrega al menos un ítem para contabilizar' : undefined}
              onClick={() => onAccion?.('contabilizar', documento)}
            >
              {sucio ? 'Guardar y contabilizar' : 'Contabilizar'}
            </Button>
          </div>
        )}
        {esContabilizado && (
          <div className="modal-footer">
            <Button
              variant="danger-outline"
              icon={LuBan}
              className="dpp-footer-izq"
              disabled={Boolean(noAnulable)}
              title={noAnulable}
              onClick={() => onAccion?.('anular', documento)}
            >
              Anular
            </Button>
            {/* Enviar por correo: deshabilitado hasta que haya backend (PDF en servidor + correo). */}
            <Button variant="secondary-accent" icon={LuMail} disabled title="Enviar el registro contable a alguien interno (tesorería, auditoría): disponible próximamente.">
              Enviar por correo
            </Button>
            <Button variant="secondary-accent" icon={LuPrinter} onClick={() => onAccion?.('imprimir', documento)}>
              Imprimir
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
