'use client';

import { useState } from 'react';
import './ConfigRegistroLicencia.css';
import Button from '@/Components/Button/Button';
import ConfigConfirmModal from '../ConfigConfirmModal/ConfigConfirmModal';
import { hayCambiosLicencia, validarLicencia } from '@/hooks/ConfigContable/licencia';
import { useLicencia } from '@/hooks/ConfigContable/useLicencia';
import { LuCircleCheck, LuSave, LuUndo2 } from 'react-icons/lu';

// Los tres campos de la pantalla original, que allí se llamaban "1", "2" y "3".
const CAMPOS = [
  { key: 'clave1', label: 'Clave 1' },
  { key: 'clave2', label: 'Clave 2', largo: true },
  { key: 'clave3', label: 'Clave 3' },
];

// Registro de licencia (Configuración → Sistemas): ficha única de tres claves.
// Cambiarlas es una acción sensible, así que guardar pide confirmación. Reusa las
// clases de layout/acciones de ConfigDatosPropietario.css (.cfg-dp-*) y los
// estilos de .config-field / textarea de ConfigModal.css y ConfigCatalogoFormModal.css.
export default function ConfigRegistroLicencia() {
  const { licencia, guardar } = useLicencia();
  return licencia ? <Ficha licencia={licencia} guardar={guardar} /> : null;
}

function Ficha({ licencia, guardar }) {
  const [borrador, setBorrador] = useState(licencia);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const modificado = hayCambiosLicencia(borrador, licencia);

  function cambiar(key, valor) {
    setBorrador((b) => ({ ...b, [key]: valor }));
    setErrores((e) => ({ ...e, [key]: undefined }));
    setErrorGeneral('');
    setGuardado(false);
  }

  function descartar() {
    setBorrador(licencia);
    setErrores({});
    setErrorGeneral('');
  }

  function handleSubmit(e) {
    e.preventDefault();
    const nuevos = validarLicencia(borrador);
    if (Object.keys(nuevos).length > 0) {
      setErrores(nuevos);
      return;
    }
    setConfirmando(true);
  }

  async function confirmarGuardado() {
    setConfirmando(false);
    setGuardando(true);
    try {
      await guardar(borrador);
      setGuardado(true);
    } catch (err) {
      setErrorGeneral(err.message || 'No se pudo guardar.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form className="cfg-dp cfg-rl" onSubmit={handleSubmit} noValidate>
      {CAMPOS.map((c) => {
        const id = `cfg-rl-${c.key}`;
        const error = errores[c.key];
        const comun = {
          id,
          value: borrador[c.key] ?? '',
          onChange: (e) => cambiar(c.key, e.target.value),
          spellCheck: false,
          autoComplete: 'off',
          'aria-invalid': !!error,
          'aria-describedby': error ? `${id}-err` : undefined,
        };
        return (
          <div key={c.key} className="config-field">
            <label htmlFor={id}>{c.label}<span className="cfg-req" aria-hidden="true"> *</span></label>
            {c.largo ? <textarea rows={8} {...comun} /> : <input type="text" {...comun} />}
            {error && <div className="cfg-field-error" id={`${id}-err`} role="alert">{error}</div>}
          </div>
        );
      })}

      {errorGeneral && <div className="cfg-form-error" role="alert">{errorGeneral}</div>}

      <div className="cfg-dp-acciones">
        <Button type="submit" icon={LuSave} disabled={guardando || !modificado}>Guardar cambios</Button>
        <Button variant="secondary" icon={LuUndo2} onClick={descartar} disabled={guardando || !modificado}>Descartar</Button>
        <span className="cfg-dp-estado" role="status">
          {guardado && !modificado && <><LuCircleCheck className="icon" aria-hidden="true" />Licencia guardada</>}
        </span>
      </div>

      {confirmando && (
        <ConfigConfirmModal
          title="Cambiar el registro de licencia"
          message="Vas a cambiar las claves de la licencia. Si no son válidas, el sistema podría dejar de funcionar."
          confirmLabel="Guardar licencia"
          onConfirm={confirmarGuardado}
          onClose={() => setConfirmando(false)}
        />
      )}
    </form>
  );
}
