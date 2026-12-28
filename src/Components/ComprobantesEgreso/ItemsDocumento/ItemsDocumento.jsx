import './ItemsDocumento.css';
import { AREAS_FUNCIONALES_CATALOGO } from '@/hooks/AreaFuncional/areaFuncional';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

const nombreCentroCosto = (id) => {
  const a = AREAS_FUNCIONALES_CATALOGO.find((x) => x.id === id);
  return a ? `${a.id} - ${a.descripcion}` : (id || '—');
};

// Impuestos con su signo, como en los ítems de una factura: + IVA, − retenciones y descuento.
function Impuestos({ iva, deducciones }) {
  if (!iva && !deducciones) return <span className="ce-sub">Sin impuestos</span>;
  return (
    <div className="ce-cell-2 ce-cell-end">
      {iva > 0 && <span>+ {formatMoneda(iva)}</span>}
      {deducciones > 0 && <span>− {formatMoneda(deducciones)}</span>}
    </div>
  );
}

// Fila desplegada de un documento por pagar: los ítems de su factura (`itemsDeDocumento`), de solo
// lectura (se editan en la factura). Sin `neto` (documento que no está en el catálogo) solo se
// conoce el valor de cada ítem: las columnas de centro de costo e impuestos no se muestran.
export default function ItemsDocumento({ documento, items }) {
  const completo = items.some((it) => it.neto != null);
  return (
    <div className="ce-doc-items">
      <table aria-label={`Ítems del documento ${documento}`}>
        <thead>
          <tr>
            <th>Gasto o servicio</th>
            {completo && <th>Centro de costo</th>}
            {completo && <th className="ce-num">Valor neto</th>}
            {completo && <th className="ce-num">Impuestos y deducciones</th>}
            <th className="ce-num">{completo ? 'Total a pagar' : 'Valor'}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.item}>
              <td>
                <div className="ce-cell-2">
                  <span className="ce-main">{it.gasto}</span>
                  <span className="ce-sub">
                    {[it.detalle !== it.gasto && it.detalle, `Código: ${it.codGasto}`].filter(Boolean).join(' · ')}
                  </span>
                </div>
              </td>
              {completo && <td>{nombreCentroCosto(it.cCosto)}</td>}
              {completo && <td className="ce-num">{formatMoneda(it.neto)}</td>}
              {completo && <td className="ce-num"><Impuestos iva={it.iva} deducciones={it.deducciones} /></td>}
              <td className="ce-num ce-main">{formatMoneda(it.total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
