'use client';

import { useState } from 'react';
import { LuBan, LuFileSearch } from 'react-icons/lu';
import './DocumentoDetalle.css';
import Badge from '@/Components/Badge/Badge';
import Tabs from '@/Components/Tabs/Tabs';
import ItemsTable from '../ItemsTable/ItemsTable';
import PagosTable from '../PagosTable/PagosTable';
import TotalesStrip from '../TotalesStrip/TotalesStrip';
import { calcularTotales } from '@/hooks/DocumentosPorPagar/calculos';
import { estadoPago } from '@/hooks/DocumentosPorPagar/estadoPago';
import { formatFecha } from '@/hooks/DocumentosPorPagar/formato';

// Detalle del documento seleccionado: banda con tercero y concepto, pestañas
// (ítems / comprobantes de egreso / egreso de caja menor) y franja de totales.
// El padre lo monta con `key={documento.numero}` para que la pestaña vuelva a
// "Ítems" al cambiar de documento.
// `itemsConPanel`: los ítems se muestran con el panel de desglose a la derecha
// (modal); sin él, en una tabla ancha de una fila por ítem (modo Dividida).
// `conDatosDocumento`: agrega a la banda el tipo, número y fecha del documento
// (el modal los muestra ahí en vez de como subtítulo del encabezado).
// `bandaAccion`: acción opcional al final de la banda, alineada a la derecha
// (el modal pone ahí "Editar" y "Agregar ítem" si es borrador).
export default function DocumentoDetalle({ documento, itemsConPanel = false, conDatosDocumento = false, bandaAccion, onEditarItem, onEliminarItem }) {
  const [tab, setTab] = useState('items');

  if (!documento) {
    return (
      <div className="dpp-empty" role="status">
        <LuFileSearch className="icon" aria-hidden="true" />
        <p>Selecciona una factura para ver su detalle.</p>
      </div>
    );
  }

  const tabs = [
    { value: 'items', label: 'Ítems', count: documento.items.length },
    { value: 'comprobantes', label: 'Comprobantes de egreso', count: documento.comprobantes.length },
    { value: 'cajaMenor', label: 'Egreso de caja menor', count: documento.cajaMenor.length },
  ];

  return (
    <>
      {/* Anulada: motivo y fecha arriba de todo, en los dos modos (lista y dividida). */}
      {documento.anulacion && (
        <div className="dpp-detalle-anulada" role="note">
          <LuBan className="icon" aria-hidden="true" />
          <span>
            <strong>Anulada el {formatFecha(documento.anulacion.fecha)}.</strong> Motivo: {documento.anulacion.motivo}
          </span>
        </div>
      )}

      <div className="dpp-detalle-banda">
        {conDatosDocumento && (
          <div className="dpp-detalle-dato">
            <span className="dpp-detalle-label">Documento</span>
            <span className="dpp-detalle-valor">
              {`${documento.tipoDoc} N° ${documento.noDocumento} · ${formatFecha(documento.fecha)}`}
            </span>
          </div>
        )}
        <div className="dpp-detalle-dato">
          <span className="dpp-detalle-label">Razón social</span>
          <span className="dpp-detalle-valor">{documento.razonSocial}</span>
        </div>
        <div className="dpp-detalle-dato">
          <span className="dpp-detalle-label">Concepto</span>
          <span className="dpp-detalle-valor">{documento.concepto}</span>
        </div>
        {documento.conDocEquivalente && (
          <Badge tone="info" dot>Con documento equivalente de factura</Badge>
        )}
        {bandaAccion && <div className="dpp-detalle-banda-accion">{bandaAccion}</div>}
        {/* Observaciones del wizard (opcional, paso 2): en su propia línea, solo si se escribió algo. */}
        {documento.observaciones && (
          <div className="dpp-detalle-dato dpp-detalle-observaciones">
            <span className="dpp-detalle-label">Observaciones</span>
            <span className="dpp-detalle-valor" title={documento.observaciones}>{documento.observaciones}</span>
          </div>
        )}
      </div>

      <Tabs tabs={tabs} value={tab} onChange={setTab} ariaLabel="Detalle de la factura" />

      <div className="dpp-detalle-panel" role="tabpanel">
        {tab === 'items' && <ItemsTable items={documento.items} sedeDocumento={documento.sede} conPanel={itemsConPanel} onEditar={onEditarItem} onEliminar={onEliminarItem} />}
        {tab === 'comprobantes' && <PagosTable variante="comprobantes" filas={documento.comprobantes} />}
        {tab === 'cajaMenor' && <PagosTable variante="cajaMenor" filas={documento.cajaMenor} />}
      </div>

      <TotalesStrip totales={calcularTotales(documento.items)} pago={documento.estado === 'anulado' ? null : estadoPago(documento)} />
    </>
  );
}
