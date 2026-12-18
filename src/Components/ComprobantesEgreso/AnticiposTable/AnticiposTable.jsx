'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import {
  LuBan, LuChevronRight, LuEye, LuListTree, LuPencil, LuPrinter, LuSearchX,
} from 'react-icons/lu';
import './AnticiposTable.css';
import Badge from '@/Components/Badge/Badge';
import DropdownMenu from '@/Components/DropdownMenu/DropdownMenu';
import Tooltip from '@/Components/Tooltip/Tooltip';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import {
  APLICACION_LABEL, APLICACION_TONE, ESTADO_LABEL, ESTADO_TONE, anticipoAnulable, anticipoEditable, motivoNoImprimibleAnticipo, estadoAplicacion,
} from '@/hooks/ComprobantesEgreso/anticipos';

// Lista de anticipos (un CE por fila). El chevron despliega debajo los documentos por
// pagar (DP) que aplicaron ese anticipo. Base de tabla (.ce-table, .ce-num…) en
// ../shared/shared.css.
// `onAccion(accion, anticipo)`: ver | imprimir | editar | anular. Clic / Enter en la fila, el ojo
// y "Ver detalle" del menú abren el detalle (como en ComprobantesTable). "Ver aplicaciones" lo resuelve la
// tabla (despliega la fila). Estado = activo / contabilizado, como un comprobante. Un anticipo
// contabilizado o ya aplicado no se edita; uno aplicado tampoco se anula; uno anulado sale de
// la lista (listarAnticipos no lo devuelve).
export default function AnticiposTable({ anticipos, onAccion }) {
  const [abiertos, setAbiertos] = useState(() => new Set());
  // El divisor de la columna fija de acciones solo tiene sentido si la tabla se desplaza en
  // horizontal (si no, la línea queda cortada en la última fila).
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
  }, [anticipos.length]);

  function alternar(numero) {
    setAbiertos((s) => {
      const next = new Set(s);
      if (next.has(numero)) next.delete(numero);
      else next.add(numero);
      return next;
    });
  }

  if (anticipos.length === 0) {
    return (
      <div className="ce-empty" role="status">
        <LuSearchX className="icon" aria-hidden="true" />
        <p>No hay anticipos que coincidan con los filtros.</p>
      </div>
    );
  }

  return (
    <div ref={wrapRef} className={`ce-table-wrap${conScrollX ? ' ant-scroll-x' : ''}`}>
      <table className="ce-table ant-table">
        <thead>
          <tr>
            <th className="ant-col-toggle"><span className="sr-only">Aplicaciones</span></th>
            <th>Número</th>
            <th>Fecha</th>
            <th>Tercero</th>
            <th className="ant-col-concepto">Concepto</th>
            <th className="ce-num">Anticipo</th>
            <th className="ce-num">Pendiente</th>
            <th className="ant-col-estado">Estado</th>
            <th>Aplicación</th>
            <th className="ant-th-acciones"><span className="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          {anticipos.map((a) => {
            const abierto = abiertos.has(a.numero);
            const conAplicaciones = a.aplicaciones.length > 0;
            const aplicacion = estadoAplicacion(a);
            const sinDetalle = aplicacion === 'sin-detalle';
            const detalleId = `ant-aplicaciones-${a.numero}`;
            const items = [
              { id: 'ver', label: 'Ver detalle', icon: LuEye, onSelect: () => onAccion?.('ver', a) },
              {
                id: 'aplicaciones', label: abierto ? 'Ocultar aplicaciones' : 'Ver aplicaciones', icon: LuListTree,
                disabled: !conAplicaciones, onSelect: () => alternar(a.numero),
              },
              // Imprimir solo aparece con el anticipo contabilizado (como en Documentos por pagar).
              !motivoNoImprimibleAnticipo(a) && { id: 'imprimir', label: 'Imprimir', icon: LuPrinter, onSelect: () => onAccion?.('imprimir', a) },
              { id: 'editar', label: 'Editar', icon: LuPencil, disabled: !anticipoEditable(a), onSelect: () => onAccion?.('editar', a) },
              {
                id: 'anular', label: 'Anular', icon: LuBan, tone: 'danger', dividerBefore: true,
                disabled: !anticipoAnulable(a), onSelect: () => onAccion?.('anular', a),
              },
            ].filter(Boolean);
            return (
              <Fragment key={a.numero}>
                <tr
                  className={abierto ? 'ant-row-open' : undefined}
                  tabIndex={0}
                  onClick={() => onAccion?.('ver', a)}
                  // preventDefault: si no, el Enter llega al botón Cerrar del modal (que toma el foco al abrir) y lo cierra.
                  onKeyDown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) { e.preventDefault(); onAccion?.('ver', a); } }}
                >
                  <td className="ant-col-toggle" onClick={(e) => e.stopPropagation()}>
                    {conAplicaciones && (
                      <button
                        type="button"
                        className="ant-toggle"
                        aria-expanded={abierto}
                        aria-controls={abierto ? detalleId : undefined}
                        aria-label={`${abierto ? 'Ocultar' : 'Ver'} aplicaciones del anticipo ${a.numero}`}
                        onClick={() => alternar(a.numero)}
                      >
                        <LuChevronRight className="ant-toggle-icon" aria-hidden="true" />
                      </button>
                    )}
                  </td>
                  <td><span className="ce-main">{a.numero}</span></td>
                  <td>{formatFecha(a.fecha)}</td>
                  <td>
                    <div className="ce-cell-2">
                      <span className="ce-main ant-tercero">{a.razonSocial}</span>
                      <span className="ce-sub">Id: {a.idTercero}</span>
                    </div>
                  </td>
                  <td className="ant-col-concepto">
                    <span className="ce-ellipsis ant-concepto" title={a.concepto}>{a.concepto}</span>
                  </td>
                  <td className="ce-num ant-col-anticipo">{sinDetalle ? <span className="ce-muted">—</span> : formatMoneda(a.anticipo)}</td>
                  <td className="ce-num">
                    {sinDetalle ? <span className="ce-muted">—</span>
                      : a.pendiente > 0 ? <span className="ce-strong">{formatMoneda(a.pendiente)}</span>
                        : <span className="ce-muted">{formatMoneda(0)}</span>}
                  </td>
                  <td className="ant-col-estado">
                    <Badge tone={ESTADO_TONE[a.estado]}>{ESTADO_LABEL[a.estado]}</Badge>
                  </td>
                  <td>
                    {aplicacion === 'sin' ? (
                      <span className="ce-muted" aria-label={APLICACION_LABEL.sin}>—</span>
                    ) : (
                      <Badge tone={APLICACION_TONE[aplicacion]} dot>{APLICACION_LABEL[aplicacion]}</Badge>
                    )}
                  </td>
                  <td className="ant-td-acciones" onClick={(e) => e.stopPropagation()}>
                    <div className="ce-row-actions">
                      <Tooltip content="Ver detalle">
                        <button
                          type="button"
                          className="ce-row-action-btn"
                          aria-label={`Ver detalle del anticipo ${a.numero}`}
                          onClick={() => onAccion?.('ver', a)}
                        >
                          <LuEye className="ce-row-action-icon" aria-hidden="true" />
                        </button>
                      </Tooltip>
                      <DropdownMenu label={`Más acciones para el anticipo ${a.numero}`} items={items} />
                    </div>
                  </td>
                </tr>
                {abierto && a.aplicaciones.map((d, i) => (
                  <tr key={`${a.numero}-${d.numero}`} id={i === 0 ? detalleId : undefined} className="ant-row-aplicacion">
                    <td className="ant-col-toggle" />
                    <td>
                      <div className="ce-cell-2">
                        <span className="ce-main">DP {d.numero}</span>
                        <span className="ce-sub">Documento por pagar</span>
                      </div>
                    </td>
                    <td>{formatFecha(d.fecha)}</td>
                    <td />
                    <td className="ant-col-concepto">
                      <span className="ce-ellipsis ant-concepto" title={d.concepto}>{d.concepto}</span>
                    </td>
                    {/* Lo que este DP aplicó, restado bajo el anticipo (sin columna Aplicado: el
                        pendiente ya es anticipo − aplicaciones). */}
                    <td className="ce-num" aria-label={`Aplicado: ${formatMoneda(d.aplicado)}`}>−{formatMoneda(d.aplicado)}</td>
                    <td className="ce-num"><span className="ce-muted">—</span></td>
                    <td />
                    <td />
                    <td className="ant-td-acciones" />
                  </tr>
                ))}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
