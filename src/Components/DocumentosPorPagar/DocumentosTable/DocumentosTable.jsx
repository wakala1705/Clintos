import './DocumentosTable.css';
import { useEffect, useRef } from 'react';
import {
  LuArrowDown, LuArrowUp, LuArrowUpDown, LuBan, LuBookCheck, LuEye, LuMail, LuPencil, LuPlus, LuPrinter, LuSearchX, LuTrash2, LuTriangleAlert,
} from 'react-icons/lu';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import Tooltip from '@/Components/Tooltip/Tooltip';
import DropdownMenu from '@/Components/DropdownMenu/DropdownMenu';
import { calcularTotales } from '@/hooks/DocumentosPorPagar/calculos';
import { estaVencido } from '@/hooks/DocumentosPorPagar/filtros';
import { puedeAnular, puedeEliminar, tienePagos } from '@/hooks/DocumentosPorPagar/estados';
import { formatFecha, formatMoneda, venceRelativo } from '@/hooks/DocumentosPorPagar/formato';
import { COLUMNAS_DEFAULT } from '@/hooks/DocumentosPorPagar/columnas';
import { PAGO_LABEL, PAGO_TONE, estadoPago } from '@/hooks/DocumentosPorPagar/estadoPago';
import { estadoTodos } from '@/hooks/DocumentosPorPagar/seleccion';
import {
  ESTADO_LABEL, ESTADO_TONE, ESTADOS_EDITABLES,
} from '@/hooks/DocumentosPorPagar/mockCatalogo';

// Casilla del encabezado: el estado "algunos" solo se puede poner desde JS (indeterminate).
function CasillaTodos({ estado, onChange }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = estado === 'algunos';
  }, [estado]);
  return (
    <input
      ref={ref}
      type="checkbox"
      className="dpp-check"
      checked={estado === 'todos'}
      onChange={onChange}
      aria-label="Seleccionar todas las facturas de la página"
    />
  );
}

// Barra de lo marcado, al pie del área de la tabla: cantidad, acciones en lote y valor total.
// Cada acción dice a cuántas facturas aplica (contabilizar: borradores con ítems; imprimir:
// contabilizadas con ítems) y se desactiva, con el motivo en el title, si a ninguna.
// `fuera`: marcadas que no están en la página visible (otra página o fuera de los filtros);
// cuentan para el total y las acciones, por eso se dicen.
// `tablaRef`: el valor total se alinea con el borde derecho de la columna Total, así se lee
// como su suma (la columna de acciones queda a su derecha, y la barra de scroll vertical de la
// tabla, si aparece, también corre la columna). Se mide en vez de fijar un px.
function BarraSeleccion({ resumen, fuera, onContabilizar, onImprimir, onEnviarCorreo, onQuitar, tablaRef }) {
  const nCont = resumen.contabilizables.length;
  const nImp = resumen.imprimibles.length;
  const barraRef = useRef(null);

  useEffect(() => {
    const barra = barraRef.current;
    const tabla = tablaRef?.current;
    if (!barra) return undefined;
    function alinear() {
      const th = tabla?.querySelector('th[data-col="total"]');
      if (!th) { barra.style.removeProperty('--dpp-sel-offset'); return; }
      const offset = barra.getBoundingClientRect().right - th.getBoundingClientRect().right;
      barra.style.setProperty('--dpp-sel-offset', `${Math.max(0, offset)}px`);
    }
    alinear();
    const ro = new ResizeObserver(alinear);
    ro.observe(barra);
    if (tabla) ro.observe(tabla);
    const thTotal = tabla?.querySelector('th[data-col="total"]');
    if (thTotal) ro.observe(thTotal);
    return () => ro.disconnect();
  }, [tablaRef]);

  return (
    <div className="dpp-sel-total" role="status" ref={barraRef}>
      <span className="dpp-strong">
        {resumen.cantidad} {resumen.cantidad === 1 ? 'factura seleccionada' : 'facturas seleccionadas'}
      </span>
      {fuera > 0 && (
        <Tooltip content="Están en otra página o no cumplen los filtros actuales, pero cuentan para el total y las acciones.">
          <span className="dpp-sel-fuera" tabIndex={0}>
            <LuTriangleAlert className="icon" aria-hidden="true" />
            {fuera === 1 ? '1 no está a la vista' : `${fuera} no están a la vista`}
          </span>
        </Tooltip>
      )}
      <Button size="sm" variant="secondary" onClick={onQuitar}>Quitar selección</Button>
      <Button
        size="sm"
        variant="secondary"
        icon={LuPrinter}
        disabled={nImp === 0}
        title={nImp === 0 ? 'Solo se imprimen facturas contabilizadas con ítems' : undefined}
        onClick={onImprimir}
      >
        {nImp > 0 ? `Imprimir (${nImp})` : 'Imprimir'}
      </Button>
      <Button
        size="sm"
        variant="secondary"
        icon={LuMail}
        disabled={nImp === 0}
        title={nImp === 0 ? 'Solo se envían facturas contabilizadas con ítems' : undefined}
        onClick={onEnviarCorreo}
      >
        {nImp > 0 ? `Enviar por correo (${nImp})` : 'Enviar por correo'}
      </Button>
      <Button
        size="sm"
        icon={LuBookCheck}
        disabled={nCont === 0}
        title={nCont === 0 ? 'Solo se contabilizan borradores con ítems' : undefined}
        onClick={onContabilizar}
      >
        {nCont > 0 ? `Contabilizar (${nCont})` : 'Contabilizar'}
      </Button>
      <span className="dpp-sel-valor">
        <span className="dpp-sel-valor-label">Valor total</span>
        <span className="dpp-sel-valor-monto">{formatMoneda(resumen.total)}</span>
      </span>
    </div>
  );
}

