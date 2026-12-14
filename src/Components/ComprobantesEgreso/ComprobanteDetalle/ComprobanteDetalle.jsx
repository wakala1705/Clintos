'use client';

import { useState } from 'react';
import { LuFileSearch, LuPlus } from 'react-icons/lu';
import './ComprobanteDetalle.css';
import Button from '@/Components/Button/Button';
import Badge from '@/Components/Badge/Badge';
import Tabs from '@/Components/Tabs/Tabs';
import DetalleGrid from '../DetalleGrid/DetalleGrid';
import ComprobanteTotalesStrip from '../ComprobanteTotalesStrip/ComprobanteTotalesStrip';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import { calcularTotales } from '@/hooks/ComprobantesEgreso/totales';
import { admiteCambios, motivoSinCambios } from '@/hooks/ComprobantesEgreso/estados';

// Liquidaciones (LQ) y documentos por pagar (DP) en una sola grilla; "Tipo" las distingue.
const TIPO_DOC = {
  LQ: { label: 'LQ', title: 'Liquidación', tone: 'info' },
  DP: { label: 'DP', title: 'Documento por pagar', tone: 'neutral' },
};
// Columnas con celdas de dos líneas (principal + secundaria gris) para que la fila no se
// reparta en 11 columnas: Documento = [Tipo] número + referencia; Tercero/Concepto juntos;
// Ajuste = valor + id. Sin scroll horizontal en el modal (1280px).
const dosLineas = (principal, sub) => (
  <div className="ce-cell-2">
    {principal}
    {sub ? <span className="ce-sub">{sub}</span> : null}
  </div>
);

const COL_ITEM = { key: 'item', label: 'Ítem', tipo: 'num', angosto: true };
const COL_SALDO = { key: 'saldo', label: 'Saldo', tipo: 'money' };
const COL_PAGO = { key: 'pago', label: 'Valor pago', tipo: 'money', fuerte: true };
const COL_AJUSTE = {
  key: 'ajuste',
  label: 'Ajuste',
  tipo: 'money',
  render: (f) => (
    <div className="ce-cell-2 ce-cell-end">
      <span>{formatMoneda(f.ajuste)}</span>
      {f.idAjuste ? <span className="ce-sub">Id. {f.idAjuste}</span> : null}
    </div>
  ),
};

/**
 * "Tercero" solo si algún tercero difiere del de la banda de arriba (si todos son el
 * mismo, repetirlo es ruido); "Concepto" solo si alguna fila lo trae. Con ambos se
 * muestran juntos, tercero arriba y concepto debajo. Si no hay ninguno, no hay columna.
 */
function colTerceroConcepto(filas, razonSocial) {
  const conTercero = filas.some((f) => f.tercero !== razonSocial);
  const conConcepto = filas.some((f) => f.concepto);
  if (!conTercero && !conConcepto) return null;
  const label = conTercero && conConcepto ? 'Tercero / Concepto' : conTercero ? 'Tercero' : 'Concepto';
  return {
    key: 'tercero',
    label,
    render: (f) => dosLineas(
      <span>{(conTercero ? f.tercero : f.concepto) || '—'}</span>,
      conTercero && conConcepto ? f.concepto : '',
    ),
  };
}

function columnasLiqDocs(filas, razonSocial) {
  return [
    COL_ITEM,
    {
      key: 'tipo',
      label: 'LQ / DP',
      angosto: true,
      render: (f) => <Badge tone={TIPO_DOC[f.tipo].tone} title={TIPO_DOC[f.tipo].title}>{TIPO_DOC[f.tipo].label}</Badge>,
    },
    { key: 'documento', label: 'Número', fuerte: true },
    { key: 'referencia', label: 'Referencia' },
    colTerceroConcepto(filas, razonSocial),
    COL_SALDO,
    COL_PAGO,
    COL_AJUSTE,
  ].filter(Boolean);
}

function columnasFacturas(filas, razonSocial) {
  return [
    COL_ITEM,
    { key: 'doc', label: 'Factura', fuerte: true },
    { key: 'referencia', label: 'Referencia' },
    colTerceroConcepto(filas, razonSocial),
    COL_SALDO,
    { ...COL_PAGO, label: 'Pago' },
    COL_AJUSTE,
  ].filter(Boolean);
}

