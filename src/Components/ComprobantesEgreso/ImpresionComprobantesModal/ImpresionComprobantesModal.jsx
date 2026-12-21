'use client';

import { useEffect, useRef, useState } from 'react';
import { LuPrinter } from 'react-icons/lu';
import './ImpresionComprobantesModal.css';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import HojaComprobantes from '../HojaComprobantes/HojaComprobantes';
import { comprobantesEnRango, soloDigitos, validarRango } from '@/hooks/ComprobantesEgreso/impresion';

// Ventana "Impresión" de comprobantes de egreso (primer paso del flujo; el segundo es el
// diálogo de impresión del sistema). Pide el rango de comprobantes (por defecto, el que se
// abrió) y al pulsar Imprimir llena la barra, monta la hoja imprimible y llama a
// window.print(). El navegador no deja elegir impresora desde la web: eso se hace en el
// diálogo del sistema. `onImpreso(comprobantes, porEmail)` se llama al cerrarse ese diálogo
// (imprima o cancele: el navegador no los distingue), así que no debe cambiar el estado.
// `comprobantes` = los imprimibles (solo contabilizados).
export default function ImpresionComprobantesModal({
  comprobante, comprobantes, ultimoImpreso, onImpreso, onClose,
}) {
  const [inicial, setInicial] = useState(() => soloDigitos(comprobante.numero));
  const [final, setFinal] = useState(() => soloDigitos(comprobante.numero));
  const [porEmail, setPorEmail] = useState(false);
  const [intentado, setIntentado] = useState(false);
  const [verHintImpresora, setVerHintImpresora] = useState(false);
  // Comprobantes que se están imprimiendo (null = todavía no se pulsó Imprimir).
  const [hojas, setHojas] = useState(null);
  const imprimiendo = hojas !== null;

  const errores = validarRango(comprobantes, inicial, final);
  const hayErrores = Object.keys(errores).length > 0;
  const enRango = hayErrores ? 0 : comprobantesEnRango(comprobantes, inicial, final).length;

  // Último callback/valor sin reiniciar el efecto de impresión cada vez que el padre re-renderiza.
  const finRef = useRef(null);
  useEffect(() => {
    finRef.current = () => onImpreso(hojas, porEmail);
  });

  // Barra llena (600 ms) → diálogo del sistema; al cerrarse (imprima o cancele) → fin del flujo.
  useEffect(() => {
    if (!hojas) return undefined;
    const alTerminar = () => finRef.current?.();
    window.addEventListener('afterprint', alTerminar, { once: true });
    const timer = window.setTimeout(() => window.print(), 600);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('afterprint', alTerminar);
    };
  }, [hojas]);

  // Escape cierra solo este modal (capture: que no llegue al detalle que está debajo).
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (!imprimiendo) onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [imprimiendo, onClose]);

  function handleSubmit(e) {
    e.preventDefault();
    setIntentado(true);
    if (hayErrores || imprimiendo) return;
    setHojas(comprobantesEnRango(comprobantes, inicial, final));
  }

  const err = (k) => (intentado ? errores[k] : undefined);

  return (
    <div className="modal-overlay ip-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && !imprimiendo) onClose(); }}>
      <form className="modal-card ip-modal" role="dialog" aria-modal="true" aria-labelledby="ip-title" noValidate onSubmit={handleSubmit}>
        <ModalHeader
          icon={LuPrinter}
          tone="primary"
          title="Impresión"
          titleId="ip-title"
          onClose={onClose}
          closeLabel="Cerrar impresión"
        />

        <div className="ip-body">
          <p className="ip-info">
            Solo se imprimen comprobantes <strong>contabilizados</strong>. Imprimir no cambia su
            estado. El formato de la impresión lo define la cuenta monetaria.
          </p>

          <div className="ip-impresora">
            <p className="ip-impresora-nombre">Impresora del sistema</p>
            <Button variant="secondary" icon={LuPrinter} disabled={imprimiendo} onClick={() => setVerHintImpresora(true)}>
              Seleccionar impresora
            </Button>
            {verHintImpresora && (
              <p className="ip-hint" role="status">La impresora se elige en la ventana de impresión del sistema, al pulsar Imprimir.</p>
            )}
          </div>

          <div className="ip-campos">
            <label htmlFor="ip-inicial" className="ip-label">N° inicial</label>
            <div className="ip-campo">
              <input
                id="ip-inicial"
                className="ip-input"
                value={inicial}
                inputMode="numeric"
                maxLength={12}
                disabled={imprimiendo}
                aria-invalid={!!err('inicial')}
                onChange={(e) => setInicial(soloDigitos(e.target.value))}
              />
              {err('inicial') && <p className="ip-error" role="alert">{err('inicial')}</p>}
            </div>

            <label htmlFor="ip-final" className="ip-label">N° final</label>
            <div className="ip-campo">
              <input
                id="ip-final"
                className="ip-input"
                value={final}
                inputMode="numeric"
                maxLength={12}
                disabled={imprimiendo}
                aria-invalid={!!(err('final') || err('rango'))}
                onChange={(e) => setFinal(soloDigitos(e.target.value))}
              />
              {(err('final') || err('rango')) && <p className="ip-error" role="alert">{err('final') || err('rango')}</p>}
            </div>

            <span className="ip-label">Último impreso</span>
            <span className="ip-valor">{ultimoImpreso || '—'}</span>
          </div>

          {/* Cuántos salen con el rango escrito, en vivo (sin esperar a "Imprimir"). */}
          {!hayErrores && (
            <p className="ip-conteo" role="status">
              Se {enRango === 1 ? 'imprimirá 1 comprobante' : `imprimirán ${enRango} comprobantes`}.
            </p>
          )}

          <label className="ip-check" htmlFor="ip-email">
            <input id="ip-email" type="checkbox" checked={porEmail} disabled={imprimiendo} onChange={(e) => setPorEmail(e.target.checked)} />
            ¿Enviar por email?
          </label>

          <div
            className={`ip-progreso${imprimiendo ? ' imprimiendo' : ''}`}
            role="progressbar"
            aria-label="Preparando la impresión"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={imprimiendo ? 100 : 0}
          >
            <div className="ip-progreso-fill"></div>
          </div>
        </div>

        <div className="modal-footer ip-footer">
          <Button variant="secondary" disabled={imprimiendo} onClick={onClose}>Cancelar</Button>
          <Button type="submit" icon={LuPrinter} disabled={imprimiendo}>Imprimir</Button>
        </div>
      </form>

      {imprimiendo && <HojaComprobantes comprobantes={hojas} />}
    </div>
  );
}
