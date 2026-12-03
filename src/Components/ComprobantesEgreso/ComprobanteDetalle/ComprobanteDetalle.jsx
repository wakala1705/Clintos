'use client';

import { useState } from 'react';
import { LuFileSearch } from 'react-icons/lu';
import './ComprobanteDetalle.css';
import ChipFilter from '@/Components/ChipFilter/ChipFilter';
import DetalleGrid from '../DetalleGrid/DetalleGrid';
import ComprobanteTotalesStrip from '../ComprobanteTotalesStrip/ComprobanteTotalesStrip';
import { formatFecha } from '@/hooks/DocumentosPorPagar/formato';
import { calcularTotales } from '@/hooks/ComprobantesEgreso/totales';

const COL_LIQUIDACIONES = [
  { key: 'item', label: 'Ítem', tipo: 'num' },
  { key: 'liquidacion', label: 'Liquidación', fuerte: true },
  { key: 'saldo', label: 'Saldo', tipo: 'money' },
  { key: 'tercero', label: 'Tercero' },
  { key: 'concepto', label: 'Concepto' },
  { key: 'referencia', label: 'Referencia' },
  { key: 'valorPago', label: 'Valor pago', tipo: 'money', fuerte: true },
  { key: 'idAjuste', label: 'Id. ajuste' },
  { key: 'valorAjuste', label: 'Valor ajuste', tipo: 'money' },
];
const COL_DOCS_POR_PAGAR = [
  { key: 'item', label: 'Ítem', tipo: 'num' },
  { key: 'doc', label: 'Doc. por pagar', fuerte: true },
  { key: 'saldo', label: 'Saldo', tipo: 'money' },
  { key: 'tercero', label: 'Tercero' },
  { key: 'referencia', label: 'Referencia' },
  { key: 'pago', label: 'Pago', tipo: 'money', fuerte: true },
  { key: 'ajuste', label: 'Ajuste', tipo: 'money' },
];
const COL_FACTURAS = COL_DOCS_POR_PAGAR.map((c) => (c.key === 'doc' ? { ...c, label: 'Factura' } : c));
const COL_DETALLE_DOCS = [
  { key: 'item', label: 'Ítem', tipo: 'num' },
  { key: 'doc', label: 'Doc. por pagar', fuerte: true },
  { key: 'codGasto', label: 'Cód. gasto' },
  { key: 'gasto', label: 'Gasto' },
  { key: 'detalle', label: 'Detalle' },
  { key: 'valor', label: 'Valor', tipo: 'money', fuerte: true },
];
const COL_PAGOS_TERCEROS = [
  { key: 'item', label: 'Ítem', tipo: 'num' },
  { key: 'idTercero', label: 'Id. tercero' },
  { key: 'tercero', label: 'Tercero', fuerte: true },
  { key: 'concepto', label: 'Concepto' },
  { key: 'valor', label: 'Valor', tipo: 'money', fuerte: true },
];

// Detalle del comprobante seleccionado: banda con razón social, fecha y cheque,
// pestañas (liquidaciones + docs por pagar / facturas / detalle de documentos /
// pagos a terceros) y franja de totales. El padre lo monta con
// `key={comprobante.numero}` para que la pestaña vuelva a la primera al cambiar.
export default function ComprobanteDetalle({ comprobante }) {
  const [tab, setTab] = useState('liquidaciones');

  if (!comprobante) {
    return (
      <div className="ce-empty" role="status">
        <LuFileSearch className="icon" aria-hidden="true" />
        <p>Selecciona un comprobante para ver su detalle.</p>
      </div>
    );
  }

  const tabs = [
    { value: 'liquidaciones', label: 'Liquidaciones - Doc. por pagar', count: comprobante.liquidaciones.length + comprobante.docsPorPagar.length },
    { value: 'facturas', label: 'Facturas', count: comprobante.facturas.length },
    { value: 'detalleDocs', label: 'Detalle documentos por pagar', count: comprobante.detalleDocs.length },
    { value: 'pagosTerceros', label: 'Pagos a terceros', count: comprobante.pagosTerceros.length },
  ];

  return (
    <>
      <div className="ce-detalle-banda">
        <div className="ce-detalle-dato">
          <span className="ce-detalle-label">Razón social</span>
          <span className="ce-detalle-valor">{comprobante.razonSocial}</span>
        </div>
        <div className="ce-detalle-dato">
          <span className="ce-detalle-label">Id. tercero</span>
          <span className="ce-detalle-valor">{comprobante.idTercero}</span>
        </div>
        <div className="ce-detalle-dato">
          <span className="ce-detalle-label">Fecha</span>
          <span className="ce-detalle-valor">{formatFecha(comprobante.fecha)}</span>
        </div>
        <div className="ce-detalle-dato">
          <span className="ce-detalle-label">N° cheque</span>
          <span className="ce-detalle-valor">{comprobante.noCheque}</span>
        </div>
      </div>

      <div className="chip-group ce-detalle-tabs" role="tablist" aria-label="Detalle del comprobante">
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

      <div className="ce-detalle-panel" role="tabpanel">
        {tab === 'liquidaciones' && (
          <div className="ce-detalle-par">
            <DetalleGrid titulo="Liquidaciones" columnas={COL_LIQUIDACIONES} filas={comprobante.liquidaciones} vacio="Este comprobante no tiene liquidaciones." />
            <DetalleGrid titulo="Documentos por pagar" columnas={COL_DOCS_POR_PAGAR} filas={comprobante.docsPorPagar} vacio="Este comprobante no tiene documentos por pagar." />
          </div>
        )}
        {tab === 'facturas' && (
          <DetalleGrid columnas={COL_FACTURAS} filas={comprobante.facturas} titulo="Facturas" vacio="Este comprobante no tiene facturas." />
        )}
        {tab === 'detalleDocs' && (
          <DetalleGrid columnas={COL_DETALLE_DOCS} filas={comprobante.detalleDocs} titulo="Detalle documentos por pagar" vacio="Este comprobante no tiene detalle de documentos por pagar." />
        )}
        {tab === 'pagosTerceros' && (
          <DetalleGrid columnas={COL_PAGOS_TERCEROS} filas={comprobante.pagosTerceros} titulo="Pagos a terceros" vacio="Este comprobante no tiene pagos a terceros." />
        )}
      </div>

      <ComprobanteTotalesStrip totales={calcularTotales(comprobante)} />
    </>
  );
}
