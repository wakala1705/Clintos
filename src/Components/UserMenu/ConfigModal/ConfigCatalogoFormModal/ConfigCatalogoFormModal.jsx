'use client';

import { useEffect, useState } from 'react';
import './ConfigCatalogoFormModal.css';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import Button from '@/Components/Button/Button';
import FormSelect from '@/Components/FormSelect/FormSelect';
import DatePicker from '@/Components/DatePicker/DatePicker';
import ToggleSwitch from '@/Components/ToggleSwitch/ToggleSwitch';
import { LuPencil, LuPlus } from 'react-icons/lu';

const vacio = (v) => v === undefined || v === null || String(v).trim() === '';

// Formulario de alta/edición de un registro de catálogo, armado a partir de
// `campos` (ver @/hooks/ConfigContable/catalogos.js). `onGuardar(valores)`
// devuelve una promesa: true = guardado (se cierra), false = el usuario
// canceló una confirmación (se queda abierto); si lanza, se muestra el error.
export default function ConfigCatalogoFormModal({
  singular, campos, inicial, modo, onGuardar, onClose,
}) {
  const [valores, setValores] = useState(inicial);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [guardando, setGuardando] = useState(false);
  const editando = modo === 'editar';

  useEffect(() => {
    // Captura: que Escape cierre solo este modal y no también ConfigModal.
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose]);

  function cambiar(key, valor) {
    setValores((v) => ({ ...v, [key]: valor }));
    setErrores((e) => ({ ...e, [key]: undefined }));
    setErrorGeneral('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nuevosErrores = {};
    campos.forEach((c) => {
      if (c.requerido && c.tipo !== 'check' && vacio(valores[c.key])) nuevosErrores[c.key] = 'Campo obligatorio';
    });
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      return;
    }
    const limpios = Object.fromEntries(
      Object.entries(valores).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]),
    );
    setGuardando(true);
    try {
      const guardado = await onGuardar(limpios);
      if (guardado) onClose();
    } catch (err) {
      setErrorGeneral(err.message || 'No se pudo guardar.');
    } finally {
      setGuardando(false);
    }
  }

  const titulo = `${editando ? 'Editar' : 'Nuevo'} ${singular}`;

  return (
    <div className="cfg-overlay" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="cfg-modal cfg-form-modal" role="dialog" aria-modal="true" aria-labelledby="cfg-form-title" onSubmit={handleSubmit} noValidate>
        <ModalHeader
          icon={editando ? LuPencil : LuPlus}
          tone="primary"
          title={titulo}
          titleId="cfg-form-title"
          onClose={onClose}
          closeLabel="Cerrar formulario"
        />
        <div className="cfg-modal-body">
          <div className="cfg-form-grid">
            {campos.map((c) => {
              const id = `cfg-f-${c.key}`;
              const bloqueado = editando && c.clave;
              const error = errores[c.key];
              if (c.tipo === 'check') {
                return (
                  <div key={c.key} className="config-field cfg-form-check">
                    <ToggleSwitch
                      label={c.label}
                      checked={Number(valores[c.key]) === 1}
                      onChange={(on) => cambiar(c.key, on ? 1 : 0)}
                    />
                  </div>
                );
              }
              return (
                <div key={c.key} className="config-field">
                  <label htmlFor={id}>{c.label}{c.requerido && <span className="cfg-req" aria-hidden="true"> *</span>}</label>
                  {c.tipo === 'select' && (
                    <FormSelect
                      id={id}
                      value={valores[c.key]}
                      onChange={(v) => cambiar(c.key, v)}
                      options={c.options}
                      placeholder="Selecciona una opción"
                      disabled={bloqueado}
                      required={c.requerido}
                    />
                  )}
                  {c.tipo === 'fecha' && (
                    <DatePicker
                      id={id}
                      value={valores[c.key]}
                      onChange={(iso) => cambiar(c.key, iso)}
                      ariaLabel={c.label}
                      required={c.requerido}
                      invalid={!!error}
                      triggerClassName="cfg-date-trigger"
                    />
                  )}
                  {c.tipo === 'texto' && (
                    <input
                      id={id}
                      type="text"
                      value={valores[c.key] ?? ''}
                      onChange={(e) => cambiar(c.key, e.target.value)}
                      maxLength={c.maxLength}
                      disabled={bloqueado}
                      aria-invalid={!!error}
                      aria-describedby={error ? `${id}-err` : undefined}
                      autoFocus={c === campos.find((x) => !(editando && x.clave) && x.tipo === 'texto')}
                    />
                  )}
                  {error && <div className="cfg-field-error" id={`${id}-err`} role="alert">{error}</div>}
                </div>
              );
            })}
          </div>
          {errorGeneral && <div className="cfg-form-error" role="alert">{errorGeneral}</div>}
        </div>
        <div className="cfg-modal-footer">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={guardando}>{editando ? 'Guardar cambios' : `Crear ${singular}`}</Button>
        </div>
      </form>
    </div>
  );
}
