'use client';

import { createPortal } from 'react-dom';
import './HojaComprobantes.css';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import { ESTADO_LABEL } from '@/hooks/ComprobantesEgreso/mockComprobantes';
import { calcularTotales } from '@/hooks/ComprobantesEgreso/totales';

const money = (key) => ({ key, money: true });

// Secciones de la hoja: las vacías se omiten. `columnas`: { key, label, money? }.
const SECCIONES = [
  {
    lista: 'liquidaciones',
    titulo: 'Liquidaciones',
    columnas: [
      { key: 'item', label: 'Ítem' }, { key: 'liquidacion', label: 'Liquidación' }, { key: 'referencia', label: 'Referencia' },
      { ...money('saldo'), label: 'Saldo' }, { ...money('valorPago'), label: 'Valor pago' }, { ...money('valorAjuste'), label: 'Ajuste' },
    ],
  },
  {
    lista: 'docsPorPagar',
    titulo: 'Documentos por pagar',
    columnas: [
      { key: 'item', label: 'Ítem' }, { key: 'doc', label: 'Número' }, { key: 'referencia', label: 'Referencia' },
      { ...money('saldo'), label: 'Saldo' }, { ...money('pago'), label: 'Valor pago' }, { ...money('ajuste'), label: 'Ajuste' },
    ],
  },
  {
    lista: 'facturas',
    titulo: 'Facturas',
    columnas: [
      { key: 'item', label: 'Ítem' }, { key: 'doc', label: 'Factura' }, { key: 'referencia', label: 'Referencia' },
      { ...money('saldo'), label: 'Saldo' }, { ...money('pago'), label: 'Pago' }, { ...money('ajuste'), label: 'Ajuste' },
    ],
  },
  {
    lista: 'detalleDocs',
    titulo: 'Detalle documentos por pagar',
    columnas: [
      { key: 'item', label: 'Ítem' }, { key: 'doc', label: 'Doc. por pagar' }, { key: 'gasto', label: 'Gasto' },
      { key: 'detalle', label: 'Detalle' }, { ...money('valor'), label: 'Valor' },
    ],
  },
  {
    lista: 'pagosTerceros',
    titulo: 'Pagos a terceros',
    columnas: [
      { key: 'item', label: 'Ítem' }, { key: 'idTercero', label: 'Id. tercero' }, { key: 'tercero', label: 'Tercero' },
      { key: 'concepto', label: 'Concepto' }, { ...money('valor'), label: 'Valor' },
    ],
  },
];

function Hoja({ comprobante: c }) {
  const t = calcularTotales(c);
  return (
    <section className="ce-hoja">
      <header className="ce-hoja-head">
        <h1>Comprobante de egreso {c.numero}</h1>
        <span className="ce-hoja-estado">{ESTADO_LABEL[c.estado]}</span>
      </header>

      <dl className="ce-hoja-datos">
        <div><dt>Razón social</dt><dd>{c.razonSocial}</dd></div>
        <div><dt>Id. tercero</dt><dd>{c.idTercero}</dd></div>
        <div><dt>Fecha</dt><dd>{formatFecha(c.fecha)}</dd></div>
        <div><dt>N° cheque</dt><dd>{c.noCheque}</dd></div>
        <div><dt>Cta. desembolso</dt><dd>{c.ctaDesembolso}</dd></div>
        <div className="ce-hoja-ancho"><dt>Concepto</dt><dd>{c.concepto}</dd></div>
      </dl>

      {SECCIONES.filter((s) => c[s.lista].length > 0).map((s) => (
        <div key={s.lista} className="ce-hoja-seccion">
          <h2>{s.titulo}</h2>
          <table>
            <thead>
              <tr>{s.columnas.map((col) => <th key={col.key} className={col.money ? 'ce-hoja-num' : undefined}>{col.label}</th>)}</tr>
            </thead>
            <tbody>
              {c[s.lista].map((f) => (
                <tr key={f.item}>
                  {s.columnas.map((col) => (
                    <td key={col.key} className={col.money ? 'ce-hoja-num' : undefined}>
                      {col.money ? formatMoneda(f[col.key]) : (f[col.key] === '' ? '—' : f[col.key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      <dl className="ce-hoja-totales">
        <div><dt>Total cancelado facturas</dt><dd>{formatMoneda(t.cancelado)}</dd></div>
        <div><dt>Total ajustes facturas</dt><dd>{formatMoneda(t.ajustes)}</dd></div>
        <div><dt>Total ingreso facturas</dt><dd>{formatMoneda(t.ingreso)}</dd></div>
        <div className="ce-hoja-total"><dt>Total egreso</dt><dd>{formatMoneda(t.egreso)}</dd></div>
      </dl>
    </section>
  );
}

// Hoja imprimible de uno o varios comprobantes (uno por página). Se porta a
// document.body, oculta en pantalla; con @media print es lo único que se ve. El que la
// monta solo la renderiza mientras imprime, justo antes de llamar a window.print().
export default function HojaComprobantes({ comprobantes }) {
  return createPortal(
    <div className="ce-print-root" aria-hidden="true">
      {comprobantes.map((c) => <Hoja key={c.numero} comprobante={c} />)}
    </div>,
    document.body,
  );
}
