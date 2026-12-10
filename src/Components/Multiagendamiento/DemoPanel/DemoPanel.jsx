'use client';

import { useEffect, useRef, useState } from 'react';
import './DemoPanel.css';
import { LuFlaskConical } from 'react-icons/lu';
import Button from '@/Components/Button/Button';
import ToggleSwitch from '@/Components/ToggleSwitch/ToggleSwitch';

// Panel de apoyo para DEMOSTRAR los escenarios del prototipo (no es parte
// del producto): carga escenarios completos y activa los casos de excepción.
// ToggleSwitch: onChange recibe el valor booleano directo; el texto lo pinta
// el propio switch (prop `label`).
export default function DemoPanel({
  escenarios, onEscenario, demo, onDemo, config, onConfig, permisos, onPermisos,
}) {
  const [abierto, setAbierto] = useState(false);
  const raiz = useRef(null);

  useEffect(() => {
    if (!abierto) return undefined;
    const fuera = (e) => { if (raiz.current && !raiz.current.contains(e.target)) setAbierto(false); };
    const tecla = (e) => { if (e.key === 'Escape') setAbierto(false); };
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
    ['Usuario con permiso de multiagendamiento', permisos, (v) => onPermisos(v)],
  ];

  return (
    <div className="mag-demo" ref={raiz}>
      <Button variant="outline" size="sm" icon={LuFlaskConical} aria-expanded={abierto} onClick={() => setAbierto((v) => !v)}>
        Escenario de demo
      </Button>
      {abierto && (
        <div className="mag-demo-panel" role="dialog" aria-label="Escenario de demo">
          <p className="mag-hint">Solo para demostración del prototipo; no forma parte del producto.</p>
          <h4 className="mag-section-title">Escenarios</h4>
          <ul className="mag-demo-lista">
            {escenarios.map((e) => (
              <li key={e.id}>
                <button type="button" className="mag-demo-esc" onClick={() => { onEscenario(e.id); setAbierto(false); }}>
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
        </div>
      )}
    </div>
  );
}
