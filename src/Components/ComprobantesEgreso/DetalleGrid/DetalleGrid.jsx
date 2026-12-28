import { LuInbox, LuPencil, LuTrash2 } from 'react-icons/lu';
import './DetalleGrid.css';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

// Grilla de un detalle del comprobante. `columnas`:
// [{ key, label, tipo? ('money' | 'num'), fuerte?, render? }] — 'money' formatea el valor y
// alinea a la derecha; 'num' solo alinea; `render(fila)` reemplaza el contenido de la celda. Base de tabla en ../shared/shared.css.
// `acciones` (opcional): { onEditar(fila), onEliminar(fila), disabled?, disabledTitle? } agrega
// una última columna "Acciones" con los botones de editar y eliminar de cada fila.
// `pie` (opcional): acciones de agregar, debajo de la última fila o en el estado vacío.
export default function DetalleGrid({
  titulo, columnas, filas, vacio, rowKey = 'item', acciones, pie,
}) {
  return (
    <section className="ce-grid" aria-label={titulo}>
      {titulo && <h4 className="ce-grid-title">{titulo}</h4>}

      {filas.length === 0 ? (
        <div className="ce-empty" role="status">
          <LuInbox className="icon" aria-hidden="true" />
          <p>{vacio}</p>
          {pie && <div className="ce-grid-pie-vacio">{pie}</div>}
        </div>
      ) : (
        <div className="ce-table-wrap">
          <table className="ce-table">
            <thead>
              <tr>
                {columnas.map((c) => (
                  <th key={c.key} className={[c.tipo && 'ce-num', c.angosto && 'ce-col-angosta'].filter(Boolean).join(' ') || undefined}>{c.label}</th>
                ))}
                {acciones && <th className="ce-grid-acciones-th">Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f[rowKey]}>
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
                          aria-label={`Editar ítem ${f[rowKey]}`}
                          title={acciones.disabled ? acciones.disabledTitle : 'Editar'}
                          disabled={acciones.disabled}
                          onClick={() => acciones.onEditar?.(f)}
                        >
                          <LuPencil className="icon" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="ce-grid-btn ce-grid-btn-danger"
                          aria-label={`Eliminar ítem ${f[rowKey]}`}
                          title={acciones.disabled ? acciones.disabledTitle : 'Eliminar'}
                          disabled={acciones.disabled}
                          onClick={() => acciones.onEliminar?.(f)}
                        >
                          <LuTrash2 className="icon" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {pie && <div className="ce-grid-pie">{pie}</div>}
        </div>
      )}
    </section>
  );
}
