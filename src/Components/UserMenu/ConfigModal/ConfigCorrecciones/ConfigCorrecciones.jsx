'use client';

import { useState } from 'react';
import './ConfigCorrecciones.css';
import ConfigCorreccionAutorizacionModal from '../ConfigCorreccionAutorizacionModal/ConfigCorreccionAutorizacionModal';
import { CORRECCIONES, formatoFechaHora } from '@/hooks/ConfigContable/correcciones';
import { correccionesService } from '@/hooks/ConfigContable/correccionesService';
import { useAutorizaciones } from '@/hooks/ConfigContable/useAutorizaciones';
import { LuCircleCheck, LuInfo, LuPrinter } from 'react-icons/lu';

// Pantalla "Correcciones y estados" (Configuración → Sistemas): a la izquierda
// las correcciones que se pueden aplicar; a la derecha, lo aplicado en esta
// sesión (la pantalla original dejaba ese panel vacío). Cada corrección abre su
// propio modal; hoy solo existe "Permitir imprimir más autorizaciones".
export default function ConfigCorrecciones() {
  const autorizaciones = useAutorizaciones();
  const [abierta, setAbierta] = useState(null); // id de la corrección abierta
  const [registro, setRegistro] = useState([]); // lo aplicado, la más reciente primero
  const correccion = CORRECCIONES.find((c) => c.id === abierta);

  async function aplicar(noAutorizacion) {
    const r = await correccionesService.permitirImprimirMas(noAutorizacion);
    setRegistro((prev) => [{ ...r, id: `${r.noAutorizacion}-${prev.length}`, correccion: correccion.label }, ...prev]);
  }

  return (
    <div className="cfg-co">
      <section className="cfg-co-panel" aria-labelledby="cfg-co-lista">
        <h4 className="cfg-co-titulo" id="cfg-co-lista">Correcciones</h4>
        <ul className="cfg-co-lista">
          {CORRECCIONES.map((c) => (
            <li key={c.id}>
              <button type="button" className="cfg-co-item" onClick={() => setAbierta(c.id)}>
                <LuPrinter className="icon" aria-hidden="true" />
                <span>
                  <span className="cfg-co-item-label">{c.label}</span>
                  <span className="cfg-co-item-desc">{c.descripcion}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="cfg-co-panel" aria-labelledby="cfg-co-registro">
        <h4 className="cfg-co-titulo" id="cfg-co-registro">Aplicadas en esta sesión</h4>
        <div aria-live="polite">
          {registro.length === 0 && <p className="cfg-co-vacio">Aún no se ha aplicado ninguna corrección.</p>}
          <ul className="cfg-co-registro">
            {registro.map((r) => (
              <li key={r.id} className="cfg-co-entrada">
                {r.yaPermitida
                  ? <LuInfo className="icon neutro" aria-hidden="true" />
                  : <LuCircleCheck className="icon ok" aria-hidden="true" />}
                <span>
                  <strong>{r.correccion}</strong> · autorización {r.noAutorizacion}
                  {r.yaPermitida && ' (ya estaba permitida)'}
                  <span className="cfg-co-hora">{formatoFechaHora(r.momento)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {correccion && (
        <ConfigCorreccionAutorizacionModal
          titulo={correccion.label}
          autorizaciones={autorizaciones}
          onAplicar={aplicar}
          onClose={() => setAbierta(null)}
        />
      )}
    </div>
  );
}
