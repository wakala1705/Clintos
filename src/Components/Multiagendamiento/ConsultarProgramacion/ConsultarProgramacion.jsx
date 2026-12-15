'use client';

import { useEffect, useRef, useState } from 'react';
import './ConsultarProgramacion.css';
import { LuCalendarDays, LuCalendarSearch } from 'react-icons/lu';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import Tabs from '@/Components/Tabs/Tabs';
import { MOTIVOS } from '@/hooks/Multiagendamiento/disponibilidad';
import { fechaHoraLabel, fechaLabel } from '@/hooks/Multiagendamiento/fechasISO';
import { listarCitasDeProgramacion, obtenerProgramacion } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { useCargaAsync } from '@/hooks/Multiagendamiento/useCargaAsync';
import EstadoExcepcion from '../EstadoExcepcion/EstadoExcepcion';

// Consulta de una programación creada, en modal sobre Programar cita
// (/programar-cita?programacion=<id>, sobrevive a F5): datos, citas y fechas
// omitidas. El andamiaje .pc-modal* está en ProgramarCita/shared/shared.css.
export default function ConsultarProgramacion({ id, onCerrar, onNueva, onVerEnAgenda }) {
  const { datos: prog, cargando } = useCargaAsync(() => obtenerProgramacion(id), `prog-${id}`);
  const { datos: citas } = useCargaAsync(() => listarCitasDeProgramacion(id), `citas-${id}`);
  const [tab, setTab] = useState('citas');
  const cerrarRef = useRef(onCerrar);
  useEffect(() => { cerrarRef.current = onCerrar; });

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape' && !e.defaultPrevented) cerrarRef.current?.();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  let cuerpo;
  if (cargando) {
    cuerpo = <p className="mag-hint" role="status">Cargando programación…</p>;
  } else if (!prog) {
    cuerpo = (
      <EstadoExcepcion icono={LuCalendarSearch} titulo="Programación no encontrada">
        No hay una programación con el identificador {id}. Las programaciones del prototipo se conservan solo durante la sesión del navegador.
      </EstadoExcepcion>
    );
  } else {
    const tabs = [{ value: 'citas', label: 'Citas creadas', count: prog.creadas }];
    if (prog.omitidas > 0) tabs.push({ value: 'omitidas', label: 'Fechas omitidas', count: prog.omitidas });
    const tabActiva = tab === 'omitidas' && prog.omitidas > 0 ? 'omitidas' : 'citas';
    const profesional = prog.asignacion?.modo === 'fija' ? prog.asignacion.profesional?.nombre : 'Asignación automática';
    cuerpo = (
      <>
        <dl className="mag-ro">
          <div><dt>Paciente</dt><dd>{prog.paciente?.nombre}</dd></div>
          <div><dt>Documento</dt><dd>{prog.paciente?.documento}</dd></div>
          <div><dt>Servicio</dt><dd>{prog.servicio?.codigo} · {prog.servicio?.nombre}</dd></div>
          <div><dt>Profesional</dt><dd>{profesional}</dd></div>
          <div><dt>Solicitadas</dt><dd>{prog.solicitadas}</dd></div>
          <div><dt>Creadas · omitidas</dt><dd>{prog.creadas} · {prog.omitidas}</dd></div>
        </dl>
        <div>
          <Tabs tabs={tabs} value={tabActiva} onChange={setTab} ariaLabel="Detalle de la programación" />
          <div role="tabpanel" className="mag-table-wrap mag-consulta-tabla">
            {tabActiva === 'citas' ? (
              <table className="mag-table" aria-label="Citas creadas">
                <thead><tr><th>ID cita</th><th>Fecha y hora</th><th>Profesional</th><th>Servicio</th><th>Estado</th></tr></thead>
                <tbody>
                  {(citas ?? []).map((c) => (
                    <tr key={c.id}>
                      <td className="mag-muted">{c.id}</td>
                      <td>{fechaHoraLabel(c.fecha, c.hora)}</td>
                      <td>{c.profesionalNombre}</td>
                      <td>{c.servicioNombre}</td>
                      <td><Badge dot tone="success">{c.estado}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="mag-table" aria-label="Fechas omitidas">
                <thead><tr><th>Fecha</th><th>Hora</th><th>Motivo</th></tr></thead>
                <tbody>
                  {(prog.conflictos ?? []).map((c) => (<tr key={`${c.fecha}-${c.hora}`}><td>{fechaLabel(c.fecha)}</td><td>{c.hora}</td><td>{MOTIVOS[c.motivo]}</td></tr>))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="pc-modal-overlay open" onMouseDown={(e) => { if (e.target === e.currentTarget) onCerrar?.(); }}>
      <div className="pc-modal mag-consulta-modal" role="dialog" aria-modal="true" aria-labelledby="mag-consulta-titulo">
        <ModalHeader
          title={`Programación ${id}`}
          titleId="mag-consulta-titulo"
          subtitle={prog ? `Creada el ${fechaLabel(prog.creadoEn)}` : undefined}
          trailing={prog ? <Badge dot tone={prog.omitidas === 0 ? 'success' : 'warn'}>{prog.omitidas === 0 ? 'Completa' : 'Parcial'}</Badge> : undefined}
          onClose={onCerrar}
          closeLabel="Cerrar consulta"
          autoFocusClose
        />
        <div className="pc-modal-body">{cuerpo}</div>
        <div className="pc-modal-footer">
          {prog?.creadas > 0 && (
            <Button variant="outline" icon={LuCalendarDays} onClick={() => onVerEnAgenda?.(id)}>Ver en agenda</Button>
          )}
          <Button variant="outline" onClick={onNueva}>Nueva programación</Button>
          <Button onClick={onCerrar}>Cerrar</Button>
        </div>
      </div>
    </div>
  );
}
