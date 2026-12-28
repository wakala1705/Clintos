import './VentaTable.css';
import {
  LuArrowDown, LuArrowUp, LuArrowUpDown, LuBookmark, LuCircleDot, LuCopy, LuEye, LuFileCheck, LuListTree, LuPercent, LuReceiptText, LuSearchX,
} from 'react-icons/lu';
import Badge from '@/Components/Badge/Badge';
import DropdownMenu from '@/Components/DropdownMenu/DropdownMenu';
import Tooltip from '@/Components/Tooltip/Tooltip';
import {
  calcularTotales, motivoSaldo, saldoDe, saldoTotal, valorTotal,
} from '@/hooks/FacturasVenta/calculos';
import { TIPO_LABEL, estaValidado, haceCuanto } from '@/hooks/FacturasVenta/filtros';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

// Encabezado que ordena la columna: flecha del sentido actual y aria-sort en el <th>
// (ver siguienteOrden en orden.js).
function ThOrden({ campo, label, orden, onOrdenar, className }) {
  const activo = orden?.campo === campo;
  const Icono = !activo ? LuArrowUpDown : orden.dir === 'asc' ? LuArrowUp : LuArrowDown;
  let ariaSort = 'none';
  if (activo) ariaSort = orden.dir === 'asc' ? 'ascending' : 'descending';
  return (
    <th className={className} aria-sort={ariaSort}>
      <button type="button" className={`fve-th-orden${activo ? ' activo' : ''}`} onClick={() => onOrdenar(campo)}>
        {label}
        <Icono className="icon" aria-hidden="true" />
      </button>
    </th>
  );
}

const MOTIVO_SALDO = {
  pagada: () => 'Pagada',
  anulada: () => 'Anulada con nota',
  aFavor: () => 'A favor del cliente',
  abono: (v) => `Abono de ${formatMoneda(v)}`,
  notas: (v) => `Notas: ${v < 0 ? '−' : '+'} ${formatMoneda(Math.abs(v))}`,
};

