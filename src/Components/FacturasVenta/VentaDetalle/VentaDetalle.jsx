'use client';

import { useState } from 'react';
import { LuCopy, LuFileSearch, LuInfo } from 'react-icons/lu';
import './VentaDetalle.css';
import Badge from '@/Components/Badge/Badge';
import Tabs from '@/Components/Tabs/Tabs';
import Tooltip from '@/Components/Tooltip/Tooltip';
import {
  calcularTotales, notasDe, remisionUnica, saldoDe, totalItem,
} from '@/hooks/FacturasVenta/calculos';
import { TIPO_LABEL, estaValidado, haceCuanto } from '@/hooks/FacturasVenta/filtros';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

function Dato({ label, children, largo = false, title }) {
  return (
    <div className={`fve-detalle-dato${largo ? ' fve-detalle-dato-largo' : ''}`}>
      <span className="fve-detalle-label">{label}</span>
      <span className="fve-detalle-valor" title={title}>{children}</span>
    </div>
  );
}

// Estado ante la DIAN y, si está validada, "Copiar CUFE" (el código no se muestra: nadie lo lee,
// se copia; completo en el title). Junto al título en la ventana, o en la banda en Dividida.
export function DianEstado({ documento: d, onCopiar }) {
  if (!estaValidado(d)) return <Badge tone="warn">Sin enviar a la DIAN</Badge>;
  const codigo = d.tipo === 'factura' ? 'CUFE' : 'CUDE';
  return (
    <span className="fve-dian">
      <Badge tone="success">Validada por la DIAN</Badge>
      <button type="button" className="fve-cufe-btn" title={d.cufe} onClick={() => onCopiar(d.cufe, codigo)}>
        <LuCopy className="icon" aria-hidden="true" />
        Copiar {codigo}
      </button>
    </span>
  );
}

// Número de otra factura o nota que abre su detalle.
function EnlaceDocumento({ numero, onAbrir }) {
  return <button type="button" className="fve-link" onClick={() => onAbrir(numero)}>{numero}</button>;
}

// Cifra con su signo cuando no es cero; el cero va atenuado.
function Celda({ label, valor, signo = '', destacado = false, ayuda }) {
  const clase = destacado ? ' destacado' : valor === 0 ? ' fve-total-cero' : '';
  return (
    <div className={`fve-total-cell${clase}`}>
      <dt>
        {label}
        {ayuda && (
          <Tooltip content={ayuda}><LuInfo className="icon fve-total-ayuda" aria-label={ayuda} role="img" /></Tooltip>
        )}
      </dt>
      <dd>{valor !== 0 && signo ? `${signo} ` : ''}{formatMoneda(Math.abs(valor))}</dd>
    </div>
  );
}

