'use client';

import { useState } from 'react';
import { LuFilePlus2, LuFileSearch, LuPencil, LuPlus, LuTriangleAlert } from 'react-icons/lu';
import './ComprobanteDetalle.css';
import Button from '@/Components/Button/Button';
import Badge from '@/Components/Badge/Badge';
import Tabs from '@/Components/Tabs/Tabs';
import DetalleGrid from '../DetalleGrid/DetalleGrid';
import ItemsDocumento from '../ItemsDocumento/ItemsDocumento';
import ComprobanteTotalesStrip from '../ComprobanteTotalesStrip/ComprobanteTotalesStrip';
import { estaVencido } from '@/hooks/DocumentosPorPagar/filtros';
import { formatFecha, formatMoneda, venceRelativo } from '@/hooks/DocumentosPorPagar/formato';
import { calcularTotales } from '@/hooks/ComprobantesEgreso/totales';
import { admiteCambios, cantidadDetalles } from '@/hooks/ComprobantesEgreso/estados';
import { datosPago, filasLiquidacionesYDocs } from '@/hooks/ComprobantesEgreso/detalleComprobante';

// Liquidaciones (LQ) y documentos por pagar (DP) en una sola grilla; "Tipo" las distingue.
const TIPO_DOC = {
  LQ: { label: 'Liquidación', tone: 'info' },
  DP: { label: 'Documento', title: 'Documento por pagar', tone: 'neutral' },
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

// "Ajuste" solo si alguna fila lo tiene: casi siempre sería una columna de ceros.
const conAjustes = (filas) => filas.some((f) => f.ajuste);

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
      <span className="ce-ellipsis" title={conTercero ? f.tercero : f.concepto}>{(conTercero ? f.tercero : f.concepto) || '—'}</span>,
      conTercero && conConcepto ? f.concepto : '',
    ),
  };
}

// Lo que falta por pagar después de este pago, y si lo cubre todo o es un abono. Un pago mayor
// que el saldo (la factura se pagó con otro comprobante) se avisa aquí, antes de contabilizar.
const COL_QUEDA = {
  key: 'queda',
  label: 'Queda por pagar',
  tipo: 'money',
  render: (f) => (
    <div className="ce-cell-2 ce-cell-end">
      <span>{formatMoneda(Math.max(0, f.queda))}</span>
      {f.queda < 0
        ? <span className="ce-sub ce-detalle-alerta"><LuTriangleAlert className="icon" aria-hidden="true" />Supera el saldo</span>
        : <span className="ce-sub">{f.queda === 0 ? 'Pago total' : 'Abono'}</span>}
    </div>
  ),
};

/** Vencimiento de la factura; mientras el comprobante es borrador, con el relativo a hoy. */
const colVence = (hoy) => ({
  key: 'vence',
  label: 'Vence',
  render: (f) => (
    <div className="ce-cell-2">
      <span>{formatFecha(f.vence)}</span>
      {hoy && f.vence && f.factura.estado !== 'anulado' && f.saldo > 0 && (
        <span className={`ce-sub${estaVencido(f.factura, hoy) ? ' ce-detalle-alerta' : ''}`}>{venceRelativo(f.vence, hoy)}</span>
      )}
    </div>
  ),
});

function columnasLiqDocs(filas, razonSocial, hoy) {
  return [
    COL_ITEM,
    {
      key: 'tipo',
      label: 'Tipo',
      angosto: true,
      render: (f) => <Badge tone={TIPO_DOC[f.tipo].tone} title={TIPO_DOC[f.tipo].title}>{TIPO_DOC[f.tipo].label}</Badge>,
    },
    // Número interno + el del proveedor (el que se lee en la factura).
    { key: 'documento', label: 'Número', fuerte: true, render: (f) => dosLineas(<span>{f.documento}</span>, f.docProveedor) },
    filas.some((f) => f.referencia) && { key: 'referencia', label: 'Referencia' },
    colTerceroConcepto(filas, razonSocial),
    filas.some((f) => f.vence) && colVence(hoy),
    COL_SALDO,
    COL_PAGO,
    COL_QUEDA,
    conAjustes(filas) && COL_AJUSTE,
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
    conAjustes(filas) && COL_AJUSTE,
  ].filter(Boolean);
}

