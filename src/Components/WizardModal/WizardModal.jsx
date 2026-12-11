'use client';

import { useEffect, useRef, useState } from 'react';
// Las clases del wizard (.wizard-modal, .wizard-rail, .rail-main-step,
// .wiz-stepper, .wizard-footer, .nc-discard-modal...) viven en el CSS del
// wizard de Nueva cita: este componente es su versión React y debe verse
// idéntico, así que las consume de ahí en vez de duplicarlas.
import '@/Components/NuevaCita/NuevaCitaFlow.css';
import './WizardModal.css';
import { LuCheck, LuTrash2, LuTriangleAlert, LuX } from 'react-icons/lu';
import Button from '@/Components/Button/Button';

const FOCUSABLES = 'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [href], select:not([disabled]), [tabindex]:not([tabindex="-1"])';
// Un Escape dentro de un desplegable abierto (FormSelect, DatePicker) es de él, no del wizard.
const DESPLEGABLES = '.form-select-dropdown, .dp-panel';

function enfocables(raiz) {
  return Array.from(raiz?.querySelectorAll(FOCUSABLES) ?? []).filter((n) => n.offsetParent !== null);
}

/**
 * Wizard en modal con el mismo diseño que el de Nueva cita (riel con grupos y
 * sub-pasos, stepper horizontal del grupo activo, encabezado "Paso X de N",
 * pie fijo y confirmación al descartar). El contenido de cada paso y el pie
 * los pone quien lo usa.
 */
