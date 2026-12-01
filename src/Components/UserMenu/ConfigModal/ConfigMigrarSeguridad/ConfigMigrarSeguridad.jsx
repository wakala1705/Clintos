'use client';

import { useEffect, useRef, useState } from 'react';
import './ConfigMigrarSeguridad.css';
import Button from '@/Components/Button/Button';
import { MIGRACIONES, errorClave, resumenMigracion } from '@/hooks/ConfigContable/migrarSeguridad';
import { migrarSeguridadService } from '@/hooks/ConfigContable/migrarSeguridadService';
import { LuCircleCheck, LuDatabase, LuUsers, LuZap } from 'react-icons/lu';

// Campos/labels: .config-field, .cfg-field-error (ConfigModal.css / ConfigCatalogoFormModal.css).

// Pantalla "Migrar seguridad" (Configuración → Sistemas → Seguridad): se valida
// la clave de acceso y solo entonces se habilitan las dos migraciones (seguridad
// a Agilizo / usuarios). "Usuario" muestra el que se está migrando.
export default function ConfigMigrarSeguridad() {
  const [clave, setClave] = useState('');
  const [error, setError] = useState('');
  const [validada, setValidada] = useState(false);
  const [validando, setValidando] = useState(false);
  const [migrando, setMigrando] = useState(null); // tipo en curso
  const [usuario, setUsuario] = useState('');
  const [resultado, setResultado] = useState('');
  const desmontado = useRef(false);

  useEffect(() => {
    desmontado.current = false;
    return () => { desmontado.current = true; };
  }, []);

  async function validar(e) {
    e.preventDefault();
    const err = errorClave(clave);
    if (err) { setError(err); return; }
    setValidando(true);
    const ok = await migrarSeguridadService.validarClave(clave);
    if (desmontado.current) return;
    setValidando(false);
    setValidada(ok);
    setError(ok ? '' : 'La clave de acceso no es correcta.');
  }

  async function migrar(tipo) {
    setMigrando(tipo);
    setResultado('');
    setUsuario('');
    const total = await migrarSeguridadService.migrar(tipo, (u) => setUsuario(u), () => desmontado.current);
    if (desmontado.current) return;
    setMigrando(null);
    setUsuario('');
    setResultado(resumenMigracion(tipo, total));
  }

  const bloqueado = !validada || !!migrando;

  return (
    <div className="cfg-ms">
      <form className="cfg-ms-clave" onSubmit={validar} noValidate>
        <div className="config-field">
          <label htmlFor="cfg-ms-clave">Clave de acceso</label>
          <input
            id="cfg-ms-clave"
            type="password"
            autoComplete="off"
            value={clave}
            onChange={(e) => { setClave(e.target.value); setError(''); setValidada(false); setResultado(''); }}
            disabled={!!migrando}
            aria-invalid={!!error}
            aria-describedby={error ? 'cfg-ms-clave-err' : undefined}
          />
          {error && <div className="cfg-field-error" id="cfg-ms-clave-err" role="alert">{error}</div>}
        </div>
        <Button type="submit" variant="outline" icon={LuZap} disabled={validando || !!migrando}>Validar</Button>
        {validada && (
          <span className="cfg-ms-ok"><LuCircleCheck className="icon" aria-hidden="true" /> Clave validada</span>
        )}
      </form>

      <div className="cfg-ms-acciones">
        <Button variant="outline" icon={LuDatabase} disabled={bloqueado} onClick={() => migrar('seguridad')}>
          {MIGRACIONES.seguridad.label}
        </Button>
        <Button variant="outline" icon={LuUsers} disabled={bloqueado} onClick={() => migrar('usuarios')}>
          {MIGRACIONES.usuarios.label}
        </Button>
      </div>

      <div className="config-field cfg-ms-usuario">
        <label htmlFor="cfg-ms-usuario">Usuario</label>
        <input id="cfg-ms-usuario" type="text" value={usuario} readOnly tabIndex={-1} />
      </div>

      <div aria-live="polite" className="cfg-ms-resultado">{resultado}</div>
    </div>
  );
}
