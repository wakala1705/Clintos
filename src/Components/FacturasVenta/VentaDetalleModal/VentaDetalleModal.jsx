'use client';

import { useEffect } from 'react';
import { LuFileText } from 'react-icons/lu';
import './VentaDetalleModal.css';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import VentaDetalle, { DianBadge } from '../VentaDetalle/VentaDetalle';
import { TIPO_LABEL } from '@/hooks/FacturasVenta/filtros';

// "Ver detalle" en una ventana (solo consulta). Se monta solo mientras está abierto.
export default function VentaDetalleModal({ documento, todos, onCopiar, onClose }) {
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card fve-detalle-modal" role="dialog" aria-modal="true" aria-labelledby="fve-detalle-modal-title">
        <ModalHeader
          icon={LuFileText}
          tone="primary"
          title={`${TIPO_LABEL[documento.tipo]} ${documento.numero}`}
          titleId="fve-detalle-modal-title"
          titleAdornment={<DianBadge documento={documento} />}
          onClose={onClose}
          closeLabel="Cerrar detalle"
          autoFocusClose
        />
        <div className="fve-detalle-modal-body">
          <VentaDetalle documento={documento} todos={todos} onCopiar={onCopiar} conTitulo />
        </div>
        <div className="modal-footer">
          <Button variant="secondary" onClick={onClose}>Cerrar</Button>
        </div>
      </div>
    </div>
  );
}
