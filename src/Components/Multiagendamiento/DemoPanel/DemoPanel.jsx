'use client';

import { useEffect, useId, useRef, useState } from 'react';
import './DemoPanel.css';
import { LuFlaskConical, LuTrash2 } from 'react-icons/lu';
import Button from '@/Components/Button/Button';
import ToggleSwitch from '@/Components/ToggleSwitch/ToggleSwitch';

// Panel de apoyo para DEMOSTRAR los escenarios del prototipo (no es parte
// del producto): carga escenarios completos y activa los casos de excepción.
// ToggleSwitch: onChange recibe el valor booleano directo; el texto lo pinta
// el propio switch (prop `label`).
export default function DemoPanel({
  escenarios, onEscenario, demo, onDemo, config, onConfig, permisos, onPermisos, onBorrarProgramaciones,
}) {
  const [abierto, setAbierto] = useState(false);
  const raiz = useRef(null);
  const disparador = useRef(null);
  const panel = useRef(null);
  const panelId = useId();
  const cerrar = (devolverFoco) => {
    setAbierto(false);
    if (devolverFoco) disparador.current?.focus();
  };

  useEffect(() => {
    if (!abierto) return undefined;
    panel.current?.focus();
    const fuera = (e) => { if (raiz.current && !raiz.current.contains(e.target)) setAbierto(false); };
    // Escape solo cierra si nadie más lo atendió y el foco está en el panel/disparador.
    const tecla = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (!raiz.current?.contains(document.activeElement)) return;
      cerrar(true);
    };
    document.addEventListener('mousedown', fuera);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('mousedown', fuera);
      document.removeEventListener('keydown', tecla);
    };
  }, [abierto]);

  const interruptores = [
    ['Simular error de creación', demo?.errorCreacion, (v) => onDemo({ errorCreacion: v })],
    ['Simular cambio de disponibilidad al confirmar', demo?.cambioDisponibilidad, (v) => onDemo({ cambioDisponibilidad: v })],
    ['Habilitar asignación fija', config?.asignacion?.fija, (v) => onConfig({ asignacion: { ...config?.asignacion, fija: v } })],
    ['Habilitar asignación automática', config?.asignacion?.automatica, (v) => onConfig({ asignacion: { ...config?.asignacion, automatica: v } })],
    ['Habilitar horario común', config?.horario?.comun, (v) => onConfig({ horario: { ...config?.horario, comun: v } })],
    ['Habilitar horario por día', config?.horario?.porDia, (v) => onConfig({ horario: { ...config?.horario, porDia: v } })],
    ['Usuario con permiso de multiagendamiento', permisos, onPermisos],
  ];

  return (
    <div className="mag-demo" ref={raiz}>
      <Button ref={disparador} variant="outline" size="sm" icon={LuFlaskConical} aria-haspopup="dialog" aria-expanded={abierto} aria-controls={abierto ? panelId : undefined} onClick={() => setAbierto((v) => !v)}>
        Escenario de demo
      </Button>
      {abierto && (
        <div id={panelId} ref={panel} tabIndex={-1} className="mag-demo-panel" role="dialog" aria-label="Escenario de demo">
          <p className="mag-hint">Solo para demostración del prototipo; no forma parte del producto.</p>
          <h4 className="mag-section-title">Escenarios</h4>
          <ul className="mag-demo-lista">
            {escenarios.map((e) => (
              <li key={e.id}>
                <button type="button" className="mag-demo-esc" onClick={() => { onEscenario(e.id); cerrar(true); }}>
                  <strong>{e.titulo}</strong>
                  <span>{e.descripcion}</span>
                </button>
              </li>
            ))}
          </ul>
          <h4 className="mag-section-title">Casos de excepción y configuración</h4>
          <ul className="mag-demo-toggles">
            {interruptores.map(([texto, valor, cambiar]) => (
              <li key={texto}>
                <ToggleSwitch label={texto} checked={!!valor} onChange={cambiar} />
              </li>
            ))}
          </ul>
          <h4 className="mag-section-title">Datos de la demo</h4>
          <Button variant="danger-outline" size="sm" icon={LuTrash2} className="mag-demo-borrar" onClick={onBorrarProgramaciones}>
            Borrar programaciones creadas
          </Button>
        </div>
      )}
    </div>
  );
}
