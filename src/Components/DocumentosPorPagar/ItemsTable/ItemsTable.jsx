'use client';

import { useState } from 'react';
import {
  LuChevronDown, LuInbox, LuPencil, LuPlus, LuReceiptText, LuTrash2,
} from 'react-icons/lu';
import './ItemsTable.css';
import Button from '@/Components/Button/Button';
import { AREAS_FUNCIONALES_CATALOGO } from '@/hooks/AreaFuncional/areaFuncional';
import { calcularItem, retencionesDe } from '@/hooks/DocumentosPorPagar/calculos';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import {
  SEDE_ITEM_OPTIONS, etiquetaNaturaleza, resumenValores,
} from '@/hooks/DocumentosPorPagar/itemDocumento';

// Sede del ítem (los ítems anteriores a que se guardara usan la de la factura).
const nombreSede = (id) => SEDE_ITEM_OPTIONS.find((o) => o.value === id)?.label ?? id ?? '—';
// Centro de costo como "ID - Descripción" (el mismo texto que muestra el modal de ítem).
const nombreCentroCosto = (id) => {
  const a = AREAS_FUNCIONALES_CATALOGO.find((x) => x.id === id);
  return a ? `${a.id} - ${a.descripcion}` : (id || '—');
};

const siNo = (v) => (v ? 'Sí' : 'No');

// Cifra con su signo (+ suma, − resta) cuando no es cero; el cero va atenuado. Mismo criterio
// que el riel del modal de ítem y la franja de totales.
const conSigno = (n, signo) => (n ? `${signo} ${formatMoneda(n)}` : formatMoneda(0));

