import { Fragment, useState } from 'react';
import { LuChevronRight, LuInbox, LuPencil, LuTrash2 } from 'react-icons/lu';
import './DetalleGrid.css';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

// Grilla de un detalle del comprobante. `columnas`:
// [{ key, label, tipo? ('money' | 'num'), fuerte?, render? }] — 'money' formatea el valor y
// alinea a la derecha; 'num' solo alinea; `render(fila)` reemplaza el contenido de la celda. Base de tabla en ../shared/shared.css.
// `acciones` (opcional): { onEditar(fila), onEliminar(fila), disabled?, disabledTitle? } agrega
// una última columna "Acciones" con los botones de editar y eliminar de cada fila.
// `pie` (opcional): acciones de agregar, debajo de la última fila o en el estado vacío.
// `vacioTitulo` (opcional): título del estado vacío cuando hay algo que hacer; `vacio` lo explica.
// `tituloVisible={false}`: el título queda solo como nombre accesible (cuando repite el de la pestaña).
// `desplegar(fila)` (opcional): contenido de la fila desplegada, o null si esa fila no se despliega.
// Clic en la fila, en el chevron o Enter/Espacio la abre o la cierra; varias a la vez (como los
// ítems de una factura). `abrirUnica`: si al mostrarse la tabla hay una sola fila, arranca abierta.
export default function DetalleGrid({
  titulo, tituloVisible = true, vacio, vacioTitulo, filas, pie, ...tabla
}) {
  return (
    <section className="ce-grid" aria-label={titulo}>
      {titulo && tituloVisible && <h4 className="ce-grid-title">{titulo}</h4>}

      {filas.length === 0 ? (
        <div className={`ce-empty${vacioTitulo ? ' ce-grid-vacio' : ''}`} role="status">
          <LuInbox className="icon" aria-hidden="true" />
          {vacioTitulo && <p className="ce-grid-vacio-titulo">{vacioTitulo}</p>}
          <p>{vacio}</p>
          {pie && <div className="ce-grid-pie-vacio">{pie}</div>}
        </div>
      ) : (
        <div className="ce-table-wrap">
          <Tabla filas={filas} {...tabla} />
          {pie && <div className="ce-grid-pie">{pie}</div>}
        </div>
      )}
    </section>
  );
}

function Tabla({
  columnas, filas, rowKey = 'item', acciones, desplegar, abrirUnica = false,
}) {
  const [abiertas, setAbiertas] = useState(() => new Set(abrirUnica && filas.length === 1 ? [filas[0][rowKey]] : []));
  const totalColumnas = columnas.length + (desplegar ? 1 : 0) + (acciones ? 1 : 0);

  function alternar(id) {
    setAbiertas((prev) => {
      const sig = new Set(prev);
      if (sig.has(id)) sig.delete(id); else sig.add(id);
      return sig;
    });
  }

  return (
    <table className="ce-table">
      <thead>
        <tr>
          {desplegar && <th className="ce-grid-toggle-celda"><span className="sr-only">Desplegar</span></th>}
          {columnas.map((c) => (
            <th key={c.key} className={[c.tipo && 'ce-num', c.angosto && 'ce-col-angosta'].filter(Boolean).join(' ') || undefined}>{c.label}</th>
          ))}
          {acciones && <th className="ce-grid-acciones-th">Acciones</th>}
        </tr>
      </thead>
      <tbody>
        {filas.map((f) => {
          const id = f[rowKey];
          const contenido = desplegar?.(f) ?? null;
          const abierta = contenido !== null && abiertas.has(id);
          const idContenido = `ce-grid-desplegada-${id}`;
          const propsFila = contenido === null ? {} : {
            className: `ce-grid-desplegable${abierta ? ' ce-grid-abierta' : ''}`,
            tabIndex: 0,
            'aria-expanded': abierta,
            onClick: () => alternar(id),
            onKeyDown: (e) => {
              // Enter/Espacio sobre un botón de la fila lo activa a él, no la fila.
              if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
              e.preventDefault();
              alternar(id);
            },
          };
          return (
            <Fragment key={id}>
              <tr {...propsFila}>
                {desplegar && (
                  <td className="ce-grid-toggle-celda">
                    {contenido !== null && (
                      <button
                        type="button"
                        className="ce-grid-btn ce-grid-toggle"
                        aria-expanded={abierta}
                        aria-controls={abierta ? idContenido : undefined}
                        aria-label={`${abierta ? 'Ocultar' : 'Ver'} detalle del ítem ${f.item}`}
                        onClick={(e) => { e.stopPropagation(); alternar(id); }}
                      >
                        <LuChevronRight className="icon" aria-hidden="true" />
                      </button>
                    )}
                  </td>
                )}
                {columnas.map((c) => (
                  <td key={c.key} className={[c.tipo && 'ce-num', c.fuerte && 'ce-strong', c.angosto && 'ce-col-angosta'].filter(Boolean).join(' ') || undefined}>
                    {c.render ? c.render(f) : c.tipo === 'money' ? formatMoneda(f[c.key]) : (f[c.key] === '' ? '—' : f[c.key])}
                  </td>
                ))}
                {acciones && (
                  <td className="ce-grid-acciones-td">
                    <div className="ce-grid-acciones">
                      <button
                        type="button"
                        className="ce-grid-btn"
                        aria-label={`Editar ítem ${f.item}`}
                        title={acciones.disabled ? acciones.disabledTitle : 'Editar'}
                        disabled={acciones.disabled}
                        onClick={(e) => { e.stopPropagation(); acciones.onEditar?.(f); }}
                      >
                        <LuPencil className="icon" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="ce-grid-btn ce-grid-btn-danger"
                        aria-label={`Eliminar ítem ${f.item}`}
                        title={acciones.disabled ? acciones.disabledTitle : 'Eliminar'}
                        disabled={acciones.disabled}
                        onClick={(e) => { e.stopPropagation(); acciones.onEliminar?.(f); }}
                      >
                        <LuTrash2 className="icon" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
              {abierta && (
                <tr className="ce-grid-desplegada" id={idContenido}>
                  <td colSpan={totalColumnas}>{contenido}</td>
                </tr>
              )}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}
