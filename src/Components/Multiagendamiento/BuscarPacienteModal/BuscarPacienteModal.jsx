'use client';

import { useEffect, useRef, useState } from 'react';
import './BuscarPacienteModal.css';
import { LuChevronLeft, LuChevronRight, LuSearchX, LuUserX } from 'react-icons/lu';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import SearchField from '@/Components/SearchField/SearchField';
import EstadoExcepcion from '../EstadoExcepcion/EstadoExcepcion';
import { buscarPacientes } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { useCargaAsync } from '@/hooks/Multiagendamiento/useCargaAsync';
import { validarPaciente } from '@/hooks/Multiagendamiento/validaciones';

const POR_PAGINA = 6;

const FOCUSABLES = 'button:not([disabled]), input:not([disabled]), [href], select:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Búsqueda del paciente por documento o nombre. Maneja los estados
// "paciente no encontrado" y "paciente inactivo" con una acción cada uno.
export default function BuscarPacienteModal({ onSeleccionar, onCerrar }) {
  const [query, setQuery] = useState('');
  const [inactivo, setInactivo] = useState(null);
  const [pagina, setPagina] = useState(1);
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

  const lista = pacientes ?? [];
  const totalPaginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = lista.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

  function cambiarQuery(v) {
    setQuery(v);
    setPagina(1);
  }

  function elegir(p) {
    const v = validarPaciente(p);
    if (v.ok) onSeleccionar?.(p);
    else setInactivo(p);
  }

  return (
    <div className="ps-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onCerrar?.(); }}>
      <div ref={dialogRef} className="ps-modal" role="dialog" aria-modal="true" aria-labelledby="mag-buscar-titulo">
        <ModalHeader title="Buscar afiliado" titleId="mag-buscar-titulo" onClose={onCerrar} closeLabel="Cerrar búsqueda" />
        {inactivo ? (
          <div className="ps-estado">
            <EstadoExcepcion
              icono={LuUserX}
              tono="warn"
              titulo="Paciente inactivo"
              acciones={[{ label: 'Elegir otro paciente', variant: 'outline', onClick: () => setInactivo(null) }]}
            >
              {inactivo?.nombre} está inactivo en el sistema y no se le pueden programar citas. Actualiza su estado de afiliación o elige otro paciente.
            </EstadoExcepcion>
          </div>
        ) : (
          <div className="ps-table-wrap">
            <div className="ps-search-row">
              <SearchField
                value={query}
                onChange={cambiarQuery}
                placeholder="Buscar por número de documento o nombre"
                ariaLabel="Buscar paciente"
                className="ps-search-field"
                autoFocus
              />
            </div>
            {!cargando && lista.length === 0 ? (
              <div className="ps-estado">
                <EstadoExcepcion
                  icono={LuSearchX}
                  titulo="Paciente no encontrado"
                  acciones={[{ label: 'Limpiar búsqueda', variant: 'outline', onClick: () => cambiarQuery('') }]}
                >
                  No hay afiliados que coincidan con “{query}”. Revisa el documento o prueba con el nombre.
                </EstadoExcepcion>
              </div>
            ) : (
              <>
                <div className="ps-table-card">
                  <div className="ps-table-scroll">
                    <table>
                      <thead><tr>
                        <th scope="col" style={{ width: '150px' }}>Documento</th>
                        <th scope="col">Paciente</th>
                        <th scope="col" style={{ width: '110px' }}>Sexo</th>
                        <th scope="col" style={{ width: '220px' }}>Aseguradora</th>
                        <th scope="col" style={{ width: '120px' }}>Estado</th>
                        <th scope="col" style={{ width: '130px' }}><span className="ps-sr">Acción</span></th>
                      </tr></thead>
                      <tbody>
                        {cargando && (
                          <tr><td colSpan={6} role="status">Buscando…</td></tr>
                        )}
                        {visibles.map((p) => (
                          <tr key={p.id}>
                            <td>{p.tipoDoc} {p.documento}</td>
                            <td className="ps-pname">{p.nombre}</td>
                            <td>{p.sexo}</td>
                            <td>{p.aseguradora}</td>
                            <td><Badge dot tone={p.estado === 'activo' ? 'success' : 'neutral'}>{p.estado === 'activo' ? 'Activo' : 'Inactivo'}</Badge></td>
                            <td><Button size="sm" variant="outline" onClick={() => elegir(p)}>Seleccionar</Button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div className="ps-table-footer">
                  <span className="ps-pagination-label">
                    Mostrando <b>{visibles.length}</b> de <b>{lista.length}</b> {lista.length === 1 ? 'paciente' : 'pacientes'}
                  </span>
                  <div className="ps-pagination-controls">
                    <button type="button" className="icon-btn-circle" aria-label="Página anterior" disabled={paginaActual <= 1} onClick={() => setPagina(paginaActual - 1)}>
                      <LuChevronLeft className="icon" />
                    </button>
                    <span className="ps-pagination-page">Página {paginaActual} de {totalPaginas}</span>
                    <button type="button" className="icon-btn-circle" aria-label="Página siguiente" disabled={paginaActual >= totalPaginas} onClick={() => setPagina(paginaActual + 1)}>
                      <LuChevronRight className="icon" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
