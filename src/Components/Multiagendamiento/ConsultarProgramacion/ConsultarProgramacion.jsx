'use client';

import { useState } from 'react';
import './ConsultarProgramacion.css';
import { LuCalendarSearch } from 'react-icons/lu';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import Tabs from '@/Components/Tabs/Tabs';
import { MOTIVOS } from '@/hooks/Multiagendamiento/disponibilidad';
import { fechaHoraLabel, fechaLabel } from '@/hooks/Multiagendamiento/fechasISO';
import { listarCitasDeProgramacion, obtenerProgramacion } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { useCargaAsync } from '@/hooks/Multiagendamiento/useCargaAsync';
import EstadoExcepcion from '../EstadoExcepcion/EstadoExcepcion';

// Consulta de una programación creada (?programacion=<id>): datos, citas y fechas omitidas.
export default function ConsultarProgramacion({ id, onVolverAsistente, onVolverAgenda }) {
  const { datos: prog, cargando } = useCargaAsync(() => obtenerProgramacion(id), `prog-${id}`);
  const { datos: citas } = useCargaAsync(() => listarCitasDeProgramacion(id), `citas-${id}`);
  const [tab, setTab] = useState('citas');

  if (cargando) return <div className="mag-card" role="status">Cargando programación…</div>;
  if (!prog) {
    return (
      <div className="mag-card mag-asistente-estado">
        <EstadoExcepcion icono={LuCalendarSearch} titulo="Programación no encontrada" acciones={[{ label: 'Volver al asistente', onClick: onVolverAsistente }]}>
          No hay una programación con el identificador {id}. Las programaciones del prototipo se conservan solo durante la sesión del navegador.
        </EstadoExcepcion>
      </div>
    );
  }

  const tabs = [{ value: 'citas', label: 'Citas creadas', count: prog.creadas }];
  if (prog.omitidas > 0) tabs.push({ value: 'omitidas', label: 'Fechas omitidas', count: prog.omitidas });
  const tabActiva = tab === 'omitidas' && prog.omitidas > 0 ? 'omitidas' : 'citas';
  const profesional = prog.asignacion?.modo === 'fija' ? prog.asignacion.profesional?.nombre : 'Asignación automática';

  return (
    <div className="mag-card mag-consulta">
      <header className="mag-consulta-h">
        <div>
          <h2 className="mag-main-titulo">Programación {prog.id}</h2>
          <p className="mag-main-sub">Creada el {fechaLabel(prog.creadoEn)}</p>
        </div>
        <Badge dot tone={prog.omitidas === 0 ? 'success' : 'warn'}>{prog.omitidas === 0 ? 'Completa' : 'Parcial'}</Badge>
      </header>
      <dl className="mag-ro">
        <div><dt>Paciente</dt><dd>{prog.paciente?.nombre}</dd></div>
        <div><dt>Documento</dt><dd>{prog.paciente?.documento}</dd></div>
        <div><dt>Servicio</dt><dd>{prog.servicio?.codigo} · {prog.servicio?.nombre}</dd></div>
        <div><dt>Profesional</dt><dd>{profesional}</dd></div>
        <div><dt>Solicitadas</dt><dd>{prog.solicitadas}</dd></div>
        <div><dt>Creadas · omitidas</dt><dd>{prog.creadas} · {prog.omitidas}</dd></div>
      </dl>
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
      <div className="mag-estado-acciones">
        <Button onClick={onVolverAsistente}>Nueva programación</Button>
        <Button variant="outline" onClick={onVolverAgenda}>Volver a Programar cita</Button>
      </div>
    </div>
  );
}
