'use client';

import { useMemo, useState } from 'react';
import './ConfigValidarEstructuras.css';
import Button from '@/Components/Button/Button';
import SearchField from '@/Components/SearchField/SearchField';
import {
  filtrarTablas, MODOS_VERIFICACION, porcentaje, TABLAS_ESTRUCTURA,
} from '@/hooks/ConfigContable/validarEstructuras';
import { useVerificacionEstructuras } from '@/hooks/ConfigContable/useVerificacionEstructuras';
import { LuBan, LuCircleAlert, LuCircleCheck, LuDatabase, LuScanSearch } from 'react-icons/lu';

// Pantalla "Validar estructuras" (Configuración → Sistemas): recorre las tablas
// del sistema y verifica su estructura, solo o leyendo también sus registros.
// La tabla (tabla, cabecera, scroll) reusa las clases .cfg-cat-* de
// ConfigCatalogo.css. Mientras corre, "Tabla : X" muestra la que se verifica;
// en reposo, la fila elegida en la lista.
export default function ConfigValidarEstructuras() {
  const {
    resultados, actual, hechas, corriendo, iniciar, detener,
  } = useVerificacionEstructuras(TABLAS_ESTRUCTURA);
  const [busqueda, setBusqueda] = useState('');
  const [seleccion, setSeleccion] = useState(TABLAS_ESTRUCTURA[0]);
  const [modo, setModo] = useState(null); // último modo ejecutado

  const visibles = useMemo(() => filtrarTablas(TABLAS_ESTRUCTURA, busqueda), [busqueda]);
  const total = TABLAS_ESTRUCTURA.length;
  const pct = porcentaje(hechas, total);
  const conErrores = Object.values(resultados).filter((r) => !r.ok).length;
  const mostrada = actual ?? seleccion;

  function ejecutar(m) {
    setModo(m);
    iniciar(m);
  }

  function estado(nombre) {
    const r = resultados[nombre];
    if (r) {
      return r.ok
        ? <span className="cfg-ve-estado ok"><LuCircleCheck className="icon" aria-hidden="true" />Correcta</span>
        : <span className="cfg-ve-estado error"><LuCircleAlert className="icon" aria-hidden="true" />{r.mensaje || 'Con diferencias'}</span>;
    }
    return nombre === actual
      ? <span className="cfg-ve-estado en-curso">Verificando…</span>
      : <span className="cfg-ve-estado pendiente">—</span>;
  }

  return (
    <div className="cfg-ve">
      <h4 className="cfg-ve-tabla" aria-live="polite">
        Tabla : <strong>{mostrada ?? '—'}</strong>
      </h4>

      <div
        className="cfg-ve-progreso"
        role="progressbar"
        aria-label="Progreso de la verificación"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div className="cfg-ve-progreso-barra" style={{ width: `${pct}%` }} />
      </div>

      <SearchField
        value={busqueda}
        onChange={setBusqueda}
        placeholder="Buscar tabla"
        ariaLabel="Buscar tabla"
        className="cfg-ve-search"
      />

      <div className="cfg-cat-tablewrap">
        <table className="cfg-cat-table">
          <thead>
            <tr>
              <th scope="col"><span className="cfg-ve-th">Nombre tabla</span></th>
              <th scope="col"><span className="cfg-ve-th">Estado</span></th>
            </tr>
          </thead>
          <tbody>
            {visibles.length === 0 && (
              <tr>
                <td colSpan={2}><p className="cfg-cat-vacio">Ninguna tabla coincide con la búsqueda.</p></td>
              </tr>
            )}
            {visibles.map((nombre) => (
              <tr
                key={nombre}
                className={nombre === mostrada ? 'cfg-fila-sel' : undefined}
                aria-current={nombre === seleccion ? 'true' : undefined}
                tabIndex={0}
                onClick={() => setSeleccion(nombre)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSeleccion(nombre);
                  }
                }}
              >
                <td>{nombre}</td>
                <td>{estado(nombre)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="cfg-cat-footer" aria-live="polite">
        {corriendo && `Verificando ${hechas + 1} de ${total}…`}
        {!corriendo && hechas > 0 && (
          conErrores === 0
            ? `${modo ? MODOS_VERIFICACION[modo] : 'Verificación'}: ${hechas} de ${total} tablas correctas.`
            : `${conErrores} ${conErrores === 1 ? 'tabla con diferencias' : 'tablas con diferencias'} de ${hechas} verificadas.`
        )}
        {!corriendo && hechas === 0 && `${total} tablas`}
      </div>

      <div className="cfg-ve-acciones">
        {corriendo
          ? <Button variant="danger-outline" icon={LuBan} onClick={detener}>Detener</Button>
          : (
            <>
              <Button variant="outline" icon={LuScanSearch} onClick={() => ejecutar('estructura')}>
                {MODOS_VERIFICACION.estructura}
              </Button>
              <Button variant="outline" icon={LuDatabase} onClick={() => ejecutar('lectura')}>
                {MODOS_VERIFICACION.lectura}
              </Button>
            </>
          )}
      </div>
    </div>
  );
}