// Un documento por pagar se despliega con los ítems de su factura; una liquidación no los tiene.
const desplegarItems = (f) => (f.items.length ? <ItemsDocumento documento={f.documento} items={f.items} /> : null);

const COL_PAGOS_TERCEROS = [
  { key: 'item', label: 'Ítem', tipo: 'num' },
  { key: 'idTercero', label: 'Id. tercero' },
  { key: 'tercero', label: 'Tercero', fuerte: true },
  { key: 'concepto', label: 'Concepto' },
  { key: 'valor', label: 'Valor', tipo: 'money', fuerte: true },
];

// Detalle del comprobante seleccionado: banda con lo que hay que revisar antes de contabilizar
// (tercero, concepto, fecha y de dónde sale, cómo y a dónde va el dinero: `datosPago`) y "Editar
// encabezado" (si se pasa onEditar; lo usa el modal), pestañas (liquidaciones + docs por pagar, y
// facturas / pagos a terceros solo si tienen datos; el detalle de cada documento se ve desplegando
// su fila), "Agregar documentos" (catálogo con
// selección múltiple) y "Agregar liquidación" (la misma ventana, con liquidaciones) debajo de la última fila, editar/eliminar
// por fila y franja de totales. `facturas` (y liquidaciones, con sus pagos): de ahí salen el documento del proveedor,
// el concepto, el vencimiento y el saldo vigente. El padre lo monta con `key={comprobante.numero}`
// para que la pestaña vuelva a la primera al cambiar.
export default function ComprobanteDetalle({
  comprobante, facturas = [], hoy, onEditar, onNuevoDetalle, onAgregarDocumentos, onEditarDetalle, onEliminarDetalle,
}) {
  const [tabElegida, setTab] = useState('liquidaciones');

  if (!comprobante) {
    return (
      <div className="ce-empty" role="status">
        <LuFileSearch className="icon" aria-hidden="true" />
        <p>Selecciona un comprobante para ver su detalle.</p>
      </div>
    );
  }

  // Facturas y Pagos a terceros no se agregan desde aquí: vacías solo dirían (0).
  const tabs = [
    { value: 'liquidaciones', label: 'Liquidaciones y documentos por pagar', count: comprobante.liquidaciones.length + comprobante.docsPorPagar.length },
    comprobante.facturas.length > 0 && { value: 'facturas', label: 'Facturas', count: comprobante.facturas.length },
    comprobante.pagosTerceros.length > 0 && { value: 'pagosTerceros', label: 'Pagos a terceros', count: comprobante.pagosTerceros.length },
  ].filter(Boolean);
  // Al eliminar su última fila, la pestaña desaparece: se vuelve a la primera.
  const tab = tabs.some((t) => t.value === tabElegida) ? tabElegida : 'liquidaciones';

  const liquidacionesYDocs = filasLiquidacionesYDocs(comprobante, facturas);
  // Editar / eliminar por fila. Un comprobante contabilizado no admite cambios: como en
  // Documentos por pagar, la columna Acciones ni aparece (en vez de íconos deshabilitados).
  const sinCambios = !admiteCambios(comprobante);
  const acciones = !sinCambios && (onEditarDetalle || onEliminarDetalle) ? {
    onEditar: (fila) => onEditarDetalle?.(comprobante, { tab, fila }),
    onEliminar: (fila) => onEliminarDetalle?.(comprobante, { tab, fila }),
  } : undefined;
  // Agregar vive con la lista (debajo de la última fila), no en la banda: el único botón primary
  // del modal es Contabilizar. Con el comprobante vacío, "Agregar documentos" es lo que toca hacer.
  const vacio = liquidacionesYDocs.length === 0;
  const agregar = !sinCambios && (onAgregarDocumentos || onNuevoDetalle) ? (
    <>
      {/* Varios documentos del tercero de una vez, cada uno por su saldo. */}
      {onAgregarDocumentos && (
        <Button variant={vacio ? 'primary' : 'outline'} size="sm" icon={LuFilePlus2} onClick={() => onAgregarDocumentos(comprobante)}>
          Agregar documentos
        </Button>
      )}
      {onNuevoDetalle && (
        <Button variant="secondary-accent" size="sm" icon={LuPlus} onClick={() => onNuevoDetalle(comprobante)}>
          Agregar liquidación
        </Button>
      )}
    </>
  ) : undefined;
  const datos = [
    { label: 'Tercero', valor: comprobante.razonSocial, sub: `Id: ${comprobante.idTercero}` },
    { label: 'Concepto', valor: comprobante.concepto || '—' },
    { label: 'Fecha', valor: formatFecha(comprobante.fecha) },
    ...datosPago(comprobante),
  ];

  return (
    <>
      <div className="ce-detalle-banda ce-detalle-banda-fija">
        <div className="ce-detalle-datos">
          {datos.map((d) => (
            <div key={d.label} className="ce-detalle-dato">
              <span className="ce-detalle-label">{d.label}</span>
              <span className={`ce-detalle-valor${d.falta ? ' ce-detalle-falta' : ''}`} title={d.sub ? `${d.valor} · ${d.sub}` : d.valor}>
                {d.falta && <LuTriangleAlert className="icon" aria-hidden="true" />}
                <span className="ce-detalle-corte">{d.valor}</span>
                {d.sub && <span className="ce-detalle-id">&nbsp;· {d.sub}</span>}
              </span>
            </div>
          ))}
        </div>
        {/* Como en Documentos por pagar: un comprobante contabilizado no muestra esta acción. */}
        {!sinCambios && onEditar && (
          <div className="ce-detalle-banda-accion">
            <Button variant="secondary-accent" size="sm" icon={LuPencil} onClick={() => onEditar(comprobante)}>
              Editar encabezado
            </Button>
          </div>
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
          <DetalleGrid
            titulo="Liquidaciones y documentos por pagar"
            tituloVisible={false}
            columnas={columnasLiqDocs(liquidacionesYDocs, comprobante.razonSocial, sinCambios ? undefined : hoy)}
            filas={liquidacionesYDocs}
            rowKey="clave"
            acciones={acciones}
            pie={agregar}
            desplegar={desplegarItems}
            // En el modal (con alto de sobra); en la vista dividida arranca cerrada.
            abrirUnica={Boolean(onEditar)}
            vacioTitulo={agregar && 'Agrega los documentos a pagar'}
            vacio={agregar ? (
              <>
                Elige una o varias facturas por pagar de <strong>{comprobante.razonSocial}</strong>
                {/* Sin doble punto si la razón social ya termina en uno ("S.A.S."). */}
                {comprobante.razonSocial.endsWith('.') ? '' : '.'} Cada una entra por
                su saldo; si es un abono, después cambias el valor.
              </>
            ) : 'Este comprobante todavía no tiene liquidaciones ni documentos por pagar.'}
          />
        )}
        {tab === 'facturas' && (
          <DetalleGrid columnas={columnasFacturas(comprobante.facturas, comprobante.razonSocial)} filas={comprobante.facturas} titulo="Facturas" tituloVisible={false} acciones={acciones} vacio="Este comprobante no tiene facturas." />
        )}
        {tab === 'pagosTerceros' && (
          <DetalleGrid columnas={COL_PAGOS_TERCEROS} filas={comprobante.pagosTerceros} titulo="Pagos a terceros" tituloVisible={false} acciones={acciones} vacio="Este comprobante no tiene pagos a terceros." />
        )}
      </div>

      {/* Sin nada cargado todo sería 0,00: la franja aparece con el primer ítem (como en una factura). */}
      {cantidadDetalles(comprobante) > 0 && <ComprobanteTotalesStrip totales={calcularTotales(comprobante)} />}
    </>
  );
}
