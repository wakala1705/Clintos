'use client';

import { useState } from 'react';
import './PasoServicios.css';
import { LuTriangleAlert } from 'react-icons/lu';
import Badge from '@/Components/Badge/Badge';
import SearchField from '@/Components/SearchField/SearchField';
import { moneda } from '@/hooks/Multiagendamiento/formato';
import { listarServicios } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { useCargaAsync } from '@/hooks/Multiagendamiento/useCargaAsync';
import { validarServicio } from '@/hooks/Multiagendamiento/validaciones';

export default function PasoServicios({ borrador, actualizar }) {
  const contratoId = borrador.contrato?.id ?? '';
  const especialidadId = borrador.especialidad?.id ?? '';
  const { datos } = useCargaAsync(() => listarServicios(contratoId, especialidadId), `sv-${contratoId}-${especialidadId}`);
  const [q, setQ] = useState('');
  const texto = q.trim().toLowerCase();
  const filas = (datos ?? []).filter((s) => !texto || s.nombre.toLowerCase().includes(texto) || s.codigo.toLowerCase().includes(texto));
  const noHabilitado = borrador.servicio && !validarServicio(borrador.servicio);

  return (
    <>
      <SearchField value={q} onChange={setQ} placeholder="Buscar por nombre o código" ariaLabel="Buscar servicio" className="mag-sv-buscar" />
      <div className="mag-table-wrap">
        <table className="mag-table" aria-label="Servicios contratados">
          <thead><tr><th style={{ width: 44 }} aria-label="Elegir" /><th style={{ width: 130 }}>Código</th><th>Servicio</th><th style={{ width: 110 }}>Duración</th><th className="mag-num" style={{ width: 130 }}>Tarifa</th></tr></thead>
          <tbody>
            {filas.map((s) => {
              const on = borrador.servicio?.codigo === s.codigo;
              const elegir = () => actualizar?.({ type: 'servicio', valor: s });
              return (
                <tr key={s.codigo} className={`mag-sel${on ? ' on' : ''}`} onClick={elegir}>
                  <td><input type="radio" className="mag-radio" name="servicio" checked={on} onChange={elegir} aria-label={`Elegir ${s.nombre}`} /></td>
                  <td className="mag-muted">{s.codigo}</td>
                  <td className="mag-strong">
                    {s.nombre}{' '}
                    {!s.multiagendamiento && <Badge tone="warn">No habilitado para multiagendamiento</Badge>}
                  </td>
                  <td>{s.duracionMin} min</td>
                  <td className="mag-num">{moneda(s.tarifa)}</td>
                </tr>
              );
            })}
            {datos && filas.length === 0 && (
              <tr><td colSpan={5} className="mag-muted">
                {texto ? <>Ningún servicio coincide con “{q}”.</> : 'El contrato no tiene servicios de esta especialidad.'}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
      {noHabilitado && (
        <div className="mag-banner warn" role="alert">
          <LuTriangleAlert className="icon" aria-hidden="true" />
          <div className="mag-banner-body">
            <span className="mag-banner-title">Servicio no habilitado para multiagendamiento</span>
            <span>“{borrador.servicio?.nombre}” solo se puede agendar de forma individual. Elige otro servicio para continuar.</span>
          </div>
        </div>
      )}
      <p className="mag-hint">Una programación admite un único servicio.</p>
    </>
  );
}
