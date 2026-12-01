'use client';

import { useRef, useState } from 'react';
import './ConfigDatosPropietario.css';
import Button from '@/Components/Button/Button';
import { hayCambios, validarDatosPropietario } from '@/hooks/ConfigContable/datosPropietario';
import { useDatosPropietario } from '@/hooks/ConfigContable/useDatosPropietario';
import { LuCircleCheck, LuEye, LuSave, LuUndo2 } from 'react-icons/lu';

// Campos de solo lectura (nit, razón social, ciudad) y editables de la ficha, en
// el orden de la pantalla original. `ancho: 'completo'` ocupa las dos columnas.
const CAMPOS = [
  { key: 'nit', label: 'Nit', lectura: true },
  { key: 'razonSocial', label: 'Razón social', lectura: true, ancho: 'completo' },
  { key: 'direccion', label: 'Dirección', requerido: true, ancho: 'completo', maxLength: 100 },
  { key: 'telefonos', label: 'Teléfonos', requerido: true, maxLength: 40 },
  { key: 'ciudad', label: 'Ciudad', lectura: true },
  { key: 'idSgsss', label: 'Id. SGSSS', requerido: true, maxLength: 20 },
  { key: 'idTercero', label: 'Id. tercero', maxLength: 20 },
  { key: 'ubicaLogo', label: 'Ubicación del logo', ancho: 'completo', maxLength: 200, examinar: true },
];

// Ficha única de datos del propietario (Configuración → Sistemas). Nit, razón
// social y ciudad se muestran pero no se editan; el resto se guarda con el botón
// (no al escribir) y se puede descartar. Estilos de campos: .config-field.
export default function ConfigDatosPropietario() {
  const { datos, guardar } = useDatosPropietario();
  return datos ? <Ficha key={datos.nit} datos={datos} guardar={guardar} /> : null;
}

function Ficha({ datos, guardar }) {
  const [borrador, setBorrador] = useState(datos);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const archivoRef = useRef(null);
  const modificado = hayCambios(borrador, datos);

  function cambiar(key, valor) {
    setBorrador((b) => ({ ...b, [key]: valor }));
    setErrores((e) => ({ ...e, [key]: undefined }));
    setErrorGeneral('');
    setGuardado(false);
  }

  // Abre el explorador (input file oculto) y deja en el campo el archivo elegido.
  // El navegador solo entrega el nombre, no la ruta completa; se limpia el input
  // para poder volver a elegir el mismo archivo.
  function elegirArchivo(key, e) {
    const archivo = e.target.files?.[0];
    if (archivo) cambiar(key, archivo.name);
    e.target.value = '';
  }

  function descartar() {
    setBorrador(datos);
    setErrores({});
    setErrorGeneral('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nuevos = validarDatosPropietario(borrador);
    if (Object.keys(nuevos).length > 0) {
      setErrores(nuevos);
      return;
    }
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
    <form className="cfg-dp" onSubmit={handleSubmit} noValidate>
      <div className="cfg-dp-grid">
        {CAMPOS.map((c) => {
          const id = `cfg-dp-${c.key}`;
          const error = errores[c.key];
          return (
            <div key={c.key} className={`config-field${c.ancho === 'completo' ? ' cfg-dp-full' : ''}`}>
              <label htmlFor={id}>
                {c.label}
                {c.requerido && <span className="cfg-req" aria-hidden="true"> *</span>}
                {c.lectura && <span className="cfg-dp-lectura"> (solo lectura)</span>}
              </label>
              <div className={c.examinar ? 'cfg-dp-con-boton' : undefined}>
                <input
                  id={id}
                  type="text"
                  value={borrador[c.key] ?? ''}
                  onChange={(e) => cambiar(c.key, e.target.value)}
                  readOnly={c.lectura}
                  maxLength={c.maxLength}
                  aria-invalid={!!error}
                  aria-describedby={error ? `${id}-err` : undefined}
                />
                {c.examinar && (
                  <>
                    <button
                      type="button"
                      className="cfg-dp-examinar"
                      aria-label="Elegir imagen del logo"
                      title="Elegir imagen del logo"
                      onClick={() => archivoRef.current?.click()}
                    >
                      <LuEye className="icon" aria-hidden="true" />
                    </button>
                    <input
                      ref={archivoRef}
                      type="file"
                      accept="image/*"
                      className="cfg-dp-archivo"
                      tabIndex={-1}
                      aria-hidden="true"
                      onChange={(e) => elegirArchivo(c.key, e)}
                    />
                  </>
                )}
              </div>
              {error && <div className="cfg-field-error" id={`${id}-err`} role="alert">{error}</div>}
            </div>
          );
        })}
      </div>

      {errorGeneral && <div className="cfg-form-error" role="alert">{errorGeneral}</div>}

      <div className="cfg-dp-acciones">
        <Button type="submit" icon={LuSave} disabled={guardando || !modificado}>Guardar cambios</Button>
        <Button variant="secondary" icon={LuUndo2} onClick={descartar} disabled={guardando || !modificado}>Descartar</Button>
        <span className="cfg-dp-estado" role="status">
          {guardado && !modificado && <><LuCircleCheck className="icon" aria-hidden="true" />Cambios guardados</>}
        </span>
      </div>
    </form>
  );
}
