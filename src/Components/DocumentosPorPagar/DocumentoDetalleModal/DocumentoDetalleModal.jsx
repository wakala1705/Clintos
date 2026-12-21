'use client';

import { useEffect } from 'react';
import {
  LuBan, LuBookCheck, LuFileText, LuPencil, LuPlus, LuPrinter, LuSave, LuTrash2,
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
export default function DocumentoDetalleModal({ documento, onClose, sucio = false, onAccion }) {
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

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card dpp-detalle-modal" role="dialog" aria-modal="true" aria-labelledby="dpp-detalle-modal-title">
        <ModalHeader
          icon={LuFileText}
          tone="primary"
          title={`Factura ${documento.numero}`}
          titleId="dpp-detalle-modal-title"
          titleAdornment={<Badge tone={ESTADO_TONE[documento.estado]}>{ESTADO_LABEL[documento.estado]}</Badge>}
          // Los cambios del modal (ítems, encabezado) solo se conservan al pulsar Guardar.
          trailing={sucio ? <Badge tone="warn" dot>Cambios sin guardar</Badge> : undefined}
          onClose={onClose}
          closeLabel="Cerrar detalle"
          autoFocusClose
        />
        <div className="dpp-detalle-modal-body">
          <DocumentoDetalle
            documento={documento}
            itemsConPanel
            conDatosDocumento
            bandaAccion={esBorrador && (
              <>
                <Button variant="secondary-accent" icon={LuPencil} onClick={() => onAccion?.('editar', documento)}>
                  Editar
                </Button>
                <Button variant="primary" icon={LuPlus} onClick={() => onAccion?.('agregarItems', documento)}>
                  Agregar ítem
                </Button>
              </>
            )}
            onEditarItem={esBorrador ? (it) => onAccion?.('editarItem', documento, it) : undefined}
            onEliminarItem={esBorrador ? (it) => onAccion?.('eliminarItem', documento, it) : undefined}
          />
        </div>
        {esBorrador && (
          <div className="modal-footer">
            <Button variant="danger-outline" icon={LuTrash2} className="dpp-footer-izq" onClick={() => onAccion?.('eliminar', documento)}>
              Eliminar borrador
            </Button>
            <Button variant="secondary-accent" icon={LuSave} disabled={!sucio} title={sucio ? undefined : 'No hay cambios por guardar'} onClick={() => onAccion?.('guardar', documento)}>
              Guardar
            </Button>
            <Button
              variant="secondary-accent"
              icon={LuBookCheck}
              disabled={documento.items.length === 0}
              title={documento.items.length === 0 ? 'Agrega al menos un ítem para contabilizar' : undefined}
              onClick={() => onAccion?.('contabilizar', documento)}
            >
              Contabilizar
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
            <Button variant="secondary-accent" icon={LuPrinter} onClick={() => onAccion?.('imprimir', documento)}>
              Imprimir
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
