'use client';

import { useState } from 'react';
import './Asistente.css';
import { LuLock, LuUserSearch } from 'react-icons/lu';
import { useMultiagendamiento } from '@/hooks/Multiagendamiento/useMultiagendamiento';
import { hoyISO } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { CONFIG_INSTITUCIONAL_INICIAL, USUARIO_ACTUAL } from '@/hooks/Multiagendamiento/mockMultiagendamiento';
import { validarPermisos } from '@/hooks/Multiagendamiento/validaciones';
import BuscarPacienteModal from '../BuscarPacienteModal/BuscarPacienteModal';
import EstadoExcepcion from '../EstadoExcepcion/EstadoExcepcion';
import WizardShell from '../WizardShell/WizardShell';
import PasoContratacion from '../PasoContratacion/PasoContratacion';
import PasoEspecialidad from '../PasoEspecialidad/PasoEspecialidad';
import PasoMedico from '../PasoMedico/PasoMedico';
import PasoRegimen from '../PasoRegimen/PasoRegimen';
import PasoServicios from '../PasoServicios/PasoServicios';
import PasoRecurrencia from '../PasoRecurrencia/PasoRecurrencia';
import PasoDisponibilidad from '../PasoDisponibilidad/PasoDisponibilidad';
import PasoInformacion from '../PasoInformacion/PasoInformacion';

function contenidoPaso(a, config) {
  const props = { borrador: a.borrador, actualizar: a.actualizar, irA: a.irA, config };
  switch (a.paso.id) {
    case 'regimen': return <PasoRegimen {...props} />;
    case 'especialidad': return <PasoEspecialidad {...props} />;
    case 'medico': return <PasoMedico {...props} />;
    case 'contratacion': return <PasoContratacion {...props} />;
    case 'servicios': return <PasoServicios {...props} />;
    case 'recurrencia': return <PasoRecurrencia {...props} hoy={hoyISO()} />;
    case 'disponibilidad': return <PasoDisponibilidad {...props} />;
    case 'informacion': return <PasoInformacion {...props} />;
    default: return <div className="mag-card">{a.paso.titulo}</div>;
  }
}

export default function Asistente() {
  const a = useMultiagendamiento({ hoy: hoyISO() });
  const [usuario] = useState(USUARIO_ACTUAL);
  const [config] = useState(CONFIG_INSTITUCIONAL_INICIAL);
  const [buscando, setBuscando] = useState(true);

  if (!validarPermisos(usuario)) {
    return (
      <div className="mag-card mag-asistente-estado">
        <EstadoExcepcion icono={LuLock} tono="danger" titulo="Sin permisos para multiagendar" acciones={[{ label: 'Volver a Programar cita', variant: 'outline', onClick: () => { window.location.assign('/programar-cita'); } }]}>
          Tu rol no tiene habilitado el multiagendamiento. Solicita el permiso al administrador de la agenda.
        </EstadoExcepcion>
      </div>
    );
  }

  if (!a.borrador?.paciente) {
    return (
      <div className="mag-card mag-asistente-estado">
        <EstadoExcepcion
          icono={LuUserSearch}
          tono="neutral"
          role="status"
          titulo="Selecciona un paciente para comenzar"
          acciones={[{ label: 'Buscar paciente', onClick: () => setBuscando(true) }]}
        >
          El multiagendamiento programa varias citas de un mismo paciente a partir de una recurrencia.
        </EstadoExcepcion>
        {buscando && (
          <BuscarPacienteModal
            onSeleccionar={(p) => { a.actualizar({ type: 'paciente', valor: p }); setBuscando(false); }}
            onCerrar={() => setBuscando(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="mag-asistente">
      <WizardShell
        paciente={a.borrador.paciente}
        pasoIdx={a.pasoIdx}
        alcanzable={a.alcanzable}
        onIrA={a.irA}
        aviso={a.aviso}
        onCerrarAviso={a.cerrarAviso}
        footer={{ onAtras: a.atras, onContinuar: a.continuar, puede: a.puede }}
      >
        {contenidoPaso(a, config)}
      </WizardShell>
    </div>
  );
}
