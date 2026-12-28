'use client';

import { useEffect, useRef } from 'react';
import { LuChevronLeft, LuChevronRight, LuFileText } from 'react-icons/lu';
import './VentaDetalleModal.css';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import VentaDetalle, { DianEstado } from '../VentaDetalle/VentaDetalle';
import { TIPO_LABEL } from '@/hooks/FacturasVenta/filtros';

// "Ver detalle" en una ventana (solo consulta). Se monta solo mientras está abierto.
// `nav`: { posicion, total, anterior, siguiente } en la lista filtrada, o null si el documento no está
// en ella (se llegó por un enlace). `onNavegar`: Anterior/Siguiente; `onAbrir`: enlaces factura ↔ nota.
export default function VentaDetalleModal({
  documento, todos, hoy, nav, onNavegar, onAbrir, onCopiar, onClose,
}) {
  const cardRef = useRef(null);

  // Al cambiar de documento, el botón que tenía el foco puede desaparecer o deshabilitarse:
  // el foco se queda en la ventana.
  useEffect(() => {
    const activo = document.activeElement;
    if (!activo || activo === document.body || activo.disabled) cardRef.current?.focus();
  }, [documento.numero]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={cardRef} tabIndex={-1} className="modal-card fve-detalle-modal" role="dialog" aria-modal="true" aria-labelledby="fve-detalle-modal-title">
        <ModalHeader
          icon={LuFileText}
          tone="primary"
          title={`${TIPO_LABEL[documento.tipo]} ${documento.numero}`}
          titleLive
          titleId="fve-detalle-modal-title"
          titleAdornment={<DianEstado documento={documento} onCopiar={onCopiar} />}
          onClose={onClose}
          closeLabel="Cerrar detalle"
          autoFocusClose
        />
        <div className="fve-detalle-modal-body">
          <VentaDetalle key={documento.numero} documento={documento} todos={todos} hoy={hoy} onCopiar={onCopiar} onAbrir={onAbrir} conTitulo />
        </div>
        <div className="modal-footer">
          {nav && (
            <div className="fve-nav" role="group" aria-label="Recorrer la lista">
              <Button variant="secondary" icon={LuChevronLeft} disabled={!nav.anterior} onClick={() => onNavegar(nav.anterior)}>Anterior</Button>
              <span className="fve-nav-posicion">{nav.posicion} de {nav.total}</span>
              <Button variant="secondary" disabled={!nav.siguiente} onClick={() => onNavegar(nav.siguiente)}>
                Siguiente
                <LuChevronRight className="fve-nav-icon" aria-hidden="true" />
              </Button>
            </div>
          )}
          <Button variant="secondary" onClick={onClose}>Cerrar</Button>
        </div>
      </div>
    </div>
  );
}
