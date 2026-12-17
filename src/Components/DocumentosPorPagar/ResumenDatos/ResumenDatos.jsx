import './ResumenDatos.css';

// Datos derivados de un catálogo (solo lectura): una franja compacta en vez de un
// input deshabilitado por dato. `datos` = [[etiqueta, valor], ...]; un valor vacío
// se muestra como "—". La usan el paso Emisor de Nuevo documento (datos tributarios
// del tercero) y el modal de ítem (datos del gasto y del tercero).
export default function ResumenDatos({ label, datos }) {
  return (
    <dl className="dpp-resumen" aria-label={label}>
      {datos.map(([k, v]) => (
        <div key={k} className="dpp-resumen-dato">
          <dt>{k}</dt>
          <dd>{v || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}
