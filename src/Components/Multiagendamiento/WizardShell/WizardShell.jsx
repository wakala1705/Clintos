'use client';

import './WizardShell.css';
import { LuCheck, LuChevronLeft, LuChevronRight, LuLock, LuX } from 'react-icons/lu';
import Button from '@/Components/Button/Button';
import { BLOQUES, PASOS } from '@/hooks/Multiagendamiento/pasos';

function iniciales(nombre = '') {
  return nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}

// Panel lateral (paciente + navegación por pasos) + área central con encabezado
// de progreso, cuerpo con scroll y pie fijo Atrás/Continuar. Reproduce la
// arquitectura del wizard actual de Nueva cita (NuevaCitaFlow.css).
export default function WizardShell({
  paciente, pasoIdx, alcanzable, onIrA, aviso, onCerrarAviso, footer, bloqueado = false, children,
}) {
  const paso = PASOS[pasoIdx];
  const progreso = Math.round(((pasoIdx + 1) / PASOS.length) * 100);

  return (
    <div className="mag-wizard">
      <aside className="mag-rail" aria-label="Pasos del asistente">
        {paciente && (
          <div className="mag-rail-paciente">
            <span className="mag-rail-avatar" aria-hidden="true">{iniciales(paciente.nombre)}</span>
            <div className="mag-rail-paciente-txt">
              <strong>{paciente.nombre}</strong>
              <span>{paciente.tipoDoc} {paciente.documento}</span>
              <span>{paciente.aseguradora}</span>
            </div>
          </div>
        )}
        <nav className="mag-rail-nav">
          {BLOQUES.map((b) => (
            <div key={b.id} className="mag-rail-bloque">
              <div className="mag-rail-bloque-t">{b.id}. {b.label}</div>
              <ol className="mag-rail-pasos">
                {PASOS.map((p, i) => {
                  if (p.bloque !== b.id) return null;
                  const activo = i === pasoIdx;
                  const hecho = i < pasoIdx;
                  const habilitado = alcanzable(i);
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        className={`mag-rail-paso${activo ? ' activo' : ''}${hecho ? ' hecho' : ''}`}
                        disabled={!habilitado || bloqueado}
                        aria-current={activo ? 'step' : undefined}
                        onClick={() => onIrA?.(i)}
                      >
                        <span className="mag-rail-dot" aria-hidden="true">
                          {hecho ? <LuCheck className="icon" /> : !habilitado ? <LuLock className="icon" /> : i + 1}
                        </span>
                        {p.label}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </nav>
      </aside>

      <section className="mag-main">
        <header className="mag-main-header">
          <div>
            <h2 className="mag-main-titulo">{paso.titulo}</h2>
            <p className="mag-main-sub">{paso.subtitulo}</p>
          </div>
          <div className="mag-progreso">
            <span className="mag-progreso-txt">Paso {pasoIdx + 1} de {PASOS.length}</span>
            <div className="mag-progreso-barra" role="progressbar" aria-label="Progreso del asistente" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progreso}>
              <span style={{ width: `${progreso}%` }} />
            </div>
          </div>
        </header>

        {aviso && (
          <div className="mag-banner info mag-main-aviso" role="status">
            <div className="mag-banner-body">{aviso}</div>
            <button type="button" className="mag-aviso-x" onClick={onCerrarAviso} aria-label="Cerrar aviso"><LuX className="icon" /></button>
          </div>
        )}

        <div className="mag-main-body">{children}</div>

        <footer className="mag-footer">
          <Button variant="outline" icon={LuChevronLeft} onClick={footer?.onAtras} disabled={footer?.ocultarAtras || pasoIdx === 0 || bloqueado}>
            Atrás
          </Button>
          <Button onClick={footer?.onContinuar} disabled={!footer?.puede || footer?.cargando} aria-busy={footer?.cargando || undefined}>
            {footer?.textoContinuar ?? 'Continuar'}
            {!footer?.textoContinuar && <LuChevronRight className="icon" aria-hidden="true" />}
          </Button>
        </footer>
      </section>
    </div>
  );
}
