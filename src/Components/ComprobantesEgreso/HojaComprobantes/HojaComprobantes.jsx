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
        <div><dt>Pagado a documentos por pagar</dt><dd>{formatMoneda(t.cancelado)}</dd></div>
        <div><dt>Ajustes a documentos por pagar</dt><dd>{formatMoneda(t.ajustes)}</dd></div>
        <div><dt>Pagado a liquidaciones</dt><dd>{formatMoneda(t.ingreso)}</dd></div>
        <div className="ce-hoja-total"><dt>Total egreso</dt><dd>{formatMoneda(t.egreso)}</dd></div>
      </dl>
    </section>
  );
}

// Portada de la exportación de una selección: la relación de los comprobantes marcados
// (uno por fila) y el valor total, igual que la fila de totales de la tabla.
function Relacion({ comprobantes }) {
  const filas = comprobantes.map((c) => ({ c, total: calcularTotales(c).egreso }));
  const total = Math.round(filas.reduce((acc, f) => acc + f.total, 0) * 100) / 100;
  return (
    <section className="ce-hoja">
      <header className="ce-hoja-head">
        <h1>Relación de comprobantes de egreso</h1>
        <span className="ce-hoja-estado">{comprobantes.length} {comprobantes.length === 1 ? 'comprobante' : 'comprobantes'}</span>
      </header>
      <table>
        <thead>
          <tr>
            <th>Número</th><th>Fecha</th><th>Tercero</th><th>Id. tercero</th><th>Concepto</th><th>Estado</th>
            <th className="ce-hoja-num">Total</th>
          </tr>
        </thead>
        <tbody>
          {filas.map(({ c, total: t }) => (
            <tr key={c.numero}>
              <td>{c.numero}</td><td>{formatFecha(c.fecha)}</td><td>{c.razonSocial}</td><td>{c.idTercero}</td>
              <td>{c.concepto}</td><td>{ESTADO_LABEL[c.estado]}</td><td className="ce-hoja-num">{formatMoneda(t)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={6}>Total seleccionado — Ítems: {comprobantes.length}</td>
            <td className="ce-hoja-num">{formatMoneda(total)}</td>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}

// Hoja imprimible de uno o varios comprobantes (uno por página). Se porta a
// document.body, oculta en pantalla; con @media print es lo único que se ve. El que la
// monta solo la renderiza mientras imprime, justo antes de llamar a window.print().
// `relacion`: antepone la portada con la relación y el total (exportar una selección).
export default function HojaComprobantes({ comprobantes, relacion = false }) {
  return createPortal(
    <div className="ce-print-root" aria-hidden="true">
      {relacion && <Relacion comprobantes={comprobantes} />}
      {comprobantes.map((c) => <Hoja key={c.numero} comprobante={c} />)}
    </div>,
    document.body,
  );
}