// `columnas`: [{ label, num?, valor(fila) }]. Sin filas, el texto de `vacio`.
function TablaSimple({ columnas, filas, clave, vacio }) {
  if (filas.length === 0) return <div className="fve-empty"><p>{vacio}</p></div>;
  return (
    <div className="fve-table-wrap">
      <table className="fve-table">
        <thead>
          <tr>{columnas.map((c) => <th key={c.label} className={c.num ? 'fve-num' : undefined}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={clave(f, i)}>
              {columnas.map((c) => <td key={c.label} className={c.num ? 'fve-num' : undefined}>{c.valor(f, i)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const COLS_ITEMS = [
  { label: 'Ítem', valor: (_, i) => i + 1 },
  { label: 'Código', valor: (it) => it.servicio },
  { label: 'Descripción', valor: (it) => <span className="fve-main">{it.descripcion}</span> },
  { label: 'Remisión', valor: (it) => it.remision },
  { label: 'Cantidad', num: true, valor: (it) => it.cantidad.toLocaleString('es-CO') },
  { label: 'Precio unitario', num: true, valor: (it) => formatMoneda(it.precio) },
  { label: 'IVA', num: true, valor: (it) => (it.iva ? `${it.iva} %` : '—') },
  { label: 'Total', num: true, valor: (it) => <span className="fve-strong">{formatMoneda(totalItem(it).total)}</span> },
];
// Sin columnas que no dicen nada: la remisión, si es una sola para todos los ítems (va en la
// banda), y el IVA, si ninguno tiene (el cero queda en los totales).
const colsItems = (d, remision) => COLS_ITEMS.filter((c) => (
  !(c.label === 'Remisión' && remision) && !(c.label === 'IVA' && d.items.every((it) => !it.iva))
));
const COLS_PAGOS = [
  { label: 'Comprobante', valor: (p) => <span className="fve-strong">{p.comprobante}</span> },
  { label: 'Fecha', valor: (p) => formatFecha(p.fecha) },
  { label: 'Medio de pago', valor: (p) => p.medio },
  { label: 'Valor', num: true, valor: (p) => formatMoneda(p.valor) },
];
const colsNotas = (onAbrir) => [
  { label: 'Nota', valor: (n) => <EnlaceDocumento numero={n.numero} onAbrir={onAbrir} /> },
  { label: 'Tipo', valor: (n) => TIPO_LABEL[n.tipo] },
  { label: 'Fecha', valor: (n) => formatFecha(n.fecha) },
  { label: 'Motivo', valor: (n) => n.motivo },
  { label: 'Valor', num: true, valor: (n) => `${n.tipo === 'notaCredito' ? '−' : '+'} ${formatMoneda(calcularTotales(n).total)}` },
];

// Detalle de solo lectura: datos del cliente y de la DIAN, pestañas (ítems; pagos y notas si es
// factura) y totales como fórmula. Montarlo con `key={numero}` para volver a "Ítems" al cambiar.
// `conTitulo`: quien lo monta ya muestra el número y el estado de la DIAN (la ventana), así que
// la banda no los repite. `onAbrir(numero)`: ir de la factura a su nota y al revés.
export default function VentaDetalle({
  documento: d, todos, hoy, onCopiar, onAbrir, conTitulo = false,
}) {
  const [tab, setTab] = useState('items');

  if (!d) {
    return (
      <div className="fve-empty" role="status">
        <LuFileSearch className="icon" aria-hidden="true" />
        <p>Selecciona una factura o nota para ver su detalle.</p>
      </div>
    );
  }

  const esFactura = d.tipo === 'factura';
  const notas = notasDe(d, todos);
  const t = calcularTotales(d);
  const cobro = saldoDe(d, todos);
  const remision = remisionUnica(d);
  const tabs = [
    { value: 'items', label: 'Ítems', count: d.items.length },
    ...(esFactura ? [
      { value: 'pagos', label: 'Pagos', count: d.pagos.length },
      { value: 'notas', label: 'Notas', count: notas.length },
    ] : []),
  ];

  return (
    <>
      <div className="fve-detalle-banda">
        <div className="fve-detalle-datos">
          {!conTitulo && <Dato label={TIPO_LABEL[d.tipo]}>{d.numero}</Dato>}
          {!conTitulo && <Dato label="DIAN"><DianEstado documento={d} onCopiar={onCopiar} /></Dato>}
          {!esFactura && <Dato label="Factura que afecta"><EnlaceDocumento numero={d.facturaRef} onAbrir={onAbrir} /></Dato>}
          {!esFactura && <Dato label="Motivo">{d.motivo}</Dato>}
          <Dato label="Cliente" largo title={`${d.razonSocial} · NIT: ${d.idTercero}`}>
            <span className="fve-detalle-corte">{d.razonSocial}</span>
            <span className="fve-detalle-sub fve-detalle-fijo">&nbsp;· NIT: {d.idTercero}</span>
          </Dato>
          <Dato label="Fecha">{formatFecha(d.fecha)}</Dato>
          {esFactura && (
            <Dato label="Radicación">
              {d.radicacion ? formatFecha(d.radicacion) : cobro.saldo > 0 ? (
                <span className="fve-detalle-pendiente" title={`Factura emitida ${haceCuanto(d.fecha, hoy)}`}>
                  Sin radicar · {haceCuanto(d.fecha, hoy)}
                </span>
              ) : 'Sin radicar' /* sin saldo (p. ej. anulada con una nota) no es algo pendiente */}
            </Dato>
          )}
          {remision && <Dato label="Remisión">{remision}</Dato>}
          <Dato label="Dirección">{d.direccion}</Dato>
          <Dato label="Teléfono">{d.telefono}</Dato>
          <Dato label="Vendedor">{d.vendedor}</Dato>
        </div>
      </div>

      <Tabs tabs={tabs} value={tab} onChange={setTab} ariaLabel={`Detalle de ${d.numero}`} />

      <div className="fve-detalle-panel" role="tabpanel">
        {tab === 'items' && <TablaSimple columnas={colsItems(d, remision)} filas={d.items} clave={(_, i) => i} vacio="Sin ítems." />}
        {tab === 'pagos' && <TablaSimple columnas={COLS_PAGOS} filas={d.pagos} clave={(p) => p.comprobante} vacio="Esta factura no tiene pagos registrados." />}
        {tab === 'notas' && <TablaSimple columnas={colsNotas(onAbrir)} filas={notas} clave={(n) => n.numero} vacio="Esta factura no tiene notas crédito ni débito." />}
      </div>

      <dl className={`fve-totales${cobro ? ' con-saldo' : ''}`} aria-label={`Totales de ${d.numero}`}>
        <Celda label="Neto" valor={t.neto} />
        <Celda label="IVA" valor={t.iva} signo="+" />
        <Celda
          label="Retenciones"
          valor={t.retenciones}
          signo="−"
          ayuda={`Retefuente ${formatMoneda(d.retefuente)} · Reteica ${formatMoneda(d.reteica)} · Reteiva ${formatMoneda(d.reteiva)}`}
        />
        <Celda label="Total" valor={t.total} destacado />
        {cobro && (
          <>
            <Celda label="Notas" valor={cobro.notas} signo={cobro.notas < 0 ? '−' : '+'} ayuda="Las notas crédito restan y las notas débito suman" />
            <Celda label="Pagado" valor={cobro.pagado} signo="−" />
            <Celda label="Saldo por cobrar" valor={cobro.saldo} destacado />
          </>
        )}
      </dl>
    </>
  );
}
