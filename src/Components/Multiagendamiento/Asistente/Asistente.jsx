'use client';

import { useState } from 'react';
import './Asistente.css';
import { LuLock, LuUserSearch } from 'react-icons/lu';
import { useMultiagendamiento } from '@/hooks/Multiagendamiento/useMultiagendamiento';
import { hoyISO } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { USUARIO_ACTUAL } from '@/hooks/Multiagendamiento/mockMultiagendamiento';
import { validarPermisos } from '@/hooks/Multiagendamiento/validaciones';
import BuscarPacienteModal from '../BuscarPacienteModal/BuscarPacienteModal';
import EstadoExcepcion from '../EstadoExcepcion/EstadoExcepcion';
import WizardShell from '../WizardShell/WizardShell';

export default function Asistente() {
  const a = useMultiagendamiento({ hoy: hoyISO() });
  const [usuario] = useState(USUARIO_ACTUAL);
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
        <div className="mag-card">{a.paso.titulo}</div>
      </WizardShell>
    </div>
  );
}
