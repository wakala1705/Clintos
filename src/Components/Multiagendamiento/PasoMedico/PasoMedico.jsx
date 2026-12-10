'use client';

import { useEffect, useState } from 'react';
import './PasoMedico.css';
import { LuUserX } from 'react-icons/lu';
import SearchField from '@/Components/SearchField/SearchField';
import { listarProfesionales } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { useCargaAsync } from '@/hooks/Multiagendamiento/useCargaAsync';
import EstadoExcepcion from '../EstadoExcepcion/EstadoExcepcion';
import ModalidadAsignacion from '../ModalidadAsignacion/ModalidadAsignacion';

export default function PasoMedico({ borrador, actualizar, config, irA }) {
  const especialidadId = borrador.especialidad?.id ?? '';
  const { datos, cargando } = useCargaAsync(() => listarProfesionales(especialidadId), `prof-${especialidadId}`);
  const [q, setQ] = useState('');

  const habilitadas = ['fija', 'automatica'].filter((m) => config?.asignacion?.[m]);
  const unica = habilitadas.length === 1 ? habilitadas[0] : null;
  const modo = borrador.asignacion?.modo ?? unica;

  const sinProfesionales = !cargando && datos?.length === 0;
  const listo = !cargando && Array.isArray(datos);

  useEffect(() => {
    // No fijar la modalidad antes de cargar ni si no hay profesionales (el estado vacío debe bloquear Continuar).
    if (listo && !sinProfesionales && unica && borrador.asignacion?.modo !== unica) {
      actualizar?.({ type: 'asignacion', valor: { modo: unica, profesional: null } });
    }
  }, [listo, sinProfesionales, unica, borrador.asignacion?.modo, actualizar]);

  if (sinProfesionales) {
    return (
      <EstadoExcepcion
        icono={LuUserX}
        tono="warn"
        titulo="Sin profesionales disponibles"
        acciones={[{ label: 'Cambiar especialidad', variant: 'outline', onClick: () => irA?.(1) }]}
      >
        {borrador.especialidad?.nombre} no tiene profesionales disponibles en esta sede. Elige otra especialidad para continuar.
      </EstadoExcepcion>
    );
  }

  const texto = q.trim().toLowerCase();
  const filas = (datos ?? []).filter((p) => !texto || p.nombre.toLowerCase().includes(texto) || p.codigo.toLowerCase().includes(texto));

  return (
    <>
      <ModalidadAsignacion
        config={config}
        valor={modo}
        onChange={(m) => actualizar?.({ type: 'asignacion', valor: { modo: m, profesional: m === 'fija' ? (borrador.asignacion?.profesional ?? null) : null } })}
      />

      {modo === 'automatica' && (
        <div className="mag-banner info" role="note">
          <div className="mag-banner-body">
            <span className="mag-banner-title">El profesional se asigna por fecha</span>
            <span>
              Se elegirá entre {(datos ?? []).map((p) => p.nombre).join(', ')} según su disponibilidad en cada fecha, respetando especialidad, sede y servicio.
              La asignación definitiva se muestra en el resultado de disponibilidad.
            </span>
          </div>
        </div>
      )}

      {modo === 'fija' && (
        <>
          <SearchField value={q} onChange={setQ} placeholder="Buscar por nombre o identificador" ariaLabel="Buscar profesional" className="mag-med-buscar" />
          <div className="mag-table-wrap">
            <table className="mag-table" aria-label="Profesionales">
              <thead><tr><th style={{ width: 44 }} aria-label="Elegir" /><th style={{ width: 120 }}>ID</th><th>Profesional</th><th>Especialidad</th><th>Disponibilidad referencial</th></tr></thead>
              <tbody>
                {filas.map((p) => {
                  const on = borrador.asignacion?.profesional?.id === p.id;
                  const elegir = () => {
                    if (on && borrador.asignacion?.modo === 'fija') return;
                    actualizar?.({ type: 'asignacion', valor: { modo: 'fija', profesional: { id: p.id, nombre: p.nombre } } });
                  };
                  return (
                    <tr key={p.id} className={`mag-sel${on ? ' on' : ''}`} onClick={elegir}>
                      <td><input type="radio" className="mag-radio" name="profesional" checked={on} onChange={elegir} aria-label={`Elegir ${p.nombre}`} /></td>
                      <td className="mag-muted">{p.codigo}</td>
                      <td className="mag-strong">{p.nombre}</td>
                      <td>{borrador.especialidad?.nombre}</td>
                      <td className="mag-muted">{p.disponibilidad}</td>
                    </tr>
                  );
                })}
                {datos && filas.length === 0 && (<tr><td colSpan={5} className="mag-muted">Ningún profesional coincide con “{q}”.</td></tr>)}
              </tbody>
            </table>
          </div>
          <p className="mag-hint">La disponibilidad es referencial: en este paso no se elige fecha ni hora.</p>
        </>
      )}
    </>
  );
}