function Fila({ label, value, cero = false }) {
  return (
    <div className={`dpp-item-fila${cero ? ' dpp-item-fila-cero' : ''}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function AgregarItem({ onAgregar, className = '' }) {
  return (
    <Button variant="outline" size="sm" icon={LuPlus} className={className} onClick={onAgregar}>
      Agregar ítem
    </Button>
  );
}

// Estado vacío. Editable (`onAgregar`, borrador en el modal): dice qué hacer, nombra al tercero
// del que salen los % y "Agregar ítem" es el botón principal (el de la banda se oculta mientras
// no haya ítems). Solo lectura (modo Dividida): solo describe.
function SinItems({ onAgregar, tercero }) {
  if (!onAgregar) {
    return (
      <div className="dpp-empty" role="status">
        <LuInbox className="icon" aria-hidden="true" />
        <p>Esta factura todavía no tiene ítems.</p>
      </div>
    );
  }
  return (
    <div className="dpp-empty dpp-items-vacio" role="status">
      <LuReceiptText className="icon" aria-hidden="true" />
      <p className="dpp-items-vacio-titulo">Agrega los ítems de la factura</p>
      <p>
        Cada ítem es un gasto o servicio. El IVA y las retenciones se calculan con los porcentajes
        {tercero ? <> de <strong>{tercero}</strong></> : ' del tercero'}
        {/* Sin doble punto si la razón social ya termina en uno ("S.A.S."). */}
        {tercero?.endsWith('.') ? '' : '.'}
      </p>
      <Button icon={LuPlus} onClick={onAgregar}>Agregar ítem</Button>
    </div>
  );
}

// Ítems del documento seleccionado (solo lectura), en dos presentaciones:
// - sin `conPanel` (modo Dividida, donde hay poco alto): una sola tabla con los montos
//   de cada ítem en una fila (retenciones sumadas en una columna).
// - con `conPanel` (modal de detalle): tabla compacta + panel "Ítem seleccionado".
// `onEditar(item)` / `onEliminar(item)` (solo borradores, solo con panel): agregan la
// columna "Acciones" con un botón de cada uno por fila. `onAgregar` (solo borradores):
// "Agregar ítem" debajo de la última fila y en el estado vacío.
export default function ItemsTable({
  items, conPanel = false, sedeDocumento, tercero, onEditar, onEliminar, onAgregar,
}) {
  if (items.length === 0) return <SinItems onAgregar={onAgregar} tercero={tercero} />;
  return conPanel
    ? <ItemsConPanel items={items} sedeDocumento={sedeDocumento} onEditar={onEditar} onEliminar={onEliminar} onAgregar={onAgregar} />
    : <ItemsTablaAncha items={items} />;
}

// Retenciones del ítem en una sola columna (la sobretasa resta igual que ellas); el desglose
// va en el title de la celda. Los datos contables (compañía, centro de costo, egreso contable,
// naturaleza, diferido, autorretenedor) quedan en el modal de detalle, panel "Ítem seleccionado".
const desgloseRetenciones = (c) => [
  `Retefuente ${formatMoneda(c.retefuente)}`, `Reteica ${formatMoneda(c.reteica)}`,
  `Reteiva ${formatMoneda(c.reteiva)}`, `Sobretasa ${formatMoneda(c.sobretasa)}`,
  c.retecree > 0 && `Retecree ${formatMoneda(c.retecree)}`,
].filter(Boolean).join(' · ');

function ItemsTablaAncha({ items }) {
  return (
    <div className="dpp-table-wrap">
      <table className="dpp-table">
        <thead>
          <tr>
            <th>Ítem</th>
            <th>Gasto o servicio</th>
            <th>Detalle</th>
            <th className="dpp-num">Valor neto</th>
            <th className="dpp-num">IVA</th>
            <th className="dpp-num">Descuento</th>
            <th className="dpp-num">Retenciones</th>
            <th className="dpp-num">Total a pagar</th>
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
                    <span className="dpp-sub">Código: {it.codGasto}</span>
                  </div>
                </td>
                <td><span className="dpp-ellipsis" title={it.detalle}>{it.detalle}</span></td>
                <td className="dpp-num">{formatMoneda(c.neto)}</td>
                <td className="dpp-num">{formatMoneda(c.iva)}</td>
                <td className="dpp-num">{formatMoneda(c.descuento)}</td>
                <td className="dpp-num" title={desgloseRetenciones(c)}>{formatMoneda(retencionesDe(c))}</td>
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
// a la derecha el panel "Ítem seleccionado" con el desglose de valores y los datos
// contables. Clic o Enter/Espacio en una fila la elige; por defecto, el primer ítem.
// Misma idea que el detalle de Facturas. "Datos contables" es colapsable y arranca contraído.
// Columnas: el gasto (con su detalle solo si dice algo distinto), el centro de costo y la
// columna "Impuestos y deducciones" (+ IVA / − descuento y retenciones), para ver por qué el
// total difiere del neto sin tener que seleccionar la fila.
function ItemsConPanel({
  items, sedeDocumento, onEditar, onEliminar, onAgregar,
}) {
  const conAcciones = Boolean(onEditar || onEliminar);
  const [seleccionadoId, setSeleccionadoId] = useState(null);
  // "Datos contables" arranca contraído: lo habitual es revisar los valores.
  const [contablesAbierto, setContablesAbierto] = useState(false);

  const seleccionado = items.find((it) => it.item === seleccionadoId) ?? items[0];
  const c = calcularItem(seleccionado);
  const resumen = resumenValores(c);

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
              <th>Gasto o servicio</th>
              <th>Centro de costo</th>
              <th className="dpp-num">Valor neto</th>
              <th className="dpp-num">Impuestos y deducciones</th>
              <th className="dpp-num">Total a pagar</th>
              {conAcciones && <th className="dpp-acciones-th">Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {items.map((it) => {
              const activo = it.item === seleccionado.item;
              const calc = calcularItem(it);
              const { deducciones } = resumenValores(calc);
              return (
                <tr
                  key={it.item}
                  className={activo ? 'selected' : undefined}
                  aria-selected={activo}
                  tabIndex={0}
                  onClick={() => setSeleccionadoId(it.item)}
                  onKeyDown={(e) => onKeyDown(e, it.item)}
                >
                  <td className="dpp-items-wrap">
                    <div className="dpp-cell-2">
                      <span className="dpp-main">{it.gasto}</span>
                      {it.detalle && it.detalle !== it.gasto && <span className="dpp-items-detalle">{it.detalle}</span>}
                      <span className="dpp-sub">Código: {it.codGasto}</span>
                    </div>
                  </td>
                  <td className="dpp-items-wrap">{nombreCentroCosto(it.cCosto)}</td>
                  <td className="dpp-num">{formatMoneda(calc.neto)}</td>
                  <td className="dpp-num">
                    {calc.iva || deducciones ? (
                      <div className="dpp-cell-2 dpp-items-ajustes">
                        {calc.iva > 0 && <span>{conSigno(calc.iva, '+')}</span>}
                        {deducciones > 0 && <span>{conSigno(deducciones, '−')}</span>}
                      </div>
                    ) : (
                      // Texto y no "—": un guion parece un dato faltante; esto es un cero real.
                      <span className="dpp-muted dpp-items-sin-impuestos">Sin impuestos</span>
                    )}
                  </td>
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
        {/* La siguiente acción natural en un borrador, justo donde termina la lista. */}
        {onAgregar && (
          <div className="dpp-items-agregar">
            <AgregarItem onAgregar={onAgregar} />
          </div>
        )}
      </div>

      {/* Mismo orden, signos y desglose que el riel del modal "Agregar ítem". */}
      <aside className="dpp-item-panel" aria-label="Ítem seleccionado">
        <div className="dpp-item-panel-eyebrow">Ítem seleccionado</div>
        {/* Como en la fila: nombre en el título y "Código" rotulado debajo (antes "Ítem 1 1053502",
            dos números juntos sin etiqueta). */}
        <div className="dpp-item-panel-title">Ítem {seleccionado.item} · {seleccionado.gasto}</div>
        <div className="dpp-item-panel-sub">Código: {seleccionado.codGasto}</div>

        <dl className="dpp-item-lista">
          <Fila label="Valor neto" value={formatMoneda(c.neto)} />
          <Fila label="IVA" value={conSigno(c.iva, '+')} cero={!c.iva} />
          <Fila label="Retefuente" value={conSigno(c.retefuente, '−')} cero={!c.retefuente} />
          <Fila label="Reteica" value={conSigno(c.reteica, '−')} cero={!c.reteica} />
          <Fila label="Reteiva" value={conSigno(c.reteiva, '−')} cero={!c.reteiva} />
          <Fila label="Sobretasa" value={conSigno(c.sobretasa, '−')} cero={!c.sobretasa} />
          <Fila label="Descuento" value={conSigno(c.descuento, '−')} cero={!c.descuento} />
        </dl>

        <dl className="dpp-item-lista dpp-item-desglose">
          <Fila label="Subtotal (neto + IVA)" value={formatMoneda(resumen.subtotal)} />
          <Fila label="Deducciones" value={conSigno(resumen.deducciones, '−')} />
        </dl>

        <div className="dpp-item-total">
          <span>Total a pagar</span>
          <strong>{formatMoneda(c.total)}</strong>
        </div>

        <button
          type="button"
          className="dpp-item-panel-section dpp-item-panel-toggle"
          aria-expanded={contablesAbierto}
          aria-controls="dpp-item-contables"
          onClick={() => setContablesAbierto((v) => !v)}
        >
          Datos contables
          <LuChevronDown className="icon" aria-hidden="true" />
        </button>
        {contablesAbierto && (
          <dl id="dpp-item-contables" className="dpp-item-lista dpp-item-lista-2col">
            <Fila label="Compañía" value={seleccionado.cia} />
            <Fila label="Sede" value={nombreSede(seleccionado.idSede ?? sedeDocumento)} />
            <Fila label="Centro de costo" value={seleccionado.cCosto} />
            <Fila label="Egreso contable" value={seleccionado.egrCont} />
            <Fila label="Diferido" value={siNo(seleccionado.diferido)} />
            <Fila label="Naturaleza" value={etiquetaNaturaleza(seleccionado.naturaleza)} />
            <Fila label="Autorretenedor" value={siNo(seleccionado.autRet)} />
          </dl>
        )}
      </aside>
    </div>
  );
}
