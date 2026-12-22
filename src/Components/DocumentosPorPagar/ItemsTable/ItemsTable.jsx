'use client';

import { Fragment, useState } from 'react';
import {
  LuChevronRight, LuInbox, LuPencil, LuPlus, LuReceiptText, LuTrash2,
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
// - sin `conDesglose` (modo Dividida, donde hay poco alto): una sola tabla con los montos
//   de cada ítem en una fila (retenciones sumadas en una columna).
// - con `conDesglose` (modal de detalle): tabla compacta con filas desplegables (desglose y datos contables).
// `onEditar(item)` / `onEliminar(item)` (solo borradores, solo con desglose): agregan la
// columna "Acciones" con un botón de cada uno por fila. `onAgregar` (solo borradores):
// "Agregar ítem" debajo de la última fila y en el estado vacío.
export default function ItemsTable({
  items, conDesglose = false, vista, sedeDocumento, tercero, onEditar, onEliminar, onAgregar,
}) {
  if (items.length === 0) return <SinItems onAgregar={onAgregar} tercero={tercero} />;
  return conDesglose
    ? <ItemsDesplegables items={items} vista={vista} sedeDocumento={sedeDocumento} onEditar={onEditar} onEliminar={onEliminar} onAgregar={onAgregar} />
    : <ItemsTablaAncha items={items} />;
}

// Retenciones del ítem en una sola columna (la sobretasa resta igual que ellas); el desglose
// va en el title de la celda. Los datos contables (compañía, centro de costo, egreso contable,
// naturaleza, diferido, autorretenedor) quedan en el modal de detalle (fila desplegable).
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

// Tabla del modal de detalle: cada fila resume el ítem (gasto, centro de costo, neto,
// + IVA / − deducciones, total). Lo que la fila no muestra (impuestos y deducciones que no son
// cero, y datos contables: `DesgloseItem`) se ve según `vista` (preferencia del usuario,
// menú de configuración de vista en la fila de pestañas):
// - 'filas' (default): la fila se despliega debajo. Clic en la fila, en el chevron o
//   Enter/Espacio la abre o la cierra; varias a la vez. Arrancan cerradas, salvo con un solo ítem.
// - 'riel': panel a la derecha con el ítem seleccionado (clic o Enter/Espacio elige la fila;
//   por defecto, el primero). Solo el desglose: neto, impuestos y total ya están en la fila.
function ItemsDesplegables({
  items, sedeDocumento, vista = 'filas', onEditar, onEliminar, onAgregar,
}) {
  const conRiel = vista === 'riel';
  const conAcciones = Boolean(onEditar || onEliminar);
  const columnas = (conRiel ? 5 : 6) + (conAcciones ? 1 : 0);
  const [seleccionadoId, setSeleccionadoId] = useState(null);
  const seleccionado = items.find((it) => it.item === seleccionadoId) ?? items[0];
  // Con un solo ítem arranca abierto: el desglose es lo único que falta ver.
  const [abiertos, setAbiertos] = useState(() => new Set(items.length === 1 ? [items[0].item] : []));

  function alternar(id) {
    setAbiertos((prev) => {
      const sig = new Set(prev);
      if (sig.has(id)) sig.delete(id); else sig.add(id);
      return sig;
    });
  }

  // Clic / Enter / Espacio sobre la fila: la despliega (filas) o la elige (riel).
  const activar = (id) => (conRiel ? setSeleccionadoId(id) : alternar(id));

  function onKeyDown(e, id) {
    // Enter/Espacio sobre un botón de la fila lo activa a él, no la fila.
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      activar(id);
    }
  }

  return (
    <div className="dpp-items-layout">
      <div className="dpp-table-wrap">
        <table className="dpp-table dpp-items-table">
          <thead>
            <tr>
              {!conRiel && <th className="dpp-items-toggle-th"><span className="sr-only">Desplegar</span></th>}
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
              const abierto = !conRiel && abiertos.has(it.item);
              const elegido = conRiel && it.item === seleccionado.item;
              const calc = calcularItem(it);
              const { deducciones } = resumenValores(calc);
              const idDesglose = `dpp-item-desglose-${it.item}`;
              return (
                <Fragment key={it.item}>
                  <tr
                    className={abierto || elegido ? 'dpp-item-abierto' : undefined}
                    tabIndex={0}
                    aria-expanded={conRiel ? undefined : abierto}
                    aria-selected={conRiel ? elegido : undefined}
                    onClick={() => activar(it.item)}
                    onKeyDown={(e) => onKeyDown(e, it.item)}
                  >
                    {!conRiel && (
                      <td className="dpp-items-toggle-td">
                        <button
                          type="button"
                          className="dpp-acc-btn dpp-items-toggle"
                          aria-expanded={abierto}
                          aria-controls={idDesglose}
                          aria-label={`${abierto ? 'Ocultar' : 'Ver'} desglose del ítem ${it.item}`}
                          onClick={(e) => { e.stopPropagation(); alternar(it.item); }}
                        >
                          <LuChevronRight className="icon" aria-hidden="true" />
                        </button>
                      </td>
                    )}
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
                  {abierto && (
                    <tr className="dpp-item-desplegado" id={idDesglose}>
                      <td colSpan={columnas}>
                        <DesgloseItem item={it} calc={calc} sedeDocumento={sedeDocumento} />
                      </td>
                    </tr>
                  )}
                </Fragment>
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

      {conRiel && (
        <aside className="dpp-item-panel" aria-label={`Detalle del ítem ${seleccionado.item}`}>
          <div className="dpp-item-panel-eyebrow">Ítem seleccionado</div>
          <div className="dpp-item-panel-title">Ítem {seleccionado.item} · {seleccionado.gasto}</div>
          <div className="dpp-item-panel-sub">Código: {seleccionado.codGasto}</div>
          <DesgloseItem item={seleccionado} calc={calcularItem(seleccionado)} sedeDocumento={sedeDocumento} enRiel />
        </aside>
      )}
    </div>
  );
}

// Contenido de la fila desplegada: solo lo que la fila no muestra. Neto, total y centro de
// costo ya están en la fila, así que no se repiten.
// `enRiel`: las dos secciones una debajo de la otra (columna angosta) en vez de lado a lado.
function DesgloseItem({ item, calc, sedeDocumento, enRiel = false }) {
  const conceptos = [
    ['IVA', calc.iva, '+'],
    ['Retefuente', calc.retefuente, '−'],
    ['Retecree', calc.retecree ?? 0, '−'],
    ['Reteica', calc.reteica, '−'],
    ['Reteiva', calc.reteiva, '−'],
    ['Sobretasa', calc.sobretasa, '−'],
    ['Descuento', calc.descuento, '−'],
  ].filter(([, valor]) => valor > 0);

  return (
    <div className={`dpp-item-desglose-grid${enRiel ? ' dpp-item-desglose-riel' : ''}`}>
      <section aria-label="Impuestos y deducciones">
        <h4 className="dpp-item-desglose-titulo">Impuestos y deducciones</h4>
        {conceptos.length ? (
          <dl className="dpp-item-lista">
            {conceptos.map(([label, valor, signo]) => (
              <Fila key={label} label={label} value={conSigno(valor, signo)} />
            ))}
          </dl>
        ) : (
          <p className="dpp-item-sin">Sin impuestos ni deducciones.</p>
        )}
      </section>
      <section aria-label="Datos contables">
        <h4 className="dpp-item-desglose-titulo">Datos contables</h4>
        <dl className="dpp-item-lista dpp-item-lista-contable">
          <Fila label="Compañía" value={item.cia} />
          <Fila label="Sede" value={nombreSede(item.idSede ?? sedeDocumento)} />
          <Fila label="Egreso contable" value={item.egrCont} />
          <Fila label="Naturaleza" value={etiquetaNaturaleza(item.naturaleza)} />
          <Fila label="Diferido" value={siNo(item.diferido)} />
          <Fila label="Autorretenedor" value={siNo(item.autRet)} />
        </dl>
      </section>
    </div>
  );
}
