'use client';

import { useState } from 'react';
import { LuFileSearch } from 'react-icons/lu';
import './DocumentoDetalle.css';
import Badge from '@/Components/Badge/Badge';
import ChipFilter from '@/Components/ChipFilter/ChipFilter';
import ItemsTable from '../ItemsTable/ItemsTable';
import PagosTable from '../PagosTable/PagosTable';
import TotalesStrip from '../TotalesStrip/TotalesStrip';
import { calcularTotales } from '@/hooks/DocumentosPorPagar/calculos';

// Detalle del documento seleccionado: banda con tercero y concepto, pestañas
// (ítems / comprobantes de egreso / egreso de caja menor) y franja de totales.
// El padre lo monta con `key={documento.numero}` para que la pestaña vuelva a
// "Ítems" al cambiar de documento.
// `itemsConPanel`: los ítems se muestran con el panel de desglose a la derecha
// (modal); sin él, en una tabla ancha de una fila por ítem (modo Dividida).
export default function DocumentoDetalle({ documento, itemsConPanel = false, onAgregarItems }) {
  const [tab, setTab] = useState('items');

  if (!documento) {
    return (
      <div className="dpp-empty" role="status">
        <LuFileSearch className="icon" aria-hidden="true" />
        <p>Selecciona un documento para ver su detalle.</p>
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
      <div className="dpp-detalle-banda">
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
      </div>

      <div className="chip-group dpp-detalle-tabs" role="tablist" aria-label="Detalle del documento">
        {tabs.map((t) => (
          <ChipFilter
            key={t.value}
            role="tab"
            aria-selected={tab === t.value}
            active={tab === t.value}
            count={t.count}
            onClick={() => setTab(t.value)}
          >
            {t.label}
          </ChipFilter>
        ))}
      </div>

      <div className="dpp-detalle-panel" role="tabpanel">
        {tab === 'items' && <ItemsTable items={documento.items} conPanel={itemsConPanel} onAgregar={onAgregarItems} />}
        {tab === 'comprobantes' && <PagosTable variante="comprobantes" filas={documento.comprobantes} />}
        {tab === 'cajaMenor' && <PagosTable variante="cajaMenor" filas={documento.cajaMenor} />}
      </div>

      <TotalesStrip totales={calcularTotales(documento.items)} />
    </>
  );
}
