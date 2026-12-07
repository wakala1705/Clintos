'use client';

import { useEffect, useId, useState } from 'react';
import './ConfigServicioMultiplesPlanes.css';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import Button from '@/Components/Button/Button';
import FormSelect from '@/Components/FormSelect/FormSelect';
import { AREAS_FUNCIONALES_SEED } from '@/hooks/ConfigContable/mockConfigContable';
import { generarCoberturas } from '@/hooks/ConfigContable/serviciosMultiplesPlanes';
import { LuLayers, LuPlus, LuTrash2 } from 'react-icons/lu';

// Tabla corta de selección (planes o áreas): un select para agregar y una lista
// con "quitar" por fila. Tablas/andamiaje: .cfg-cat-table y ../shared/shared.css.
function ListaSeleccion({ titulo, columnas, opciones, elegidos, onAgregar, onQuitar, placeholder }) {
  const [pendiente, setPendiente] = useState('');
  const libres = opciones.filter((o) => !elegidos.some((e) => e.value === o.value));
  return (
    <section className="cfg-smp-lista" aria-label={titulo}>
      <div className="cfg-smp-lista-head">
        <h4 className="cfg-det-title">{titulo}</h4>
        <div className="cfg-smp-agregar">
          <FormSelect value={pendiente} onChange={setPendiente} options={libres} placeholder={placeholder} ariaLabel={placeholder} />
          <Button
            size="sm"
            icon={LuPlus}
            disabled={!pendiente}
            onClick={() => { onAgregar(pendiente); setPendiente(''); }}
          >
            Agregar
          </Button>
        </div>
      </div>
      <div className="cfg-cat-tablewrap cfg-smp-tablewrap">
        <table className="cfg-cat-table">
          <thead>
            <tr>
              {columnas.map((c) => <th key={c} scope="col">{c}</th>)}
              <th scope="col" className="cfg-col-accion"><span className="cfg-sr">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {elegidos.length === 0 && (
              <tr><td colSpan={columnas.length + 1}><p className="cfg-cat-vacio">Aún no hay registros.</p></td></tr>
            )}
            {elegidos.map((e) => (
              <tr key={e.value}>
                <td>{e.id}</td>
                <td>{e.descripcion}</td>
                <td className="cfg-col-accion">
                  <Button variant="outline" size="sm" icon={LuTrash2} aria-label={`Quitar ${e.id}`} onClick={() => onQuitar(e.value)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// "Conf. servicio en varios planes": define un servicio y, para los planes y áreas
// funcionales elegidos, "Generar" le crea la cobertura en cada combinación
// (plan × área) que todavía no la tenga. La lógica está en
// @/hooks/ConfigContable/serviciosMultiplesPlanes.js.
export default function ConfigServicioMultiplesPlanes({ planes, onActualizar, onClose }) {
  const titleId = useId();
  const [idServicio, setIdServicio] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [idsPlanes, setIdsPlanes] = useState([]);
  const [idsAreas, setIdsAreas] = useState([]);
  const [generando, setGenerando] = useState(false);
  const [resultado, setResultado] = useState('');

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

  const opcionesPlanes = planes.map((p) => ({ value: p.idPlan, id: p.idPlan, descripcion: p.nombre, label: `${p.idPlan} · ${p.nombre}` }));
  const opcionesAreas = AREAS_FUNCIONALES_SEED.map((a) => ({ value: a.id, id: a.id, descripcion: a.nombre, label: `${a.id} · ${a.nombre}` }));
  const puedeGenerar = idServicio.trim() && idsPlanes.length > 0 && idsAreas.length > 0 && !generando;

  async function generar() {
    setGenerando(true);
    try {
      const { cambios, creadas, existentes } = generarCoberturas({
        planes, idsPlanes, idsAreas, idServicio: idServicio.trim(), descripcion: descripcion.trim(),
      });
      for (const { original, nuevo } of cambios) {
        await onActualizar(original, nuevo);
      }
      setResultado(`Se crearon ${creadas} ${creadas === 1 ? 'cobertura' : 'coberturas'}${existentes ? ` (${existentes} ya existían)` : ''}.`);
    } finally {
      setGenerando(false);
    }
  }

  return (
    <div className="cfg-overlay" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cfg-modal cfg-smp" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <ModalHeader icon={LuLayers} tone="primary" title="Configurar un servicio en varios planes" titleId={titleId} onClose={onClose} />
        <div className="cfg-modal-body cfg-smp-body">
          <div className="cfg-smp-servicio">
            <div className="config-field">
              <label htmlFor="cfg-smp-servicio">Id. servicio<span className="cfg-req" aria-hidden="true"> *</span></label>
              <input id="cfg-smp-servicio" type="text" maxLength={15} value={idServicio} onChange={(e) => { setIdServicio(e.target.value); setResultado(''); }} autoFocus />
            </div>
            <div className="config-field">
              <label htmlFor="cfg-smp-desc">Descripción</label>
              <input id="cfg-smp-desc" type="text" value={descripcion} onChange={(e) => { setDescripcion(e.target.value); setResultado(''); }} />
            </div>
          </div>
          <div className="cfg-smp-listas">
            <ListaSeleccion
              titulo="Planes"
              columnas={['Id. plan', 'Descripción']}
              placeholder="Selecciona un plan"
              opciones={opcionesPlanes}
              elegidos={opcionesPlanes.filter((o) => idsPlanes.includes(o.value))}
              onAgregar={(v) => { setIdsPlanes((l) => [...l, v]); setResultado(''); }}
              onQuitar={(v) => setIdsPlanes((l) => l.filter((x) => x !== v))}
            />
            <ListaSeleccion
              titulo="Áreas funcionales"
              columnas={['Id. área', 'Descripción']}
              placeholder="Selecciona un área"
              opciones={opcionesAreas}
              elegidos={opcionesAreas.filter((o) => idsAreas.includes(o.value))}
              onAgregar={(v) => { setIdsAreas((l) => [...l, v]); setResultado(''); }}
              onQuitar={(v) => setIdsAreas((l) => l.filter((x) => x !== v))}
            />
          </div>
          {resultado && <div className="cfg-smp-resultado" role="status">{resultado}</div>}
        </div>
        <div className="cfg-modal-footer">
          <Button variant="secondary" onClick={onClose}>Cerrar</Button>
          <Button onClick={generar} disabled={!puedeGenerar}>Generar</Button>
        </div>
      </div>
    </div>
  );
}
