'use client';

import { useEffect } from 'react';
import { LuBookCheck, LuFileText, LuPencil, LuPlus, LuPrinter, LuSave } from 'react-icons/lu';
import './DocumentoDetalleModal.css';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import DocumentoDetalle from '../DocumentoDetalle/DocumentoDetalle';
import { ESTADO_LABEL, ESTADO_TONE } from '@/hooks/DocumentosPorPagar/mockCatalogo';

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

  // En borrador se puede imprimir (una vez que tenga detalle); contabilizado solo se imprime.
  const esBorrador = documento.estado === 'borrador';
  const esContabilizado = documento.estado === 'contabilizado';

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card dpp-detalle-modal" role="dialog" aria-modal="true" aria-labelledby="dpp-detalle-modal-title">
        <ModalHeader
          icon={LuFileText}
          tone="primary"
          title={`Documento ${documento.numero}`}
          titleId="dpp-detalle-modal-title"
          titleAdornment={<Badge tone={ESTADO_TONE[documento.estado]}>{ESTADO_LABEL[documento.estado]}</Badge>}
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
              <Button variant="primary" icon={LuPlus} onClick={() => onAccion?.('agregarItems', documento)}>
                Agregar detalle
              </Button>
            )}
            onEditarItem={esBorrador ? (it) => onAccion?.('editarItem', documento, it) : undefined}
            onEliminarItem={esBorrador ? (it) => onAccion?.('eliminarItem', documento, it) : undefined}
          />
        </div>
        {esBorrador && (
          <div className="modal-footer">
            <Button variant="secondary-accent" icon={LuPencil} onClick={() => onAccion?.('editar', documento)}>
              Editar
            </Button>
            <Button
              variant="secondary-accent"
              icon={LuPrinter}
              disabled={documento.items.length === 0}
              title={documento.items.length === 0 ? 'Agrega al menos un detalle para imprimir' : undefined}
              onClick={() => onAccion?.('imprimir', documento)}
            >
              Imprimir
            </Button>
            <Button variant="secondary-accent" icon={LuSave} disabled={!sucio} title={sucio ? undefined : 'No hay cambios por guardar'} onClick={() => onAccion?.('guardar', documento)}>
              Guardar
            </Button>
            <Button
              variant="secondary-accent"
              icon={LuBookCheck}
              disabled={documento.items.length === 0}
              title={documento.items.length === 0 ? 'Agrega al menos un detalle para contabilizar' : undefined}
              onClick={() => onAccion?.('contabilizar', documento)}
            >
              Contabilizar
            </Button>
          </div>
        )}
        {esContabilizado && (
          <div className="modal-footer">
            <Button variant="secondary-accent" icon={LuPrinter} onClick={() => onAccion?.('imprimir', documento)}>
              Imprimir
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
