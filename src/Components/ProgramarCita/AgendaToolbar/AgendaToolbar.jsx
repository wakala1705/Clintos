'use client';

import './AgendaToolbar.css';
import { DOCTORS, SPECIALTIES } from '@/hooks/ProgramarCita/agendaMockData';
import { LuChevronLeft, LuChevronRight, LuChevronDown } from 'react-icons/lu';
import SelectorModal from '@/Components/ProgramarCita/SelectorModal/SelectorModal';

// Picker de especialidad/médico: dos botones (no <select> nativos) que abren
// un modal de selección (SelectorModal) — el de médico siempre queda
// acotado a los médicos de la especialidad elegida (ver
// doctoresDeEspecialidad más abajo y handleChangeEspecialidad en
// ProgramarCita.jsx, que resincroniza el médico cuando cambia la especialidad).
// La fecha visible (dateLabel/onPrevDate/onNextDate) vive en ProgramarCita.jsx
// — este componente no sabe qué día es "hoy" ni cómo avanzar/retroceder, solo
// pinta la etiqueta y dispara los callbacks (ver `viewDate` en ProgramarCita).
//
// Qué selector está abierto (`selectorAbierto`: 'especialidad' | 'medico' |
// null) lo controla ProgramarCita.jsx, para que el estado vacío de la agenda
// abra el mismo selector que esta barra. La cadena especialidad → médico
// (abrir el selector de médico al confirmar una especialidad) también vive
// allá, en handleChangeEspecialidad.
export default function AgendaToolbar({
  vista, onChangeVista,
  rango,
  doctorId, onChangeDoctorId,
  especialidadId, onChangeEspecialidadId,
  dateLabel, onPrevDate, onNextDate,
  selectorAbierto, onAbrirSelector, onCerrarSelector,
}) {
  const esDia = vista === 'medico' && rango === 'dia';

  const especialidadActual = SPECIALTIES.find((s) => s.id === especialidadId);
  const doctorActual = DOCTORS.find((d) => d.id === doctorId);
  const doctoresDeEspecialidad = DOCTORS.filter((d) => d.especialidadId === especialidadId);

  return (
    <div className="pc-toolbar">
      <div className="pc-date-nav">
        <button type="button" className="pc-nav-btn" aria-label={esDia ? 'Día anterior' : 'Semana anterior'} onClick={onPrevDate}>
          <LuChevronLeft className="icon" />
        </button>
        <span className="pc-date-label">{dateLabel}</span>
        <button type="button" className="pc-nav-btn" aria-label={esDia ? 'Día siguiente' : 'Semana siguiente'} onClick={onNextDate}>
          <LuChevronRight className="icon" />
        </button>
      </div>

      <div className="pc-toolbar-selectors">
        <div className="pc-select-wrap">
          <label id="pc-especialidad-label">Especialidad</label>
          <button
            type="button"
            className={`pc-picker-trigger${especialidadActual ? '' : ' placeholder'}`}
            aria-labelledby="pc-especialidad-label"
            onClick={() => onAbrirSelector('especialidad')}
          >
            <span>{especialidadActual?.nombre ?? 'Seleccionar'}</span>
            <LuChevronDown className="icon chev" aria-hidden="true" />
          </button>
        </div>

        {vista === 'medico' && (
          <div className="pc-select-wrap">
            <label id="pc-medico-label">Médico</label>
            <button
              type="button"
              className={`pc-picker-trigger${doctorActual ? '' : ' placeholder'}`}
              aria-labelledby="pc-medico-label"
              disabled={!especialidadId}
              title={!especialidadId ? 'Elegí primero una especialidad' : undefined}
              onClick={() => onAbrirSelector('medico')}
            >
              <span>{doctorActual?.nombre ?? 'Seleccionar'}</span>
              <LuChevronDown className="icon chev" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div className="pc-view-switch">
        <button
          type="button"
          className={vista === 'medico' ? 'active' : ''}
          onClick={() => onChangeVista('medico')}
        >
          Por médico
        </button>
        <button
          type="button"
          className={vista === 'especialidad' ? 'active' : ''}
          onClick={() => onChangeVista('especialidad')}
        >
          Por especialidad
        </button>
      </div>

      {selectorAbierto === 'especialidad' && (
        <SelectorModal
          title="Seleccionar especialidad"
          searchPlaceholder="Buscar por nombre o ID..."
          idHeader="ID"
          nameHeader="Especialidad"
          countHeader="Cantidad de médicos"
          items={SPECIALTIES.map((s) => ({
            id: s.id,
            codigo: s.codigo,
            label: s.nombre,
            count: DOCTORS.filter((d) => d.especialidadId === s.id).length,
          }))}
          selectedId={especialidadId}
          onSelect={onChangeEspecialidadId}
          onClose={() => onCerrarSelector('especialidad')}
        />
      )}
      {selectorAbierto === 'medico' && (
        <SelectorModal
          title="Seleccionar médico"
          searchPlaceholder="Buscar por nombre o ID..."
          idHeader="ID médico"
          nameHeader="Nombre médico"
          countHeader="Citas disponibles"
          items={doctoresDeEspecialidad.map((d) => ({
            id: d.id, codigo: d.codigo, label: d.nombre, count: d.citasDisponibles,
          }))}
          selectedId={doctorId}
          onSelect={onChangeDoctorId}
          onClose={() => onCerrarSelector('medico')}
        />
      )}
    </div>
  );
}