// Lista de facturas y notas. Clic / Enter en una fila la selecciona (en Dividida el detalle se
// ve debajo; en Lista abre el modal); el ojo abre siempre el modal y el "⋯" tiene el resto de acciones. `filtrados`: todos los que
// cumplen los filtros (para la suma del pie); `visibles`: los de la página; `todos`: sin
// filtrar (el saldo de una factura depende de sus notas, que pueden estar filtradas).
export default function VentaTable({
  visibles, filtrados, todos, hoy, orden, onOrdenar, seleccionadoId, columnas, onSeleccionar, onVerDetalle, onCopiar,
}) {
  if (visibles.length === 0) {
    return (
      <div className="fve-empty" role="status">
        <LuSearchX className="icon" aria-hidden="true" />
        <p>No hay facturas ni notas que coincidan con los filtros.</p>
      </div>
    );
  }

  return (
    <>
      <div className="fve-table-wrap">
        <table className="fve-table fve-docs-table">
          <thead>
            <tr>
              <th>Documento</th>
              <th>Cliente</th>
              <ThOrden campo="fecha" label="Fecha" orden={orden} onOrdenar={onOrdenar} />
              <th>DIAN</th>
              <th>Radicación</th>
              {columnas.cajero && <th>Cajero</th>}
              {columnas.vendedor && <th>Vendedor</th>}
              {columnas.grupo && <th>Grupo</th>}
              {columnas.estado && <th>Estado</th>}
              {columnas.neto && <th className="fve-num">Neto</th>}
              {columnas.iva && <th className="fve-num">IVA</th>}
              {columnas.retenciones && <th className="fve-num">Retenciones</th>}
              <ThOrden campo="total" label="Total" orden={orden} onOrdenar={onOrdenar} className="fve-num" />
              {columnas.pagado && <th className="fve-num">Pagado</th>}
              <ThOrden campo="saldo" label="Saldo" orden={orden} onOrdenar={onOrdenar} className="fve-num" />
              <th className="fve-th-acciones"><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((d) => {
              const seleccionado = d.numero === seleccionadoId;
              const t = calcularTotales(d);
              const cobro = saldoDe(d, todos);
              const motivo = motivoSaldo(d, todos);
              const esFactura = d.tipo === 'factura';
              const codigo = esFactura ? 'CUFE' : 'CUDE';
              // Primeras opciones del menú del visor anterior, en su orden. Las deshabilitadas esperan
              // que se defina qué hacen (Marcar abría un submenú).
              const acciones = [
                { id: 'factura', label: 'Factura', icon: LuReceiptText, disabled: true },
                { id: 'detalle', label: 'Detalle', icon: LuListTree, onSelect: () => onVerDetalle(d.numero) },
                { id: 'estado', label: 'Estado', icon: LuCircleDot, disabled: true },
                { id: 'efactura', label: 'Factura electrónica', icon: LuFileCheck, disabled: true },
                { id: 'marcar', label: 'Marcar', icon: LuBookmark, disabled: true },
                { id: 'impuestos', label: 'Impuestos', icon: LuPercent, disabled: true, dividerBefore: true },
                {
                  id: 'copiar-codigo',
                  label: d.cufe ? `Copiar ${codigo}` : `Copiar ${codigo} (sin enviar a la DIAN)`,
                  icon: LuCopy,
                  disabled: !d.cufe,
                  dividerBefore: true,
                  onSelect: () => onCopiar(d.cufe, codigo),
                },
              ];
              const noAplica = <span className="fve-muted" title="No aplica a una nota">—</span>;
              return (
                <tr
                  key={d.numero}
                  className={seleccionado ? 'selected' : undefined}
                  aria-selected={seleccionado}
                  tabIndex={0}
                  onClick={() => onSeleccionar(d.numero)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) onSeleccionar(d.numero); }}
                >
                  <td>
                    <div className="fve-cell-2">
                      <span className="fve-strong">{d.numero}</span>
                      <span className="fve-sub">{esFactura ? TIPO_LABEL.factura : `${TIPO_LABEL[d.tipo]} de ${d.facturaRef}`}</span>
                    </div>
                  </td>
                  <td>
                    <div className="fve-cell-2">
                      <span className="fve-main fve-ellipsis" title={d.razonSocial}>{d.razonSocial}</span>
                      <span className="fve-sub">NIT: {d.idTercero}</span>
                    </div>
                  </td>
                  <td>{formatFecha(d.fecha)}</td>
                  <td>{estaValidado(d) ? <Badge tone="success">Validado</Badge> : <Badge tone="warn">Sin enviar</Badge>}</td>
                  <td>
                    {!esFactura ? noAplica : d.radicacion ? formatFecha(d.radicacion) : cobro.saldo > 0 ? (
                      <div className="fve-cell-2">
                        <span className="fve-pendiente">Sin radicar</span>
                        <span className="fve-sub">{haceCuanto(d.fecha, hoy)}</span>
                      </div>
                    ) : <span className="fve-muted">Sin radicar</span>}
                  </td>
                  {columnas.cajero && <td>{d.cajero}</td>}
                  {columnas.vendedor && <td>{d.vendedor}</td>}
                  {columnas.grupo && <td>{d.grupo}</td>}
                  {columnas.estado && <td>{d.estado}</td>}
                  {columnas.neto && <td className="fve-num">{formatMoneda(t.neto)}</td>}
                  {columnas.iva && <td className="fve-num">{formatMoneda(t.iva)}</td>}
                  {columnas.retenciones && <td className="fve-num">{formatMoneda(t.retenciones)}</td>}
                  <td className="fve-num fve-strong">{d.tipo === 'notaCredito' && '− '}{formatMoneda(t.total)}</td>
                  {columnas.pagado && <td className="fve-num">{cobro ? formatMoneda(cobro.pagado) : noAplica}</td>}
                  <td className="fve-num">
                    {cobro ? (
                      <div className="fve-cell-2">
                        <span className={cobro.saldo === 0 ? 'fve-muted' : undefined}>{formatMoneda(cobro.saldo)}</span>
                        {motivo && <span className="fve-sub">{MOTIVO_SALDO[motivo.tipo](motivo.valor)}</span>}
                      </div>
                    ) : noAplica}
                  </td>
                  <td className="fve-td-acciones" onClick={(e) => e.stopPropagation()}>
                    <div className="fve-row-actions">
                      <Tooltip content="Ver detalle" focusable={false}>
                        <button
                          type="button"
                          className="fve-row-action-btn"
                          aria-label={`Ver detalle de ${d.numero}`}
                          onClick={() => onVerDetalle(d.numero)}
                        >
                          <LuEye className="fve-row-action-icon" aria-hidden="true" />
                        </button>
                      </Tooltip>
                      <DropdownMenu label={`Más acciones para ${d.numero}`} items={acciones} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="fve-suma">
        <span>Valor total de {filtrados.length} {filtrados.length === 1 ? 'documento' : 'documentos'} (las notas crédito restan)</span>
        <strong>{formatMoneda(valorTotal(filtrados))}</strong>
        {/* Las notas no tienen saldo: si solo hay notas en la lista, no se muestra. */}
        {filtrados.some((d) => d.tipo === 'factura') && (
          <span className="fve-suma-saldo">
            Saldo por cobrar
            <strong>{formatMoneda(saldoTotal(filtrados, todos))}</strong>
          </span>
        )}
      </div>
    </>
  );
}
