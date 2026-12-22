'use client';

import { useEffect, useRef, useState } from 'react';
import {
  LuCheck, LuCircleAlert, LuFileText, LuMail, LuSend, LuX,
} from 'react-icons/lu';
import './EnviarCorreoModal.css';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import DescartarDocumentoModal from '../DescartarDocumentoModal/DescartarDocumentoModal';
import {
  CONTACTOS_INTERNOS, asuntoPropuesto, destinatariosDe, enviarFacturasPorCorreo, nombreAdjunto,
  separarCorreos, validarEnvio,
} from '@/hooks/DocumentosPorPagar/envioCorreo';

// "Enviar por correo" de una o varias facturas contabilizadas (menú "⋯", pie del detalle o
// "Enviar por correo (n)" de la selección). Manda el registro contable a alguien interno:
// contactos con un clic + otros correos escritos. Todas van en un solo correo con un PDF.
// El envío es simulado y no se registra en la factura (ver envioCorreo.js). Por encima del
// modal de detalle: Escape cierra solo este; con cambios, X/Cancelar/Escape piden confirmar
// y el clic fuera no cierra. Clases .modal-* en ../shared/shared.css.
export default function EnviarCorreoModal({ documentos, onEnviado, onClose }) {
  const asuntoInicial = asuntoPropuesto(documentos);
  const [internos, setInternos] = useState([]);
  const [otros, setOtros] = useState([]);
  const [escrito, setEscrito] = useState('');
  const [asunto, setAsunto] = useState(asuntoInicial);
  const [mensaje, setMensaje] = useState('');
  const [intentado, setIntentado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState('');
  const [confirmarCierre, setConfirmarCierre] = useState(false);
  const inputRef = useRef(null);

  const sucio = internos.length > 0 || otros.length > 0 || escrito.trim() !== ''
    || asunto !== asuntoInicial || mensaje.trim() !== '';
  const errores = validarEnvio({ internosIds: internos, otros, pendiente: escrito, asunto });
  const mostrar = intentado ? errores : {};

  // Cerrar sin perder lo escrito por accidente: con cambios, pide confirmar.
  function pedirCierre() {
    // Con la confirmación abierta, su propio Escape la cierra (sigue editando).
    if (enviando || confirmarCierre) return;
    if (sucio) setConfirmarCierre(true);
    else onClose();
  }

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      pedirCierre();
    }
    // En captura, para ganarle al Escape del modal de detalle que está debajo.
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  });

  function alternarInterno(id) {
    setInternos((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  }

  // Pasa lo escrito a la lista de "Otros correos" (Enter, coma, punto y coma o al salir).
  function confirmarEscrito() {
    const nuevos = separarCorreos(escrito);
    if (nuevos.length === 0) return;
    setOtros((l) => destinatariosDe([], [...l, ...nuevos]));
    setEscrito('');
  }

  function handleEscritoKeyDown(e) {
    if (e.key === 'Enter' || e.key === ',' || e.key === ';') {
      e.preventDefault();
      confirmarEscrito();
    } else if (e.key === 'Backspace' && escrito === '' && otros.length > 0) {
      setOtros((l) => l.slice(0, -1));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setIntentado(true);
    if (Object.keys(errores).length > 0) return;
    const destinatarios = destinatariosDe(internos, [...otros, ...separarCorreos(escrito)]);
    setEnviando(true);
    setErrorEnvio('');
    try {
      await enviarFacturasPorCorreo({ documentos, destinatarios, asunto: asunto.trim(), mensaje: mensaje.trim() });
      onEnviado(documentos, destinatarios);
    } catch (err) {
      setErrorEnvio(err instanceof Error ? err.message : 'No se pudo enviar el correo. Intenta de nuevo.');
      setEnviando(false);
    }
  }

  const varias = documentos.length > 1;

  return (
    <div className="modal-overlay ecm-overlay" role="presentation">
      <form className="modal-card ecm-modal" role="dialog" aria-modal="true" aria-labelledby="ecm-title" onSubmit={handleSubmit} noValidate>
        <ModalHeader
          icon={LuMail}
          tone="primary"
          title={varias ? `Enviar ${documentos.length} facturas por correo` : 'Enviar factura por correo'}
          titleId="ecm-title"
          subtitle="Registro contable para alguien interno (tesorería, auditoría)"
          onClose={pedirCierre}
          closeLabel="Cerrar"
        />
        <div className="modal-body ecm-body">
          <fieldset className="ecm-field" aria-describedby={mostrar.destinatarios ? 'ecm-err-dest' : undefined}>
            <legend className="ecm-label">Para</legend>
            <div className="ecm-internos">
              {CONTACTOS_INTERNOS.map((c) => {
                const activo = internos.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`ecm-contacto${activo ? ' activo' : ''}`}
                    aria-pressed={activo}
                    onClick={() => alternarInterno(c.id)}
                  >
                    <span className="ecm-contacto-check" aria-hidden="true">{activo && <LuCheck />}</span>
                    <span className="ecm-contacto-texto">
                      <span className="ecm-contacto-nombre">{c.nombre}</span>
                      <span className="ecm-contacto-correo">{c.correo}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <label className="ecm-sublabel" htmlFor="ecm-otros">Otros correos</label>
            {/* El clic en la caja lleva el foco al campo, como un campo de texto. */}
            <div
              className="ecm-otros"
              data-invalid={mostrar.otros ? 'true' : undefined}
              onClick={() => inputRef.current?.focus()}
            >
              {otros.map((correo) => (
                <span key={correo} className="ecm-chip">
                  {correo}
                  <button
                    type="button"
                    className="ecm-chip-quitar"
                    aria-label={`Quitar ${correo}`}
                    onClick={(ev) => { ev.stopPropagation(); setOtros((l) => l.filter((x) => x !== correo)); }}
                  >
                    <LuX aria-hidden="true" />
                  </button>
                </span>
              ))}
              <input
                ref={inputRef}
                id="ecm-otros"
                className="ecm-otros-input"
                type="email"
                inputMode="email"
                autoComplete="off"
                value={escrito}
                onChange={(e) => setEscrito(e.target.value)}
                onKeyDown={handleEscritoKeyDown}
                onBlur={confirmarEscrito}
                placeholder={otros.length === 0 ? 'nombre@empresa.co' : ''}
                aria-invalid={mostrar.otros ? 'true' : undefined}
                aria-describedby={['ecm-otros-ayuda', mostrar.otros && 'ecm-err-otros'].filter(Boolean).join(' ')}
              />
            </div>
            {mostrar.otros
              ? <p className="ecm-error" id="ecm-err-otros">{mostrar.otros}</p>
              : <p className="ecm-ayuda" id="ecm-otros-ayuda">Separa varios con coma o Enter.</p>}
            {mostrar.destinatarios && <p className="ecm-error" id="ecm-err-dest">{mostrar.destinatarios}</p>}
          </fieldset>

          <div className="ecm-field">
            <label className="ecm-label" htmlFor="ecm-asunto">Asunto</label>
            <input
              id="ecm-asunto"
              className="ecm-input"
              value={asunto}
              onChange={(e) => setAsunto(e.target.value)}
              aria-invalid={mostrar.asunto ? 'true' : undefined}
              aria-describedby={mostrar.asunto ? 'ecm-err-asunto' : undefined}
            />
            {mostrar.asunto && <p className="ecm-error" id="ecm-err-asunto">{mostrar.asunto}</p>}
          </div>

          <div className="ecm-field">
            <label className="ecm-label" htmlFor="ecm-mensaje">
              Mensaje <span className="ecm-opcional">(opcional)</span>
            </label>
            <textarea
              id="ecm-mensaje"
              className="ecm-input ecm-textarea"
              rows={3}
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value)}
              placeholder="Por ejemplo: para programar el pago de esta semana"
            />
          </div>

          <div className="ecm-adjunto">
            <LuFileText className="icon" aria-hidden="true" />
            <span className="ecm-adjunto-nombre">{nombreAdjunto(documentos)}</span>
            <span className="ecm-adjunto-meta">
              {varias ? documentos.map((d) => d.numero).join(', ') : 'Adjunto'}
            </span>
          </div>

          {errorEnvio && (
            <p className="ecm-error ecm-error-envio" role="alert">
              <LuCircleAlert className="icon" aria-hidden="true" />
              {errorEnvio}
            </p>
          )}
        </div>
        <div className="modal-footer">
          <Button variant="secondary" onClick={pedirCierre} disabled={enviando}>Cancelar</Button>
          <Button type="submit" icon={LuSend} loading={enviando}>
            {enviando ? 'Enviando…' : 'Enviar'}
          </Button>
        </div>
      </form>

      {confirmarCierre && (
        <DescartarDocumentoModal
          titulo="¿Descartar el correo?"
          descripcion="Perderás los destinatarios y el texto que escribiste."
          onSeguir={() => setConfirmarCierre(false)}
          onDescartar={onClose}
        />
      )}
    </div>
  );
}
