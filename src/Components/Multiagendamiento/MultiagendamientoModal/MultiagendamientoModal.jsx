'use client';

import { useState } from 'react';
import './MultiagendamientoModal.css';
import {
  LuCalendarCheck, LuCheck, LuChevronLeft, LuClipboardCheck, LuIdCard, LuInfo, LuLock, LuRepeat, LuX,
} from 'react-icons/lu';
import Button from '@/Components/Button/Button';
import WizardModal from '@/Components/WizardModal/WizardModal';
import { useMultiagendamiento } from '@/hooks/Multiagendamiento/useMultiagendamiento';
import { borrarProgramaciones, hoyISO } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { CONFIG_INSTITUCIONAL_INICIAL, ESCENARIOS, USUARIO_ACTUAL } from '@/hooks/Multiagendamiento/mockMultiagendamiento';
import { BLOQUES, PASOS } from '@/hooks/Multiagendamiento/pasos';
import { validarPermisos } from '@/hooks/Multiagendamiento/validaciones';
import PantallaResultado from '../PantallaResultado/PantallaResultado';
import EstadoExcepcion from '../EstadoExcepcion/EstadoExcepcion';
import PasoContratacion from '../PasoContratacion/PasoContratacion';
import PasoEspecialidad from '../PasoEspecialidad/PasoEspecialidad';
import PasoMedico from '../PasoMedico/PasoMedico';
import PasoRegimen from '../PasoRegimen/PasoRegimen';
import PasoServicios from '../PasoServicios/PasoServicios';
import PasoRecurrencia from '../PasoRecurrencia/PasoRecurrencia';
import PasoDisponibilidad from '../PasoDisponibilidad/PasoDisponibilidad';
import PasoInformacion from '../PasoInformacion/PasoInformacion';
import PasoResumen from '../PasoResumen/PasoResumen';
import DemoPanel from '../DemoPanel/DemoPanel';

// Ícono del círculo de cada grupo en el riel (como el wizard de Nueva cita:
// Cobertura lleva su número, el resto un ícono). Los datos del grupo viven en pasos.js.
const ICONO_BLOQUE = { 2: LuRepeat, 3: LuCalendarCheck, 4: LuInfo, 5: LuClipboardCheck };
const GRUPOS = BLOQUES.map((b) => ({ ...b, icono: ICONO_BLOQUE[b.id] }));
const PASOS_WIZARD = PASOS.map((p) => ({ label: p.label, grupo: p.bloque }));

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
    case 'resumen': return <PasoResumen borrador={a.borrador} cambio={a.cambio} enviando={a.enviando} onEditar={(id) => a.irA(PASOS.findIndex((p) => p.id === id))} />;
    default: return null;
  }
}