/** Une liquidaciones y documentos por pagar en filas con la misma forma, numeradas de nuevo. */
function unirLiquidacionesYDocs(c) {
  const lq = c.liquidaciones.map((l) => ({
    tipo: 'LQ', origen: 'liquidaciones', itemOrigen: l.item, documento: l.liquidacion, saldo: l.saldo, tercero: l.tercero, concepto: l.concepto,
    referencia: l.referencia, pago: l.valorPago, idAjuste: l.idAjuste, ajuste: l.valorAjuste,
  }));
  const dp = c.docsPorPagar.map((d) => ({
    tipo: 'DP', origen: 'docsPorPagar', itemOrigen: d.item, documento: d.doc, saldo: d.saldo, tercero: d.tercero, concepto: '',
    referencia: d.referencia, pago: d.pago, idAjuste: '', ajuste: d.ajuste,
  }));
  return [...lq, ...dp].map((f, i) => ({ ...f, item: i + 1 }));
}
const COL_DETALLE_DOCS = [
  COL_ITEM,
  { key: 'doc', label: 'Doc. por pagar', fuerte: true },
  { key: 'gasto', label: 'Gasto', render: (f) => dosLineas(<span>{f.gasto}</span>, f.codGasto) },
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

// Detalle del comprobante seleccionado: banda con razón social, fecha, cheque (y si es
// postfechado) y apertura de caja,
// pestañas (liquidaciones + docs por pagar / facturas / detalle de documentos /
// pagos a terceros), botón "Agregar detalle" en la banda, editar/eliminar por fila y franja de totales. El padre lo monta con
// `key={comprobante.numero}` para que la pestaña vuelva a la primera al cambiar.
export default function ComprobanteDetalle({
  comprobante, onNuevoDetalle, onEditarDetalle, onEliminarDetalle,
}) {
  const [tab, setTab] = useState('liquidaciones');

  if (!comprobante) {
    return (
      <div className="ce-empty" role="status">
        <LuFileSearch className="icon" aria-hidden="true" />
        <p>Selecciona un comprobante para ver su detalle.</p>
      </div>
    );
  }

  const liquidacionesYDocs = unirLiquidacionesYDocs(comprobante);
  // Editar / eliminar por fila; un comprobante contabilizado no admite cambios.
  const sinCambios = !admiteCambios(comprobante);
  const acciones = (onEditarDetalle || onEliminarDetalle) ? {
    onEditar: (fila) => onEditarDetalle?.(comprobante, { tab, fila }),
    onEliminar: (fila) => onEliminarDetalle?.(comprobante, { tab, fila }),
    disabled: sinCambios,
    disabledTitle: motivoSinCambios(comprobante),
  } : undefined;
  const tabs = [
    { value: 'liquidaciones', label: 'Liquidaciones / Doc. por pagar', count: liquidacionesYDocs.length },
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
        <div className="ce-detalle-dato">
          <span className="ce-detalle-label">Cheque postfechado</span>
          <span className="ce-detalle-valor">{comprobante.chePostf === 1 ? 'Sí' : 'No'}</span>
        </div>
        <div className="ce-detalle-dato">
          <span className="ce-detalle-label">Apertura</span>
          <span className="ce-detalle-valor">{comprobante.apertura || '—'}</span>
        </div>
        {onNuevoDetalle && (
          <Button
            className="ce-detalle-banda-accion"
            size="sm"
            icon={LuPlus}
            disabled={sinCambios}
            title={motivoSinCambios(comprobante)}
            onClick={() => onNuevoDetalle(comprobante)}
          >
            Agregar detalle
          </Button>
        )}
      </div>

      <Tabs
        tabs={tabs}
        value={tab}
        onChange={setTab}
        ariaLabel="Detalle del comprobante"
      />

      <div className="ce-detalle-panel" role="tabpanel">
        {tab === 'liquidaciones' && (
          <DetalleGrid titulo="Liquidaciones y documentos por pagar" columnas={columnasLiqDocs(liquidacionesYDocs, comprobante.razonSocial)} filas={liquidacionesYDocs} rowKey="item" acciones={acciones} vacio="Este comprobante no tiene liquidaciones ni documentos por pagar." />
        )}
        {tab === 'facturas' && (
          <DetalleGrid columnas={columnasFacturas(comprobante.facturas, comprobante.razonSocial)} filas={comprobante.facturas} titulo="Facturas" acciones={acciones} vacio="Este comprobante no tiene facturas." />
        )}
        {tab === 'detalleDocs' && (
          <DetalleGrid columnas={COL_DETALLE_DOCS} filas={comprobante.detalleDocs} titulo="Detalle documentos por pagar" acciones={acciones} vacio="Este comprobante no tiene detalle de documentos por pagar." />
        )}
        {tab === 'pagosTerceros' && (
          <DetalleGrid columnas={COL_PAGOS_TERCEROS} filas={comprobante.pagosTerceros} titulo="Pagos a terceros" acciones={acciones} vacio="Este comprobante no tiene pagos a terceros." />
        )}
      </div>

      <ComprobanteTotalesStrip totales={calcularTotales(comprobante)} />
    </>
  );
}
