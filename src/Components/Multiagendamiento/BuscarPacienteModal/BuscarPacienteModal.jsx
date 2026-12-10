'use client';

import { useEffect, useRef, useState } from 'react';
import './BuscarPacienteModal.css';
import { LuSearchX, LuUserX } from 'react-icons/lu';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import SearchField from '@/Components/SearchField/SearchField';
import EstadoExcepcion from '../EstadoExcepcion/EstadoExcepcion';
import { buscarPacientes } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { useCargaAsync } from '@/hooks/Multiagendamiento/useCargaAsync';
import { validarPaciente } from '@/hooks/Multiagendamiento/validaciones';

const FOCUSABLES = 'button:not([disabled]), input:not([disabled]), [href], select:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Búsqueda del paciente por documento o nombre. Maneja los estados
// "paciente no encontrado" y "paciente inactivo" con una acción cada uno.
export default function BuscarPacienteModal({ onSeleccionar, onCerrar }) {
  const [query, setQuery] = useState('');
  const [inactivo, setInactivo] = useState(null);
  const { datos: pacientes, cargando } = useCargaAsync(() => buscarPacientes(query), query);

  const dialogRef = useRef(null);
  // Quien tenía el foco al abrir (el botón que abrió el modal), para devolvérselo al cerrar.
  const [opener] = useState(() => (typeof document === 'undefined' ? null : document.activeElement));
  const cerrarRef = useRef(onCerrar);
  useEffect(() => { cerrarRef.current = onCerrar; });

  // Escape cierra, Tab queda contenido en el diálogo y al cerrar el foco vuelve a quien lo abrió.
  useEffect(() => {
    if (!dialogRef.current?.contains(document.activeElement)) dialogRef.current?.querySelector('input')?.focus();
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        cerrarRef.current?.();
        return;
      }
      if (e.key !== 'Tab') return;
      const nodos = dialogRef.current?.querySelectorAll(FOCUSABLES);
      const foco = Array.from(nodos ?? []).filter((n) => n.offsetParent !== null);
      if (foco.length === 0) { e.preventDefault(); return; }
      const primero = foco[0];
      const ultimo = foco[foco.length - 1];
      const activo = document.activeElement;
      const dentro = dialogRef.current?.contains(activo);
      if (e.shiftKey && (activo === primero || !dentro)) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && (activo === ultimo || !dentro)) { e.preventDefault(); primero.focus(); }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (opener?.isConnected) opener.focus?.();
    };
  }, [opener]);

  function elegir(p) {
    const v = validarPaciente(p);
    if (v.ok) onSeleccionar?.(p);
    else setInactivo(p);
  }

  return (
    <div className="mag-modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onCerrar?.(); }}>
      <div ref={dialogRef} className="mag-modal" role="dialog" aria-modal="true" aria-labelledby="mag-buscar-titulo">
        <ModalHeader title="Buscar afiliado" titleId="mag-buscar-titulo" onClose={onCerrar} closeLabel="Cerrar búsqueda" />
        <div className="mag-modal-body">
          {inactivo ? (
            <EstadoExcepcion
              icono={LuUserX}
              tono="warn"
              titulo="Paciente inactivo"
              acciones={[{ label: 'Elegir otro paciente', variant: 'outline', onClick: () => setInactivo(null) }]}
            >
              {inactivo?.nombre} está inactivo en el sistema y no se le pueden programar citas. Actualiza su estado de afiliación o elige otro paciente.
            </EstadoExcepcion>
          ) : (
            <>
              <SearchField
                value={query}
                onChange={setQuery}
                placeholder="Buscar por número de documento o nombre"
                ariaLabel="Buscar paciente"
                className="mag-buscar-campo"
                autoFocus
              />
              {!cargando && pacientes?.length === 0 ? (
                <EstadoExcepcion
                  icono={LuSearchX}
                  titulo="Paciente no encontrado"
                  acciones={[{ label: 'Limpiar búsqueda', variant: 'outline', onClick: () => setQuery('') }]}
                >
                  No hay afiliados que coincidan con “{query}”. Revisa el documento o prueba con el nombre.
                </EstadoExcepcion>
              ) : (
                <div className="mag-table-wrap">
                  <table className="mag-table">
                    <thead><tr><th>Documento</th><th>Paciente</th><th>Sexo</th><th>Aseguradora</th><th>Estado</th><th aria-label="Acción" /></tr></thead>
                    <tbody>
                      {cargando && (
                        <tr><td colSpan={6} role="status">Buscando…</td></tr>
                      )}
                      {(pacientes ?? []).map((p) => (
                        <tr key={p.id}>
                          <td>{p.tipoDoc} {p.documento}</td>
                          <td className="mag-strong">{p.nombre}</td>
                          <td>{p.sexo}</td>
                          <td>{p.aseguradora}</td>
                          <td><Badge dot tone={p.estado === 'activo' ? 'success' : 'neutral'}>{p.estado === 'activo' ? 'Activo' : 'Inactivo'}</Badge></td>
                          <td><Button size="sm" variant="outline" onClick={() => elegir(p)}>Seleccionar</Button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
