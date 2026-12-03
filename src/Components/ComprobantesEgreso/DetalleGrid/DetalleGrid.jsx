import { LuInbox } from 'react-icons/lu';
import './DetalleGrid.css';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

// Grilla de solo lectura de un detalle del comprobante. `columnas`:
// [{ key, label, tipo? ('money' | 'num'), fuerte?, render? }] — 'money' formatea el valor y
// alinea a la derecha; 'num' solo alinea; `render(fila)` reemplaza el contenido de la celda. Base de tabla en ../shared/shared.css.
export default function DetalleGrid({
  titulo, columnas, filas, vacio, rowKey = 'item',
}) {
  return (
    <section className="ce-grid" aria-label={titulo}>
      {titulo && <h4 className="ce-grid-title">{titulo}</h4>}

      {filas.length === 0 ? (
        <div className="ce-empty" role="status">
          <LuInbox className="icon" aria-hidden="true" />
          <p>{vacio}</p>
        </div>
      ) : (
        <div className="ce-table-wrap">
          <table className="ce-table">
            <thead>
              <tr>
                {columnas.map((c) => (
                  <th key={c.key} className={c.tipo ? 'ce-num' : undefined}>{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f[rowKey]}>
                  {columnas.map((c) => (
                    <td key={c.key} className={[c.tipo && 'ce-num', c.fuerte && 'ce-strong'].filter(Boolean).join(' ') || undefined}>
                      {c.render ? c.render(f) : c.tipo === 'money' ? formatMoneda(f[c.key]) : (f[c.key] === '' ? '—' : f[c.key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
