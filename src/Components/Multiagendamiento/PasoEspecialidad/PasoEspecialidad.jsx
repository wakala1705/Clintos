'use client';

import { useState } from 'react';
import './PasoEspecialidad.css';
import Badge from '@/Components/Badge/Badge';
import SearchField from '@/Components/SearchField/SearchField';
import { listarEspecialidades } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { useCargaAsync } from '@/hooks/Multiagendamiento/useCargaAsync';

export default function PasoEspecialidad({ borrador, actualizar }) {
  const regimenId = borrador.regimen?.id ?? '';
  const { datos } = useCargaAsync(() => listarEspecialidades(regimenId), `esp-${regimenId}`);
  const [q, setQ] = useState('');
  const texto = q.trim().toLowerCase();
  const filas = (datos ?? []).filter((e) => !texto || e.nombre.toLowerCase().includes(texto) || e.codigo.toLowerCase().includes(texto));

  return (
    <>
      <SearchField value={q} onChange={setQ} placeholder="Buscar por nombre o identificador" ariaLabel="Buscar especialidad" className="mag-esp-buscar" />
      <div className="mag-table-wrap">
        <table className="mag-table" aria-label="Especialidades">
          <thead><tr><th style={{ width: 44 }} aria-label="Elegir" /><th style={{ width: 130 }}>ID</th><th>Especialidad</th><th className="mag-num" style={{ width: 200 }}>Profesionales disponibles</th></tr></thead>
          <tbody>
            {filas.map((e) => {
              const on = borrador.especialidad?.id === e.id;
              const elegir = () => actualizar?.({ type: 'especialidad', valor: { id: e.id, codigo: e.codigo, nombre: e.nombre } });
              return (
                <tr key={e.id} className={`mag-sel${on ? ' on' : ''}`} onClick={elegir}>
                  <td><input type="radio" className="mag-radio" name="especialidad" checked={on} onChange={elegir} aria-label={`Elegir ${e.nombre}`} /></td>
                  <td className="mag-muted">{e.codigo}</td>
                  <td className="mag-strong">{e.nombre}</td>
                  <td className="mag-num"><Badge tone={e.profesionales > 0 ? 'info' : 'neutral'}>{e.profesionales}</Badge></td>
                </tr>
              );
            })}
            {datos && filas.length === 0 && (<tr><td colSpan={4} className="mag-muted">Ninguna especialidad coincide con “{q}”.</td></tr>)}
          </tbody>
        </table>
      </div>
    </>
  );
}
