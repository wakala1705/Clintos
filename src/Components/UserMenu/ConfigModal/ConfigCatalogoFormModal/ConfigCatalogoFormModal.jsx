'use client';

import { useEffect, useState } from 'react';
import './ConfigCatalogoFormModal.css';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import Button from '@/Components/Button/Button';
import FormSelect from '@/Components/FormSelect/FormSelect';
import DatePicker from '@/Components/DatePicker/DatePicker';
import ToggleSwitch from '@/Components/ToggleSwitch/ToggleSwitch';
import ConfigSelectorModal from '../ConfigSelectorModal/ConfigSelectorModal';
import { LuPencil, LuPlus, LuSearch } from 'react-icons/lu';

const vacio = (v) => v === undefined || v === null || String(v).trim() === '';
// Acepta coma o punto como separador decimal ("3950,5" o "3950.5"), sin separador de miles.
const aNumero = (v) => Number(String(v).trim().replace(',', '.'));

// Formulario de alta/edición de un registro de catálogo, armado a partir de
// `campos` (ver @/hooks/ConfigContable/catalogos.js). `onGuardar(valores)`
// devuelve una promesa: true = guardado (se cierra), false = el usuario
// canceló una confirmación (se queda abierto); si lanza, se muestra el error.
export default function ConfigCatalogoFormModal({
  singular, campos: camposProp, inicial, modo, onGuardar, onClose, titulo: tituloProp, etiquetaGuardar,
}) {
  const [valores, setValores] = useState(inicial);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [guardando, setGuardando] = useState(false);
  const editando = modo === 'editar';
  // `soloAlCrear`: campo que se pide al crear y no se muestra al editar (ej. la tarifa inicial de un PAB).
  const campos = camposProp.filter((c) => !(editando && c.soloAlCrear));
  const [selectorAbierto, setSelectorAbierto] = useState(null); // key del campo `selector` con su ventana abierta

  useEffect(() => {
    // Captura: que Escape cierre solo este modal y no también ConfigModal.
    function handleKeyDown(e) {
      if (e.key !== 'Escape' || selectorAbierto) return; // con la ventana de selección abierta, Escape es suyo
      e.stopPropagation();
      onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose, selectorAbierto]);

  // `reinicia` en un campo: al cambiarlo se vacían esos otros campos (selectores
  // en cascada: al cambiar la clase se vacían subclase y grupo).
  function cambiar(key, valor) {
    const reinicia = campos.find((c) => c.key === key)?.reinicia ?? [];
    setValores((v) => ({
      ...v,
      [key]: valor,
      ...Object.fromEntries(reinicia.map((k) => [k, ''])),
    }));
    setErrores((e) => ({ ...e, [key]: undefined }));
    setErrorGeneral('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nuevosErrores = {};
    campos.forEach((c) => {
      if (c.requerido && c.tipo !== 'check' && vacio(valores[c.key])) {
        nuevosErrores[c.key] = 'Campo obligatorio';
      } else if (c.tipo === 'numero' && !vacio(valores[c.key])) {
        const n = aNumero(valores[c.key]);
        if (Number.isNaN(n)) nuevosErrores[c.key] = 'Ingresa un número válido';
        else if (c.positivo && n <= 0) nuevosErrores[c.key] = 'Debe ser mayor que 0';
        else if (c.noNegativo && n < 0) nuevosErrores[c.key] = 'No puede ser negativo';
        else if (c.entero && !Number.isInteger(n)) nuevosErrores[c.key] = 'Debe ser un número entero';
      } else if (c.validar && !vacio(valores[c.key])) {
        // `validar(valor, valores)`: devuelve el mensaje de error o null.
        const msg = c.validar(String(valores[c.key]), valores);
        if (msg) nuevosErrores[c.key] = msg;
      }
    });
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      return;
    }
    const limpios = Object.fromEntries(
      Object.entries(valores).map(([k, v]) => {
        if (campos.find((c) => c.key === k)?.tipo === 'numero') return [k, vacio(v) ? '' : aNumero(v)];
        return [k, typeof v === 'string' ? v.trim() : v];
      }),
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

  // `titulo`/`etiquetaGuardar`: para formularios que no son alta/edición (ej. "Copiar contrato").
  const titulo = tituloProp ?? `${editando ? 'Editar' : 'Nuevo'} ${singular}`;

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
              // `soloLectura`: dato fijo que viene de la fila de origen (ej. el plan que se copia).
              const bloqueado = (editando && c.clave) || c.soloLectura;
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
                <div key={c.key} className={`config-field${c.tipo === 'textarea' ? ' cfg-form-full' : ''}`}>
                  <label htmlFor={id}>{c.label}{c.requerido && <span className="cfg-req" aria-hidden="true"> *</span>}</label>
                  {c.tipo === 'select' && (
                    <FormSelect
                      id={id}
                      value={valores[c.key]}
                      onChange={(v) => cambiar(c.key, v)}
                      options={typeof c.options === 'function' ? c.options(valores) : c.options}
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
                  {c.tipo === 'textarea' && (
                    <textarea
                      id={id}
                      rows={c.filas ?? 5}
                      value={valores[c.key] ?? ''}
                      onChange={(e) => cambiar(c.key, e.target.value)}
                      maxLength={c.maxLength}
                      disabled={bloqueado}
                      aria-invalid={!!error}
                      aria-describedby={error ? `${id}-err` : undefined}
                    />
                  )}
                  {c.tipo === 'selector' && (
                    <div className="cfg-form-selector">
                      <input
                        id={id}
                        type="text"
                        value={valores[c.key] ?? ''}
                        onChange={(e) => cambiar(c.key, e.target.value)}
                        maxLength={c.maxLength}
                        disabled={bloqueado}
                        aria-invalid={!!error}
                        aria-describedby={error ? `${id}-err` : undefined}
                      />
                      <Button variant="outline" icon={LuSearch} aria-label={`Buscar ${c.label.toLowerCase()}`} disabled={bloqueado} onClick={() => setSelectorAbierto(c.key)} />
                    </div>
                  )}
                  {(c.tipo === 'texto' || c.tipo === 'numero') && (
                    <input
                      id={id}
                      type="text"
                      inputMode={c.tipo === 'numero' ? 'decimal' : undefined}
                      value={valores[c.key] ?? ''}
                      onChange={(e) => cambiar(c.key, e.target.value)}
                      maxLength={c.maxLength}
                      disabled={bloqueado}
                      aria-invalid={!!error}
                      aria-describedby={error ? `${id}-err` : undefined}
                      autoFocus={c === campos.find((x) => !(editando && x.clave) && (x.tipo === 'texto' || x.tipo === 'numero'))}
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
          <Button type="submit" disabled={guardando}>{etiquetaGuardar ?? (editando ? 'Guardar cambios' : `Crear ${singular}`)}</Button>
        </div>
      </form>
      {selectorAbierto && (() => {
        const sel = campos.find((c) => c.key === selectorAbierto).selector;
        return (
          <ConfigSelectorModal
            titulo={sel.titulo}
            columnas={sel.columnas}
            filas={sel.filas}
            clave={sel.clave}
            onElegir={(fila) => {
              // `completar(fila)`: otros campos que salen de la fila elegida (ej. la descripción de la tarifa).
              setValores((v) => ({ ...v, [selectorAbierto]: fila[sel.clave], ...sel.completar?.(fila) }));
              setErrores((e) => ({ ...e, [selectorAbierto]: undefined }));
              setSelectorAbierto(null);
            }}
            onClose={() => setSelectorAbierto(null)}
          />
        );
      })()}
    </div>
  );
}