// Encabezado que ordena la columna (Vence, Total): botón con la flecha del sentido actual y
// aria-sort en el <th>. Ver siguienteOrden en filtros.js (útil → invertido → sin orden).
function ThOrden({ campo, label, orden, onOrdenar, className }) {
  const activo = orden?.campo === campo;
  const Icono = !activo ? LuArrowUpDown : orden.dir === 'asc' ? LuArrowUp : LuArrowDown;
  let ariaSort = 'none';
  if (activo) ariaSort = orden.dir === 'asc' ? 'ascending' : 'descending';
  return (
    <th className={className} aria-sort={ariaSort} data-col={campo}>
      <button type="button" className={`dpp-th-orden${activo ? ' activo' : ''}`} onClick={() => onOrdenar(campo)}>
        {label}
        <Icono className="icon" aria-hidden="true" />
      </button>
    </th>
  );
}

// Lista maestra del catálogo. Click / Enter en una fila la selecciona (en Dividida el detalle
// se muestra debajo; en Lista abre el modal). El ojo "Ver detalle" abre siempre el modal de
// detalle (`onVerDetalle`), también en Dividida: es donde se agregan y editan los ítems.
// Estilos de tabla base (.dpp-table, .dpp-num, .dpp-cell-2…) en ../shared/shared.css.
// Orden de lectura: qué documento → a quién → por qué → cuándo → estado → pago → cuánto.
// Pago (estadoPago.js): comprobantes de egreso + caja menor frente al total del documento.
// El N° del documento del proveedor no va aquí: ya está en el detalle. `columnas`
// (ver hooks/DocumentosPorPagar/columnas.js) agrega Tipo de documento y Cia / Sede /
// C. costo como columnas opcionales.
//
// Selección múltiple (como Comprobantes de egreso): la primera columna es una casilla por
// documento y una en el encabezado para toda la página. `marcados` es un Set de números que
// vive en la página (se conserva al paginar y filtrar); `resumen` (seleccion.js) alimenta la
// barra del pie. Marcar no abre el detalle: la celda de la casilla corta el click y el Enter.
export default function DocumentosTable({
  documentos, seleccionadoId, hoy, onSeleccionar, onVerDetalle, onAccion, columnas = COLUMNAS_DEFAULT,
  marcados, onMarcar, onMarcarTodos, resumen, fueraDeVista = 0, onContabilizarSeleccion, onImprimirSeleccion, onEnviarCorreoSeleccion, onQuitarSeleccion,
  orden = null, onOrdenar, estadoVacio = null,
}) {
  const tablaRef = useRef(null);
  const barra = resumen.cantidad > 0 && (
    <BarraSeleccion
      tablaRef={tablaRef}
      resumen={resumen}
      fuera={fueraDeVista}
      onContabilizar={onContabilizarSeleccion}
      onImprimir={onImprimirSeleccion}
      onEnviarCorreo={onEnviarCorreoSeleccion}
      onQuitar={onQuitarSeleccion}
    />
  );

  // Catálogo sin ninguna factura (no solo filtrada): el estado vacío lo pone quien monta la tabla.
  if (documentos.length === 0 && estadoVacio) return estadoVacio;

  if (documentos.length === 0) {
    return (
      <>
        <div className="dpp-empty" role="status">
          <LuSearchX className="icon" aria-hidden="true" />
          <p>No hay facturas que coincidan con los filtros.</p>
        </div>
        {barra}
      </>
    );
  }

  return (
    <>
      <div className="dpp-table-wrap">
        <table className="dpp-table dpp-docs-table" ref={tablaRef}>
          <thead>
            <tr>
              <th className="dpp-th-check">
                <CasillaTodos estado={estadoTodos(marcados, documentos)} onChange={onMarcarTodos} />
              </th>
              <th>Número</th>
              {columnas.tipoDoc && <th>Tipo de documento</th>}
              {columnas.cia && <th>Compañía</th>}
              {columnas.sede && <th>Sede</th>}
              {columnas.cCosto && <th>Centro de costo</th>}
              <th>Tercero</th>
              <th>Concepto</th>
              <th>Fecha</th>
              <ThOrden campo="vence" label="Vence" orden={orden} onOrdenar={onOrdenar} />
              <th>Estado</th>
              <th>Pago</th>
              <ThOrden campo="total" label="Total" orden={orden} onOrdenar={onOrdenar} className="dpp-num" />
              <th className="dpp-th-acciones"><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {documentos.map((d) => {
              const seleccionado = d.numero === seleccionadoId;
              const marcado = marcados.has(d.numero);
              const vencido = estaVencido(d, hoy);
              const total = calcularTotales(d.items).total;
              const pago = estadoPago(d);
              // Mismas acciones que el modal de detalle: un borrador se edita, recibe ítems, se
              // contabiliza (con al menos un ítem) o se elimina; una contabilizada se imprime o se
              // anula (sin pagos: si los tiene, la opción sale deshabilitada y dice por qué).
              const editable = ESTADOS_EDITABLES.includes(d.estado);
              const sinItems = d.items.length === 0;
              const contabilizada = d.estado === 'contabilizado';
              const items = [
                editable && { id: 'editar', label: 'Editar', icon: LuPencil, onSelect: () => onAccion('editar', d) },
                editable && { id: 'agregarItems', label: 'Agregar ítem', icon: LuPlus, onSelect: () => onAccion('agregarItems', d) },
                contabilizada && { id: 'imprimir', label: 'Imprimir', icon: LuPrinter, onSelect: () => onAccion('imprimir', d) },
                // Registro contable a alguien interno (tesorería, auditoría), no al proveedor.
                contabilizada && { id: 'enviarCorreo', label: 'Enviar por correo', icon: LuMail, onSelect: () => onAccion('enviarCorreo', d) },
                editable && {
                  id: 'contabilizar', label: 'Contabilizar', icon: LuBookCheck, onSelect: () => onAccion('contabilizar', d), disabled: sinItems,
                },
                puedeEliminar(d) && {
                  id: 'eliminar', label: 'Eliminar borrador', icon: LuTrash2, tone: 'danger', dividerBefore: true, onSelect: () => onAccion('eliminar', d),
                },
                contabilizada && {
                  id: 'anular',
                  label: tienePagos(d) ? 'Anular (tiene pagos)' : 'Anular',
                  icon: LuBan,
                  tone: 'danger',
                  dividerBefore: true,
                  disabled: !puedeAnular(d),
                  onSelect: () => onAccion('anular', d),
                },
              ].filter(Boolean);
              return (
                <tr
                  key={d.numero}
                  className={[seleccionado && 'selected', marcado && 'marcado', d.estado === 'anulado' && 'anulado'].filter(Boolean).join(' ') || undefined}
                  aria-selected={seleccionado}
                  tabIndex={0}
                  onClick={() => onSeleccionar(d.numero)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) onSeleccionar(d.numero); }}
                >
                  <td
                    className="dpp-td-check"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      className="dpp-check"
                      checked={marcado}
                      onChange={() => onMarcar(d.numero)}
                      aria-label={`Seleccionar factura ${d.numero}`}
                    />
                  </td>
                  <td><span className="dpp-strong">{d.numero}</span></td>
                  {columnas.tipoDoc && <td>{d.tipoDoc}</td>}
                  {columnas.cia && <td>{d.cia}</td>}
                  {columnas.sede && <td>{d.sede}</td>}
                  {columnas.cCosto && <td>{d.cCosto}</td>}
                  <td>
                    <div className="dpp-cell-2">
                      <span className="dpp-main dpp-ellipsis dpp-tercero" title={d.razonSocial}>{d.razonSocial}</span>
                      <span className="dpp-sub">Id: {d.idTercero}</span>
                    </div>
                  </td>
                  <td><span className="dpp-ellipsis" title={d.concepto}>{d.concepto}</span></td>
                  <td>{formatFecha(d.fecha)}</td>
                  <td>
                    <div className="dpp-cell-2">
                      <span className={vencido ? 'dpp-vencido' : undefined}>
                        {vencido && (
                          <Tooltip content="Factura vencida">
                            <LuTriangleAlert className="icon dpp-vencido-icon" aria-label="Factura vencida" role="img" />
                          </Tooltip>
                        )}
                        {formatFecha(d.vence)}
                      </span>
                      {/* Una anulada ya no se paga y una pagada ya no se debe: sin "Vencida hace…". */}
                      {d.estado !== 'anulado' && pago.tipo !== 'pagado' && (
                        <span className={`dpp-sub${vencido ? ' dpp-vencido-sub' : ''}`}>{venceRelativo(d.vence, hoy)}</span>
                      )}
                    </div>
                  </td>
                  <td><Badge tone={ESTADO_TONE[d.estado]}>{ESTADO_LABEL[d.estado]}</Badge></td>
                  <td>
                    {pago.tipo === 'sin' ? (
                      <span className="dpp-muted" aria-label="Sin comprobantes de egreso">—</span>
                    ) : (
                      <Badge tone={PAGO_TONE[pago.tipo]} dot>{PAGO_LABEL[pago.tipo]}</Badge>
                    )}
                  </td>
                  <td className="dpp-num dpp-strong">{formatMoneda(total)}</td>
                  <td className="dpp-td-acciones" onClick={(e) => e.stopPropagation()}>
                    <div className="dpp-row-actions">
                      <Tooltip content="Ver detalle">
                        <button
                          type="button"
                          className="dpp-row-action-btn"
                          aria-label={`Ver detalle de la factura ${d.numero}`}
                          onClick={() => onVerDetalle(d.numero)}
                        >
                          <LuEye className="dpp-row-action-icon" aria-hidden="true" />
                        </button>
                      </Tooltip>
                      <DropdownMenu label={`Más acciones para la factura ${d.numero}`} items={items} emptyLabel="Sin acciones disponibles" />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {barra}
    </>
  );
}
