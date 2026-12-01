'use client';

import { useState } from 'react';
import './ConfigLogSeguridad.css';
import Button from '@/Components/Button/Button';
import DatePicker from '@/Components/DatePicker/DatePicker';
import { formatoFechaHora } from '@/hooks/ConfigContable/correcciones';
import { claveEntrada, detalleDeTransaccion, filtrarLog } from '@/hooks/ConfigContable/logSeguridad';
import { useLogSeguridad } from '@/hooks/ConfigContable/useLogSeguridad';
import { LuSearch } from 'react-icons/lu';

// Estilos de tabla/contenedor: .cfg-cat-* (ConfigCatalogo.css); campos: .config-field (ConfigModal.css).
const VACIO = { tabla: '', fechaInicial: '', usuario: '', campo: '' };

// Pantalla "Log de seguridad" (Configuración → Sistemas → Seguridad), réplica de
// "Browse the SLOG File": filtros Tabla/Fecha inicial/Usuario/Campo con "Buscar",
// los cambios registrados arriba y, al elegir uno, los ítems de su transacción
// con el valor anterior y el nuevo. Solo lectura. La pantalla original mostraba
// un error de archivo no abierto: aquí no se replica.
export default function ConfigLogSeguridad() {
  const entradas = useLogSeguridad();
  const [borrador, setBorrador] = useState(VACIO);
  const [aplicados, setAplicados] = useState(VACIO);
  const [seleccion, setSeleccion] = useState(null); // clave de la entrada elegida

  const filas = filtrarLog(entradas, aplicados);
  const elegida = filas.find((e) => claveEntrada(e) === seleccion);
  const detalle = detalleDeTransaccion(entradas, elegida?.idTransaccion);
  const cambiar = (k, v) => setBorrador((b) => ({ ...b, [k]: v }));

  function buscar(e) {
    e.preventDefault();
    setAplicados(borrador);
    setSeleccion(null);
  }

  const onFila = (clave) => ({
    tabIndex: 0,
    'aria-current': clave === seleccion ? 'true' : undefined,
    onClick: () => setSeleccion(clave),
    onKeyDown: (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); setSeleccion(clave); }
    },
  });

  return (
    <div className="cfg-lg">
      <form className="cfg-lg-filtros" onSubmit={buscar}>
        <div className="config-field">
          <label htmlFor="cfg-lg-tabla">Tabla</label>
          <input id="cfg-lg-tabla" type="text" value={borrador.tabla} onChange={(e) => cambiar('tabla', e.target.value)} />
        </div>
        <div className="config-field">
          <label htmlFor="cfg-lg-fecha">Fecha inicial</label>
          <DatePicker
            id="cfg-lg-fecha"
            value={borrador.fechaInicial}
            onChange={(iso) => cambiar('fechaInicial', iso)}
            ariaLabel="Fecha inicial"
            clearable
            triggerClassName="cfg-date-trigger"
          />
        </div>
        <div className="config-field">
          <label htmlFor="cfg-lg-usuario">Usuario</label>
          <input id="cfg-lg-usuario" type="text" value={borrador.usuario} onChange={(e) => cambiar('usuario', e.target.value)} />
        </div>
        <div className="config-field">
          <label htmlFor="cfg-lg-campo">Campo</label>
          <input id="cfg-lg-campo" type="text" value={borrador.campo} onChange={(e) => cambiar('campo', e.target.value)} />
        </div>
        <Button type="submit" icon={LuSearch}>Buscar</Button>
      </form>

      <div className="cfg-cat-tablewrap">
        <table className="cfg-cat-table">
          <caption className="cfg-lg-caption">Cambios registrados</caption>
          <thead>
            <tr>
              <th scope="col">ID transacción</th>
              <th scope="col" className="cfg-num">Ítem</th>
              <th scope="col">Fecha</th>
              <th scope="col">Campo</th>
              <th scope="col">Tabla</th>
              <th scope="col">Operación</th>
              <th scope="col">Usuario</th>
              <th scope="col">Nombre usuario</th>
            </tr>
          </thead>
          <tbody>
            {filas.length === 0 && (
              <tr><td colSpan={8} className="cfg-lg-vacio">No hay cambios que coincidan con la búsqueda.</td></tr>
            )}
            {filas.map((f) => (
              <tr key={claveEntrada(f)} {...onFila(claveEntrada(f))}>
                <td>{f.idTransaccion}</td>
                <td className="cfg-num">{f.item}</td>
                <td className="cfg-lg-nowrap">{formatoFechaHora(new Date(f.fecha))}</td>
                <td>{f.campo}</td>
                <td>{f.tabla}</td>
                <td>{f.operacion}</td>
                <td>{f.usuario}</td>
                <td>{f.nombreUsuario}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="cfg-cat-tablewrap">
        <table className="cfg-cat-table cfg-lg-detalle">
          <caption className="cfg-lg-caption">
            {elegida ? `Detalle de la transacción ${elegida.idTransaccion}` : 'Detalle de la transacción'}
          </caption>
          <thead>
            <tr>
              <th scope="col" className="cfg-num">Ítem</th>
              <th scope="col">Campo</th>
              <th scope="col">Valor anterior</th>
              <th scope="col">Valor nuevo</th>
            </tr>
          </thead>
          <tbody>
            {detalle.length === 0 && (
              <tr><td colSpan={4} className="cfg-lg-vacio">Selecciona un cambio para ver el detalle de su transacción.</td></tr>
            )}
            {detalle.map((d) => (
              <tr key={claveEntrada(d)} className={claveEntrada(d) === seleccion ? 'cfg-fila-sel' : undefined}>
                <td className="cfg-num">{d.item}</td>
                <td>{d.campo}</td>
                <td>{d.valorAnterior || '—'}</td>
                <td>{d.valorNuevo || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