export default function WizardModal({
  titleId = 'wm-titulo',
  eyebrow,
  railTitle,
  railSub,
  railSubIcon: RailSubIcon,
  grupos,
  pasos,
  pasoIdx,
  alcanzable = () => true,
  onIrA,
  bloqueado = false,
  titulo,
  onClose,
  confirmarCierre = false,
  descarte = { titulo: '¿Descartar los cambios?', texto: 'Perderás la información ingresada. Esta acción no se puede deshacer.', confirmar: 'Sí, descartar' },
  footer,
  fuera,
  children,
}) {
  const overlayRef = useRef(null);
  const dialogRef = useRef(null);
  const descarteRef = useRef(null);
  const [descartando, setDescartando] = useState(false);
  const [opener] = useState(() => (typeof document === 'undefined' ? null : document.activeElement));

  const pedirCierre = () => {
    if (confirmarCierre) setDescartando(true);
    else onClose?.();
  };

  // Último estado leído por el listener de teclado, sin re-suscribirlo en cada render.
  const teclado = useRef({});
  useEffect(() => { teclado.current = { descartando, pedirCierre }; });

  useEffect(() => {
    if (!dialogRef.current?.contains(document.activeElement)) dialogRef.current?.focus();
    function onKeyDown(e) {
      const { descartando: enDescarte, pedirCierre: cerrar } = teclado.current;
      if (e.key === 'Escape') {
        if (e.defaultPrevented || document.querySelector(DESPLEGABLES)) return;
        if (document.activeElement?.closest?.('.mag-demo')) return;
        e.preventDefault();
        if (enDescarte) setDescartando(false);
        else cerrar();
        return;
      }
      if (e.key !== 'Tab') return;
      const raiz = enDescarte ? descarteRef.current : overlayRef.current;
      const foco = enfocables(raiz);
      if (foco.length === 0) { e.preventDefault(); return; }
      const primero = foco[0];
      const ultimo = foco[foco.length - 1];
      const activo = document.activeElement;
      const dentro = raiz?.contains(activo);
      if (e.shiftKey && (activo === primero || !dentro)) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && (activo === ultimo || !dentro)) { e.preventDefault(); primero.focus(); }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (opener?.isConnected) opener.focus?.();
    };
  }, [opener]);

  useEffect(() => {
    if (descartando) descarteRef.current?.querySelector('button')?.focus();
  }, [descartando]);

  const pasoActual = pasos[pasoIdx];
  const indicesDe = (grupoId) => pasos.map((p, i) => (p.grupo === grupoId ? i : -1)).filter((i) => i >= 0);
  const pasosGrupoActual = indicesDe(pasoActual?.grupo);
  const puedeIr = (i) => !bloqueado && alcanzable(i);

  return (
    <>
      <div ref={overlayRef} className="wm-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) pedirCierre(); }}>
        <div ref={dialogRef} className="wizard-modal" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
          <div className="wizard-body">
            <nav className="wizard-rail" aria-label="Pasos">
              <div className="wizard-rail-header">
                {eyebrow && <div className="rh-eyebrow">{eyebrow}</div>}
                <div className="rh-title">{railTitle}</div>
                {railSub && (
                  <div className="rh-sub">
                    {RailSubIcon && <RailSubIcon className="icon" aria-hidden="true" />}
                    <span>{railSub}</span>
                  </div>
                )}
              </div>
              <div className="wizard-rail-nav">
                {grupos.map((g, gi) => {
                  const indices = indicesDe(g.id);
                  const inicio = indices[0];
                  const hecho = indices.every((i) => i < pasoIdx);
                  const activo = indices.includes(pasoIdx);
                  const habilitado = puedeIr(inicio);
                  const Icono = g.icono;
                  return (
                    <div key={g.id}>
                      <button
                        type="button"
                        className={`rail-main-step wm-reset${hecho ? ' done' : activo ? ' active' : !habilitado ? ' locked' : ''}`}
                        disabled={!habilitado}
                        aria-current={activo && indices.length === 1 ? 'step' : undefined}
                        onClick={() => onIrA?.(inicio)}
                      >
                        <span className="rms-circle" aria-hidden="true">
                          {hecho ? <LuCheck /> : Icono ? <Icono /> : gi + 1}
                        </span>
                        <span>
                          <span className="rms-title">{g.titulo}</span>
                          <span className="rms-sub">{g.sub}</span>
                        </span>
                      </button>
                      {indices.length > 1 && (
                        <div className="rail-substeps">
                          {indices.map((i, n) => {
                            const subHecho = i < pasoIdx;
                            const subActivo = i === pasoIdx;
                            const subHabilitado = puedeIr(i);
                            return (
                              <button
                                key={i}
                                type="button"
                                className={`rail-substep wm-reset${subHecho ? ' done' : subActivo ? ' active' : !subHabilitado ? ' locked' : ''}`}
                                disabled={!subHabilitado}
                                aria-current={subActivo ? 'step' : undefined}
                                onClick={() => onIrA?.(i)}
                              >
                                <span className="rs-dot" aria-hidden="true">{subHecho ? <LuCheck /> : n + 1}</span>
                                {pasos[i].label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </nav>

            <div className="wizard-main">
              <div className="wizard-main-header">
                <div>
                  <div className="t" id={titleId}>{titulo ?? pasoActual?.label}</div>
                  <div className="sub">Paso {pasoIdx + 1} de {pasos.length}</div>
                </div>
                <button type="button" className="wizard-close" onClick={pedirCierre} aria-label="Cerrar" title="Cerrar">
                  <LuX className="icon" />
                </button>
              </div>

              {pasosGrupoActual.length > 1 && (
                <nav className="wiz-stepper" aria-label="Sub-pasos">
                  {pasosGrupoActual.map((i, n) => {
                    const hecho = i < pasoIdx;
                    const activo = i === pasoIdx;
                    const habilitado = puedeIr(i);
                    return (
                      <button
                        key={i}
                        type="button"
                        className={`wiz-step wm-reset${hecho ? ' done' : activo ? ' active' : !habilitado ? ' locked' : ''}`}
                        disabled={!habilitado}
                        aria-current={activo ? 'step' : undefined}
                        onClick={() => onIrA?.(i)}
                      >
                        <span className="wiz-step-circle" aria-hidden="true">{hecho ? <LuCheck /> : n + 1}</span>
                        <span className="wiz-step-label">{pasos[i].label}</span>
                      </button>
                    );
                  })}
                </nav>
              )}

              <div className="wizard-content">{children}</div>

              {footer && <div className="wizard-footer">{footer}</div>}
            </div>
          </div>
        </div>
        {fuera}
      </div>

      {descartando && (
        <div className="wm-overlay wm-discard-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setDescartando(false); }}>
          <div ref={descarteRef} className="nc-discard-modal" role="alertdialog" aria-modal="true" aria-labelledby="wm-descarte-t" aria-describedby="wm-descarte-d">
            <div className="nc-discard-icon"><LuTriangleAlert className="icon" /></div>
            <h3 id="wm-descarte-t">{descarte.titulo}</h3>
            <p id="wm-descarte-d">{descarte.texto}</p>
            <div className="nc-discard-actions">
              <Button variant="secondary" onClick={() => setDescartando(false)}>Seguir editando</Button>
              <Button variant="danger-outline" icon={LuTrash2} onClick={() => { setDescartando(false); onClose?.(); }}>
                {descarte.confirmar}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