// Multiagendamiento como wizard en modal sobre Programar cita (mismo diseño que
// el wizard de Nueva cita, ver WizardModal). Se abre con el paciente ya elegido
// en el buscador único (.ps-modal); `onConsultar(id)` abre la consulta de la
// programación creada.
export default function MultiagendamientoModal({ paciente, onCerrar, onConsultar, onVerEnAgenda }) {
  const a = useMultiagendamiento({ hoy: hoyISO(), paciente });
  const [usuario, setUsuario] = useState(USUARIO_ACTUAL);
  const [config, setConfig] = useState(CONFIG_INSTITUCIONAL_INICIAL);

  const onConfig = (parche) => {
    const siguiente = { ...config, ...parche };
    setConfig(siguiente);
    // Si la modalidad elegida deja de estar habilitada, se limpia la selección.
    const modoAsig = a.borrador?.asignacion?.modo;
    if (modoAsig && !siguiente.asignacion?.[modoAsig === 'fija' ? 'fija' : 'automatica']) {
      a.actualizar({ type: 'asignacion', valor: { modo: null, profesional: null } });
    }
    const modoHor = a.borrador?.recurrencia?.horario?.modo;
    const habilitado = (m) => siguiente.horario?.[m === 'comun' ? 'comun' : 'porDia'];
    if (modoHor && !habilitado(modoHor)) {
      const otro = modoHor === 'comun' ? 'por-dia' : 'comun';
      if (habilitado(otro)) {
        a.actualizar({
          type: 'recurrencia',
          valor: { horario: otro === 'comun' ? { modo: 'comun', hora: '' } : { modo: 'por-dia', horas: {} } },
        });
      }
    }
  };

  const conPermiso = validarPermisos(usuario);
  const esResumen = a.paso.id === 'resumen';
  const p = a.borrador?.paciente;

  let contenido;
  let footer = null;
  if (!conPermiso) {
    contenido = (
      <EstadoExcepcion icono={LuLock} tono="danger" titulo="Sin permisos para multiagendar" acciones={[{ label: 'Cerrar', variant: 'outline', onClick: onCerrar }]}>
        Tu rol no tiene habilitado el multiagendamiento. Solicita el permiso al administrador de la agenda.
      </EstadoExcepcion>
    );
  } else if (a.resultado) {
    contenido = (
      <PantallaResultado
        resultado={a.resultado}
        enviando={a.enviando}
        onConsultar={onConsultar}
        onVerEnAgenda={onVerEnAgenda}
        onReintentar={a.confirmar}
        onModificar={a.volverAModificar}
        onNueva={a.reiniciar}
      />
    );
  } else {
    contenido = (
      <div className="mag-paso">
        {a.aviso && (
          <div className="mag-banner info mag-paso-aviso" role="status">
            <div className="mag-banner-body">{a.aviso}</div>
            <button type="button" className="mag-aviso-x" onClick={a.cerrarAviso} aria-label="Cerrar aviso"><LuX className="icon" /></button>
          </div>
        )}
        <div>
          <div className="wizard-step-title">{a.paso.titulo}</div>
          <div className="wizard-step-hint">{a.paso.subtitulo}</div>
        </div>
        {contenidoPaso(a, config)}
      </div>
    );
    footer = (
      <>
        <Button variant="secondary" icon={LuChevronLeft} onClick={a.atras} disabled={a.enviando} className={a.pasoIdx === 0 ? 'mag-oculto' : undefined}>
          Atrás
        </Button>
        <div className="wizard-footer-actions">
          <Button
            variant="primary"
            icon={esResumen ? LuCheck : undefined}
            onClick={esResumen ? a.confirmar : a.continuar}
            disabled={esResumen ? a.enviando || !a.alcanzable(a.pasoIdx) : !a.puede}
            aria-busy={(esResumen && a.enviando) || undefined}
          >
            {esResumen ? (a.enviando ? 'Creando citas…' : 'Confirmar y crear citas') : 'Continuar'}
          </Button>
        </div>
      </>
    );
  }

  return (
    <WizardModal
      titleId="mag-wizard-titulo"
      eyebrow="Multiagendamiento"
      railTitle={p?.nombre ?? '—'}
      railSub={p ? `${p.tipoDoc} ${p.documento}` : undefined}
      railSubIcon={LuIdCard}
      grupos={GRUPOS}
      pasos={PASOS_WIZARD}
      pasoIdx={a.pasoIdx}
      alcanzable={a.alcanzable}
      onIrA={a.irA}
      bloqueado={a.enviando || !conPermiso || !!a.resultado}
      titulo={a.resultado ? 'Resultado de la programación' : undefined}
      onClose={onCerrar}
      confirmarCierre={conPermiso && !a.resultado && a.pasoIdx > 0}
      descarte={{
        titulo: '¿Descartar esta programación?',
        texto: 'Perderás la información ingresada en esta programación. No se creará ninguna cita.',
        confirmar: 'Sí, descartar',
      }}
      footer={footer}
      fuera={(
        <DemoPanel
          escenarios={ESCENARIOS}
          onEscenario={(id) => a.aplicarEscenario(id)}
          demo={a.borrador?.demo}
          onDemo={(parche) => a.actualizar({ type: 'demo', valor: parche })}
          onBorrarProgramaciones={() => {
            borrarProgramaciones();
            window.ncToast?.('Programaciones de demo borradas.');
          }}
          config={config}
          onConfig={onConfig}
          permisos={!!usuario?.permisos?.multiagendamiento}
          onPermisos={(v) => setUsuario((u) => ({ ...u, permisos: { ...u?.permisos, multiagendamiento: v } }))}
        />
      )}
    >
      {contenido}
    </WizardModal>
  );
}
