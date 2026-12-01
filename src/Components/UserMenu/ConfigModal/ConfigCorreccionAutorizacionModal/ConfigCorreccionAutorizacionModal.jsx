'use client';

import { useEffect, useState } from 'react';
import './ConfigCorreccionAutorizacionModal.css';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import Button from '@/Components/Button/Button';
import ConfigAutorizacionPicker from '../ConfigAutorizacionPicker/ConfigAutorizacionPicker';
import { validarNoAutorizacion } from '@/hooks/ConfigContable/correcciones';
import { LuCheck, LuEye, LuPrinter } from 'react-icons/lu';

// Corrección "Permitir imprimir más autorizaciones": pide el número de una
// autorización (a mano, o eligiéndola en el catálogo con el ojo) y la aplica.
// `onAplicar(noAutorizacion)` devuelve una promesa: si lanza, se muestra el error
// en el modal; si no, el modal se cierra. Andamiaje: ../shared/shared.css.
export default function ConfigCorreccionAutorizacionModal({ titulo, autorizaciones, onAplicar, onClose }) {
  const [numero, setNumero] = useState('');
  const [error, setError] = useState('');
  const [eligiendo, setEligiendo] = useState(false);
  const [aplicando, setAplicando] = useState(false);

  useEffect(() => {
    if (eligiendo) return undefined; // con el catálogo abierto, Escape es del catálogo
    // Captura: que Escape cierre solo este modal y no también ConfigModal.
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose, eligiendo]);

  async function handleSubmit(e) {
    e.preventDefault();
    const mensaje = validarNoAutorizacion(numero, autorizaciones);
    if (mensaje) {
      setError(mensaje);
      return;
    }
    setAplicando(true);
    try {
      await onAplicar(numero.trim());
      onClose();
    } catch (err) {
      setError(err.message || 'No se pudo aplicar la corrección.');
    } finally {
      setAplicando(false);
    }
  }

  return (
    <div className="cfg-overlay" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="cfg-modal cfg-corr-modal" role="dialog" aria-modal="true" aria-labelledby="cfg-corr-title" onSubmit={handleSubmit} noValidate>
        <ModalHeader
          icon={LuPrinter}
          tone="primary"
          title={titulo}
          titleId="cfg-corr-title"
          onClose={onClose}
          closeLabel="Cerrar corrección"
        />
        <div className="cfg-modal-body">
          <div className="config-field">
            <label htmlFor="cfg-corr-numero">No. autorización<span className="cfg-req" aria-hidden="true"> *</span></label>
            <div className="cfg-corr-row">
              <input
                id="cfg-corr-numero"
                type="text"
                inputMode="numeric"
                value={numero}
                onChange={(e) => { setNumero(e.target.value); setError(''); }}
                maxLength={20}
                autoFocus
                aria-invalid={!!error}
                aria-describedby={error ? 'cfg-corr-err' : undefined}
              />
              <button
                type="button"
                className="cfg-corr-ojo"
                onClick={() => setEligiendo(true)}
                aria-label="Buscar autorización en el catálogo"
                title="Buscar en el catálogo"
              >
                <LuEye aria-hidden="true" />
              </button>
            </div>
            {error && <div className="cfg-field-error" id="cfg-corr-err" role="alert">{error}</div>}
          </div>
        </div>
        <div className="cfg-modal-footer">
          <Button variant="secondary" onClick={onClose}>Cerrar</Button>
          <Button type="submit" icon={LuCheck} disabled={aplicando}>Aceptar</Button>
        </div>
      </form>

      {eligiendo && (
        <ConfigAutorizacionPicker
          autorizaciones={autorizaciones}
          onElegir={(no) => { setNumero(no); setError(''); setEligiendo(false); }}
          onClose={() => setEligiendo(false)}
        />
      )}
    </div>
  );
}
