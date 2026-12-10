'use client';

import './PasoContratacion.css';
import { fechaLabel } from '@/hooks/Multiagendamiento/fechasISO';
import { AREA, SEDE } from '@/hooks/Multiagendamiento/mockMultiagendamiento';
import { listarContratos } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { useCargaAsync } from '@/hooks/Multiagendamiento/useCargaAsync';

export default function PasoContratacion({ borrador, actualizar }) {
  const regimenId = borrador.regimen?.id ?? '';
  const { datos } = useCargaAsync(() => listarContratos({ regimenId }), `ct-${regimenId}`);
  const p = borrador.paciente;

  return (
    <>
      <dl className="mag-ro mag-card">
        <div><dt>Sede</dt><dd>{SEDE}</dd></div>
        <div><dt>Administradora</dt><dd>{borrador.regimen?.id}</dd></div>
        <div><dt>ID. Afiliado</dt><dd>{p?.documento}</dd></div>
        <div><dt>Área</dt><dd>{AREA}</dd></div>
        <div><dt>Especialidad</dt><dd>{borrador.especialidad?.nombre}</dd></div>
        <div><dt>Régimen</dt><dd>{borrador.regimen?.nombre}</dd></div>
      </dl>
      <div className="mag-table-wrap">
        <table className="mag-table" aria-label="Contratos vigentes">
          <thead><tr><th style={{ width: 44 }} aria-label="Elegir" /><th style={{ width: 100 }}>ID</th><th style={{ width: 120 }}>N° contrato</th><th>Contrato</th><th style={{ width: 160 }}>Vigente hasta</th></tr></thead>
          <tbody>
            {(datos ?? []).map((c) => {
              const on = borrador.contrato?.id === c.id;
              const elegir = () => actualizar?.({ type: 'contrato', valor: { id: c.id, numero: c.numero, nombre: c.nombre } });
              return (
                <tr key={c.id} className={`mag-sel${on ? ' on' : ''}`} onClick={elegir}>
                  <td><input type="radio" className="mag-radio" name="contrato" checked={on} onChange={elegir} aria-label={`Elegir contrato ${c.numero}`} /></td>
                  <td className="mag-muted">{c.id}</td>
                  <td>{c.numero}</td>
                  <td className="mag-strong">{c.nombre}</td>
                  <td>{fechaLabel(c.vigenciaHasta)}</td>
                </tr>
              );
            })}
            {datos?.length === 0 && (<tr><td colSpan={5} className="mag-muted">No hay contratos vigentes para este régimen.</td></tr>)}
          </tbody>
        </table>
      </div>
    </>
  );
}
