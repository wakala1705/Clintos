import { useEffect, useRef, useState } from 'react';
import {
  LuBookCheck, LuEye, LuFileDown, LuMail, LuPencil, LuPrinter, LuSearchX,
} from 'react-icons/lu';
import './ComprobantesTable.css';
import Badge from '@/Components/Badge/Badge';
import DropdownMenu from '@/Components/DropdownMenu/DropdownMenu';
import Tooltip from '@/Components/Tooltip/Tooltip';
import Button from '@/Components/Button/Button';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import { ESTADO_LABEL, ESTADO_TONE } from '@/hooks/ComprobantesEgreso/mockComprobantes';
import { calcularTotales } from '@/hooks/ComprobantesEgreso/totales';
import { admiteCambios, motivoNoContabilizable } from '@/hooks/ComprobantesEgreso/estados';
import {
  COLUMNAS_DEFAULT, lineaUbicacion, tieneCheque,
} from '@/hooks/ComprobantesEgreso/columnas';
import { estadoTodos } from '@/hooks/ComprobantesEgreso/seleccion';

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
      className="ce-check"
      checked={estado === 'todos'}
      onChange={onChange}
      aria-label="Seleccionar todos los comprobantes de la página"
    />
  );
}

// Lista maestra de comprobantes. Click / Enter en una fila la selecciona (el
// detalle se muestra debajo). Estilos de tabla base (.ce-table, .ce-num…) en
// ../shared/shared.css.
//
// Orden: la fila se lee como una frase (qué → cuándo → a quién → por qué → cómo se
// pagó → cuánto → estado → acciones). Lo secundario va en la segunda línea de cada
// celda. `columnas` (ver hooks/ComprobantesEgreso/columnas.js) dice qué partes
// opcionales se ven: Cia/Sede/C. costo bajo el número y las columnas Fecha pago
// (junto a Fecha), Cta. desembolso, N° cheque ("—" si no hay) y Control CP.
//
// Selección múltiple: la primera columna es una casilla por comprobante (y una en el
// encabezado para toda la página). `marcados` es un Set de números que vive en la página
// (se conserva al paginar y filtrar); `resumen` = { items, total } de todo lo marcado, que
// se muestra en una fila fija al pie de la tabla con "Exportar PDF" y "Quitar selección".
// Marcar no abre el detalle: la celda de la casilla corta el click y el Enter de la fila.
export default function ComprobantesTable({
  comprobantes, seleccionadoId, onSeleccionar, onVerDetalle, onAccion, columnas = COLUMNAS_DEFAULT,
  marcados, onMarcar, onMarcarTodos, resumen, onExportar, onQuitarSeleccion,
}) {
  // Divisor de la columna fija de acciones solo si la tabla se desplaza en horizontal
  // (mismo patrón que AnticiposTable).
  const wrapRef = useRef(null);
  const [conScrollX, setConScrollX] = useState(false);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const medir = () => setConScrollX(el.scrollWidth > el.clientWidth + 1);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [comprobantes.length]);

  if (comprobantes.length === 0) {
    return (
      <div className="ce-empty" role="status">
        <LuSearchX className="icon" aria-hidden="true" />
        <p>No hay comprobantes que coincidan con los filtros.</p>
      </div>
    );
  }

  return (
    <>
    <div ref={wrapRef} className={`ce-table-wrap${conScrollX ? ' ce-scroll-x' : ''}`}>
      <table className="ce-table ce-comp-table">
        <thead>
          <tr>
            <th className="ce-th-check">
              <CasillaTodos estado={estadoTodos(marcados, comprobantes)} onChange={onMarcarTodos} />
            </th>
            <th>Número</th>
            <th>Fecha</th>
            {columnas.fechaPago && <th>Fecha pago</th>}
            <th>Tercero</th>
            <th className="ce-col-concepto">Concepto</th>
            {columnas.desembolso && <th>Cta. desembolso</th>}
            {columnas.cheque && <th className="ce-num">N° cheque</th>}
            <th className="ce-num ce-col-total">Total</th>
            <th>Estado</th>
            {columnas.controlCP && <th className="ce-num">Control CP</th>}
            <th className="ce-th-acciones"><span className="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          {comprobantes.map((c) => {
            const seleccionado = c.numero === seleccionadoId;
            const marcado = marcados.has(c.numero);
            // Mismas acciones que el pie del modal de detalle: un borrador se edita y se
            // contabiliza (deshabilitado sin ítems); uno contabilizado solo se imprime.
            const sinItems = !!motivoNoContabilizable(c);
            const items = admiteCambios(c) ? [
              { id: 'editar', label: 'Editar', icon: LuPencil, onSelect: () => onAccion('editar', c) },
              { id: 'contabilizar', label: sinItems ? 'Contabilizar (sin ítems)' : 'Contabilizar', icon: LuBookCheck, disabled: sinItems, onSelect: () => onAccion('contabilizar', c) },
            ] : [
              { id: 'imprimir', label: 'Imprimir', icon: LuPrinter, onSelect: () => onAccion('imprimir', c) },
              // Al correo del tercero: deshabilitado hasta que haya backend.
              { id: 'enviarCorreo', label: 'Enviar por correo (próximamente)', icon: LuMail, disabled: true, onSelect: () => {} },
            ];
            const ubicacion = lineaUbicacion(c, columnas);
            return (
              <tr
                key={c.numero}
                className={[seleccionado && 'selected', marcado && 'marcado'].filter(Boolean).join(' ') || undefined}
                aria-selected={seleccionado}
                tabIndex={0}
                onClick={() => onSeleccionar(c.numero)}
                onKeyDown={(e) => { if (e.key === 'Enter') onSeleccionar(c.numero); }}
              >
                <td
                  className="ce-td-check"
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                >
                  <input
                    type="checkbox"
                    className="ce-check"
                    checked={marcado}
                    onChange={() => onMarcar(c.numero)}
                    aria-label={`Seleccionar comprobante ${c.numero}`}
                  />
                </td>
                <td>
                  <div className="ce-cell-2">
                    <span className="ce-strong">{c.numero}</span>
                    {ubicacion && <span className="ce-sub">{ubicacion}</span>}
                  </div>
                </td>
                <td>{formatFecha(c.fecha)}</td>
                {columnas.fechaPago && <td>{formatFecha(c.fechaPago)}</td>}
                <td>
                  <div className="ce-cell-2">
                    <span className="ce-main ce-ellipsis ce-tercero" title={c.razonSocial}>{c.razonSocial}</span>
                    <span className="ce-sub">Id: {c.idTercero}</span>
                  </div>
                </td>
                <td className="ce-col-concepto">
                  <span className="ce-ellipsis ce-concepto" title={c.concepto}>{c.concepto}</span>
                </td>
                {columnas.desembolso && <td>{c.ctaDesembolso}</td>}
                {columnas.cheque && (
                  <td className="ce-num">{tieneCheque(c.noCheque) ? c.noCheque : <span className="ce-sub">—</span>}</td>
                )}
                <td className="ce-num ce-strong ce-col-total">{formatMoneda(calcularTotales(c).egreso)}</td>
                <td><Badge tone={ESTADO_TONE[c.estado]}>{ESTADO_LABEL[c.estado]}</Badge></td>
                {columnas.controlCP && <td className="ce-num">{c.controlCP}</td>}
                <td className="ce-td-acciones" onClick={(e) => e.stopPropagation()}>
                  <div className="ce-row-actions">
                    <Tooltip content="Ver detalle">
                      <button
                        type="button"
                        className="ce-row-action-btn"
                        aria-label={`Ver detalle del comprobante ${c.numero}`}
                        onClick={() => onVerDetalle(c.numero)}
                      >
                        <LuEye className="ce-row-action-icon" aria-hidden="true" />
                      </button>
                    </Tooltip>
                    <DropdownMenu label={`Más acciones para el comprobante ${c.numero}`} items={items} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>

    {/* Totales de lo marcado: fuera de la tabla, fijos al final del área de la tabla (la
        lista es flex:1, así que esta barra queda abajo aunque haya pocas filas). El valor
        total va pegado a la derecha, sin hueco después. */}
    {resumen.items > 0 && (
      <div className="ce-sel-total" role="status">
        <span className="ce-strong">Total seleccionado</span>
        <span className="ce-muted">
          {resumen.items} {resumen.items === 1 ? 'comprobante' : 'comprobantes'}
        </span>
        <Button size="sm" variant="secondary" onClick={onQuitarSeleccion}>Quitar selección</Button>
        <Button size="sm" icon={LuFileDown} onClick={onExportar}>Exportar PDF</Button>
        <span className="ce-sel-valor">
          <span className="ce-sub">Valor total</span>
          <span className="ce-strong">{formatMoneda(resumen.total)}</span>
        </span>
      </div>
    )}
    </>
  );
}
