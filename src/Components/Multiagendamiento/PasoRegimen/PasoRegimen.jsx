'use client';

import { useState } from 'react';
import './PasoRegimen.css';
import { LuChevronDown, LuChevronRight } from 'react-icons/lu';
import { listarRegimenes } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { useCargaAsync } from '@/hooks/Multiagendamiento/useCargaAsync';

export default function PasoRegimen({ borrador, actualizar }) {
  const { datos } = useCargaAsync(listarRegimenes, 'regimenes');
  const [abierto, setAbierto] = useState(null);
  const elegido = borrador.regimen?.id;

  return (
    <div className="mag-table-wrap">
      <table className="mag-table" aria-label="Regímenes">
        <thead><tr><th style={{ width: 44 }} aria-label="Elegir" /><th style={{ width: 160 }}>Código</th><th>Régimen</th><th style={{ width: 56 }} aria-label="Detalle" /></tr></thead>
        <tbody>
          {(datos ?? []).map((r) => (
            <RegimenFila
              key={r.id}
              r={r}
              seleccionado={elegido === r.id}
              abierto={abierto === r.id}
              onElegir={() => actualizar?.({ type: 'regimen', valor: { id: r.id, nombre: r.nombre } })}
              onAbrir={() => setAbierto((v) => (v === r.id ? null : r.id))}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RegimenFila({ r, seleccionado, abierto, onElegir, onAbrir }) {
  const Chev = abierto ? LuChevronDown : LuChevronRight;
  return (
    <>
      <tr className={`mag-sel${seleccionado ? ' on' : ''}`} onClick={onElegir}>
        <td><input type="radio" className="mag-radio" name="regimen" checked={seleccionado} onChange={onElegir} aria-label={`Elegir ${r.nombre}`} /></td>
        <td className="mag-muted">{r.id}</td>
        <td className="mag-strong">{r.nombre}</td>
        <td>
          <button
            type="button"
            className="mag-expand"
            aria-expanded={abierto}
            aria-label={`${abierto ? 'Ocultar' : 'Ver'} detalle de ${r.nombre}`}
            onClick={(e) => { e.stopPropagation(); onAbrir(); }}
          ><Chev className="icon" /></button>
        </td>
      </tr>
      {abierto && (
        <tr className="mag-detalle">
          <td />
          <td colSpan={3}>
            <dl className="mag-ro">
              {r.detalle.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
            </dl>
          </td>
        </tr>
      )}
    </>
  );
}
