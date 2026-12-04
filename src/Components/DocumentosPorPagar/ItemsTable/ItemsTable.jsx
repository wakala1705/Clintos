'use client';

import { useState } from 'react';
import { LuInbox, LuPencil, LuTrash2 } from 'react-icons/lu';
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

function SinItems() {
  return (
    <div className="dpp-empty" role="status">
      <LuInbox className="icon" aria-hidden="true" />
      <p>Este documento no tiene detalles asociados</p>
    </div>
  );
}

// Ítems del documento seleccionado (solo lectura), en dos presentaciones:
// - sin `conPanel` (modo Dividida, donde hay poco alto): una sola tabla ancha con
//   todos los valores de cada ítem en una fila (scroll lateral si hace falta).
// - con `conPanel` (modal de detalle): tabla compacta + panel "Ítem seleccionado".
// `onEditar(item)` / `onEliminar(item)` (solo borradores, solo con panel): agregan la
// columna "Acciones" con un botón de cada uno por fila.
export default function ItemsTable({ items, conPanel = false, onEditar, onEliminar }) {
  if (items.length === 0) return <SinItems />;
  return conPanel
    ? <ItemsConPanel items={items} onEditar={onEditar} onEliminar={onEliminar} />
    : <ItemsTablaAncha items={items} />;
}

function ItemsTablaAncha({ items }) {
  return (
    <div className="dpp-table-wrap">
      <table className="dpp-table">
        <thead>
          <tr>
            <th>Ítem</th>
            <th>Gasto o servicio</th>
            <th>Cia</th>
            <th>Diferido</th>
            <th>C.Costo</th>
            <th>Egr. cont.</th>
            <th>Detalle</th>
            <th className="dpp-num">Naturaleza</th>
            <th className="dpp-num">Valor neto</th>
            <th className="dpp-num">Valor IVA</th>
            <th className="dpp-num">Descuento</th>
            <th className="dpp-num">Retefuente</th>
            <th className="dpp-num">Reteica</th>
            <th className="dpp-num">Reteiva</th>
            <th className="dpp-num">Sobretasa</th>
            <th>Aut. ret.</th>
            <th className="dpp-num">Total neto</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it) => {
            const c = calcularItem(it);
            return (
              <tr key={it.item}>
                <td>{it.item}</td>
                <td>
                  <div className="dpp-cell-2">
                    <span className="dpp-main">{it.gasto}</span>
                    <span className="dpp-sub">Cód: {it.codGasto}</span>
                  </div>
                </td>
                <td>{it.cia}</td>
                <td>{siNo(it.diferido)}</td>
                <td>{it.cCosto}</td>
                <td>{it.egrCont}</td>
                <td><span className="dpp-ellipsis" title={it.detalle}>{it.detalle}</span></td>
                <td className="dpp-num">{it.naturaleza}</td>
                <td className="dpp-num">{formatMoneda(c.neto)}</td>
                <td className="dpp-num">{formatMoneda(c.iva)}</td>
                <td className="dpp-num">{formatMoneda(c.descuento)}</td>
                <td className="dpp-num">{formatMoneda(c.retefuente)}</td>
                <td className="dpp-num">{formatMoneda(c.reteica)}</td>
                <td className="dpp-num">{formatMoneda(c.reteiva)}</td>
                <td className="dpp-num">{formatMoneda(c.sobretasa)}</td>
                <td>{siNo(it.autRet)}</td>
                <td className="dpp-num dpp-strong">{formatMoneda(c.total)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// A la izquierda la tabla con lo que identifica a cada ítem (sin scroll lateral) y
// a la derecha el panel "Ítem seleccionado" con el desglose de valores (IVA,
// descuento, retenciones, sobretasa) y los datos contables. Clic o Enter/Espacio
// en una fila la elige; por defecto, el primer ítem. Misma idea que el detalle de
// Facturas.
function ItemsConPanel({ items, onEditar, onEliminar }) {
  const conAcciones = Boolean(onEditar || onEliminar);
  const [seleccionadoId, setSeleccionadoId] = useState(null);

  const seleccionado = items.find((it) => it.item === seleccionadoId) ?? items[0];
  const c = calcularItem(seleccionado);

  function onKeyDown(e, id) {
    // Enter/Espacio sobre un botón de la fila lo activa a él, no selecciona la fila.
    if (e.target !== e.currentTarget) return;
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
              {conAcciones && <th className="dpp-acciones-th">Acciones</th>}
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
                  {conAcciones && (
                    <td className="dpp-acciones-td">
                      <div className="dpp-acciones">
                        {onEditar && (
                          <button type="button" className="dpp-acc-btn" aria-label={`Editar ítem ${it.item}`} title="Editar" onClick={(e) => { e.stopPropagation(); onEditar(it); }}>
                            <LuPencil className="icon" aria-hidden="true" />
                          </button>
                        )}
                        {onEliminar && (
                          <button type="button" className="dpp-acc-btn dpp-acc-btn-danger" aria-label={`Eliminar ítem ${it.item}`} title="Eliminar" onClick={(e) => { e.stopPropagation(); onEliminar(it); }}>
                            <LuTrash2 className="icon" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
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
