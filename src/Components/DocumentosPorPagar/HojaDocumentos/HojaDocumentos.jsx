'use client';

import { createPortal } from 'react-dom';
import './HojaDocumentos.css';
import { calcularItem, calcularTotales } from '@/hooks/DocumentosPorPagar/calculos';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import { ESTADO_LABEL } from '@/hooks/DocumentosPorPagar/mockCatalogo';

function Hoja({ documento: d }) {
  const t = calcularTotales(d.items);
  return (
    <section className="dpp-hoja">
      <header className="dpp-hoja-head">
        <h1>Factura por pagar {d.numero}</h1>
        <span className="dpp-hoja-estado">{ESTADO_LABEL[d.estado]}</span>
      </header>

      <dl className="dpp-hoja-datos">
        <div><dt>Razón social</dt><dd>{d.razonSocial}</dd></div>
        <div><dt>Documento</dt><dd>{`${d.tipoDoc} N° ${d.noDocumento}`}</dd></div>
        <div><dt>Fecha</dt><dd>{formatFecha(d.fecha)}</dd></div>
        <div><dt>Vence</dt><dd>{formatFecha(d.vence)}</dd></div>
        <div className="dpp-hoja-ancho"><dt>Concepto</dt><dd>{d.concepto}</dd></div>
      </dl>

      <table>
        <thead>
          <tr>
            <th>Ítem</th>
            <th>Gasto o servicio</th>
            <th>Detalle</th>
            <th className="dpp-hoja-num">Valor neto</th>
            <th className="dpp-hoja-num">Total a pagar</th>
          </tr>
        </thead>
        <tbody>
          {d.items.map((it) => (
            <tr key={it.item}>
              <td>{it.item}</td>
              <td>{`${it.gasto ?? ''} (${it.codGasto ?? '—'})`}</td>
              <td>{it.detalle || '—'}</td>
              <td className="dpp-hoja-num">{formatMoneda(it.valorNeto)}</td>
              <td className="dpp-hoja-num">{formatMoneda(calcularItem(it).total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="dpp-hoja-totales">
        <div><dt>Neto</dt><dd>{formatMoneda(t.neto)}</dd></div>
        <div><dt>IVA</dt><dd>{formatMoneda(t.iva)}</dd></div>
        <div><dt>Retefuente</dt><dd>{formatMoneda(t.retefuente)}</dd></div>
        <div><dt>Reteica</dt><dd>{formatMoneda(t.reteica)}</dd></div>
        <div><dt>Reteiva</dt><dd>{formatMoneda(t.reteiva)}</dd></div>
        <div><dt>Sobretasas</dt><dd>{formatMoneda(t.sobretasa)}</dd></div>
        <div><dt>Descuento</dt><dd>{formatMoneda(t.descuento)}</dd></div>
        <div className="dpp-hoja-total"><dt>Total</dt><dd>{formatMoneda(t.total)}</dd></div>
      </dl>
    </section>
  );
}

// Hoja imprimible de uno o varios documentos (uno por página). Se porta a document.body,
// oculta en pantalla; con @media print es lo único que se ve. Solo se renderiza mientras
// imprime, justo antes de window.print().
export default function HojaDocumentos({ documentos }) {
  return createPortal(
    <div className="dpp-print-root" aria-hidden="true">
      {documentos.map((d) => <Hoja key={d.numero} documento={d} />)}
    </div>,
    document.body,
  );
}
