'use client';

import './ResumenProgramacion.css';
import { LuPencil } from 'react-icons/lu';
import Button from '@/Components/Button/Button';
import { fechaLabel } from '@/hooks/Multiagendamiento/fechasISO';
import { frecuenciaDe } from '@/hooks/Multiagendamiento/recurrencia';
import { moneda, textoDias, textoFrecuencia, textoHorario } from '@/hooks/Multiagendamiento/formato';

const NOMBRE_FRECUENCIA = { semanal: 'semanal', diaria: 'diaria', mensual: 'mensual' };

// .mag-ro / .mag-card / .mag-section-title se estilan en shared/shared.css.
function Grupo({ titulo, editar, onEditar, deshabilitado, children }) {
  return (
    <section className="mag-card mag-resumen-grupo">
      <header className="mag-resumen-grupo-h">
        <h3 className="mag-section-title">{titulo}</h3>
        {onEditar && (
          <Button size="sm" variant="outline" icon={LuPencil} disabled={deshabilitado} onClick={() => onEditar?.(editar)}>Editar</Button>
        )}
      </header>
      <dl className="mag-ro">{children}</dl>
    </section>
  );
}
const Par = ({ k, children }) => (<div><dt>{k}</dt><dd>{children}</dd></div>);

// Resumen de lo que se va a crear. Se usa en el paso Resumen y en la
// pantalla "Consultar programación" (sin `onEditar`, solo lectura).
// `deshabilitado` bloquea los "Editar" mientras se está creando.
export default function ResumenProgramacion({ borrador, onEditar, deshabilitado = false }) {
  const { paciente, regimen, especialidad, asignacion, contrato, servicio, recurrencia: r, informacion, disponibilidad } = borrador;
  const resumen = disponibilidad?.resumen;
  return (
    <div className="mag-resumen">
      <Grupo titulo="Información del paciente">
        <Par k="Nombre">{paciente?.nombre}</Par>
        <Par k="Documento">{paciente?.tipoDoc} {paciente?.documento}</Par>
      </Grupo>
      <Grupo titulo="Información de atención" editar="regimen" onEditar={onEditar} deshabilitado={deshabilitado}>
        <Par k="Régimen">{regimen?.nombre}</Par>
        <Par k="Especialidad">{especialidad?.nombre}</Par>
        <Par k="Profesional">{asignacion?.modo === 'fija' ? asignacion.profesional?.nombre : 'Asignación automática por disponibilidad'}</Par>
        <Par k="Contratación">{contrato?.numero} · {contrato?.nombre}</Par>
        <Par k="Servicio">{servicio?.codigo} · {servicio?.nombre}</Par>
        <Par k="Tarifa">{servicio ? moneda(servicio.tarifa) : ''}</Par>
      </Grupo>
      <Grupo titulo="Configuración de recurrencia" editar="recurrencia" onEditar={onEditar} deshabilitado={deshabilitado}>
        <Par k="Frecuencia">{textoFrecuencia(r)} ({NOMBRE_FRECUENCIA[frecuenciaDe(r)]})</Par>
        <Par k={frecuenciaDe(r) === 'mensual' ? 'Día del mes' : 'Días'}>{textoDias(r)}</Par>
        <Par k="Horarios">{textoHorario(r)}</Par>
        <Par k="Fecha inicial">{fechaLabel(r.inicio)}</Par>
        {r.fin.tipo === 'fecha'
          ? <Par k="Fecha final">{fechaLabel(r.fin.hasta)}</Par>
          : <Par k="Cantidad solicitada">{r.fin.n} {r.fin.n === 1 ? 'cita' : 'citas'}</Par>}
        <Par k="Finalidad · Teléfono">{informacion?.finalidad} · {informacion?.telefono}</Par>
      </Grupo>
      {resumen && (
        <Grupo titulo="Disponibilidad" editar="disponibilidad" onEditar={onEditar} deshabilitado={deshabilitado}>
          <Par k="Citas solicitadas">{resumen.solicitadas}</Par>
          <Par k="Citas disponibles">{resumen.disponibles}</Par>
          <Par k="Citas con conflictos">{resumen.conflictos}</Par>
          {resumen.conflictos > 0 && <Par k="Nota">Las fechas con conflicto no se crearán.</Par>}
        </Grupo>
      )}
    </div>
  );
}
