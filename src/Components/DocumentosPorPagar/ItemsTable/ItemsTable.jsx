'use client';

import { useState } from 'react';
import { LuInbox } from 'react-icons/lu';
import './ItemsTable.css';
import { calcularItem } from '@/hooks/DocumentosPorPagar/calculos';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

const siNo = (v) => (v ? 'Sí' : 'No');

function Fila({ label, value }) {
  return (
    <div className="dpp-item-fila">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

// Ítems del documento seleccionado (solo lectura): a la izquierda la tabla con lo
// que identifica a cada ítem (sin scroll lateral) y a la derecha el panel "Ítem
// seleccionado" con el desglose de valores (IVA, descuento, retenciones,
// sobretasa) y los datos contables. Clic o Enter/Espacio en una fila la elige;
// por defecto, el primer ítem. Misma idea que el detalle de Facturas.
export default function ItemsTable({ items }) {
  const [seleccionadoId, setSeleccionadoId] = useState(null);

  if (items.length === 0) {
    return (
      <div className="dpp-empty" role="status">
        <LuInbox className="icon" aria-hidden="true" />
        <p>Este documento no tiene ítems.</p>
      </div>
    );
  }

  const seleccionado = items.find((it) => it.item === seleccionadoId) ?? items[0];
  const c = calcularItem(seleccionado);

  function onKeyDown(e, id) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSeleccionadoId(id);
    }
  }

  return (
    <div className="dpp-items-layout">
      <div className="dpp-table-wrap">
        <table className="dpp-table dpp-items-table">
          <thead>
            <tr>
              <th>Ítem</th>
              <th>Gasto o servicio</th>
              <th>Detalle</th>
              <th className="dpp-num">Valor neto</th>
              <th className="dpp-num">Total neto</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => {
              const activo = it.item === seleccionado.item;
              const calc = calcularItem(it);
              return (
                <tr
                  key={it.item}
                  className={activo ? 'selected' : undefined}
                  aria-selected={activo}
                  tabIndex={0}
                  onClick={() => setSeleccionadoId(it.item)}
                  onKeyDown={(e) => onKeyDown(e, it.item)}
                >
                  <td>{it.item}</td>
                  <td>
                    <div className="dpp-cell-2">
                      <span className="dpp-main">{it.gasto}</span>
                      <span className="dpp-sub">Cód: {it.codGasto}</span>
                    </div>
                  </td>
                  <td><span className="dpp-ellipsis" title={it.detalle}>{it.detalle}</span></td>
                  <td className="dpp-num">{formatMoneda(calc.neto)}</td>
                  <td className="dpp-num dpp-strong">{formatMoneda(calc.total)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <aside className="dpp-item-panel" aria-label="Ítem seleccionado">
        <div className="dpp-item-panel-eyebrow">Ítem seleccionado</div>
        <div className="dpp-item-panel-title">
          Ítem {seleccionado.item} <span className="dpp-sub">{seleccionado.codGasto}</span>
        </div>
        <div className="dpp-item-panel-sub">{seleccionado.gasto}</div>

        <dl className="dpp-item-lista">
          <Fila label="Valor neto" value={formatMoneda(c.neto)} />
          <Fila label="IVA" value={formatMoneda(c.iva)} />
          <Fila label="Descuento" value={formatMoneda(c.descuento)} />
          <Fila label="Retefuente" value={formatMoneda(c.retefuente)} />
          <Fila label="Reteica" value={formatMoneda(c.reteica)} />
          <Fila label="Reteiva" value={formatMoneda(c.reteiva)} />
          <Fila label="Sobretasa" value={formatMoneda(c.sobretasa)} />
        </dl>

        <div className="dpp-item-total">
          <span>Total neto del ítem</span>
          <strong>{formatMoneda(c.total)}</strong>
        </div>

        <div className="dpp-item-panel-section">Datos contables</div>
        <dl className="dpp-item-lista dpp-item-lista-2col">
          <Fila label="Cia" value={seleccionado.cia} />
          <Fila label="C.Costo" value={seleccionado.cCosto} />
          <Fila label="Egr. cont." value={seleccionado.egrCont} />
          <Fila label="Diferido" value={siNo(seleccionado.diferido)} />
          <Fila label="Naturaleza" value={seleccionado.naturaleza} />
          <Fila label="Aut. ret." value={siNo(seleccionado.autRet)} />
        </dl>
      </aside>
    </div>
  );
}
