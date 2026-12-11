'use client';

import './IndicadoresDisponibilidad.css';
import { LuCircleAlert, LuCircleCheck, LuCircleX, LuLoader } from 'react-icons/lu';

// Estilos del banner (.mag-banner*) en Multiagendamiento/shared/shared.css.
const ESTADO = {
  completa: { clase: 'success', icono: LuCircleCheck, titulo: 'Disponibilidad completa', texto: () => 'Todas las fechas se pueden programar.' },
  parcial: { clase: 'warn', icono: LuCircleAlert, titulo: 'Disponibilidad parcial', texto: (r) => `${r.conflictos === 1 ? 'La fecha con conflicto no se creará' : `Las ${r.conflictos} fechas con conflicto no se crearán`} ni se reasignará a otro horario. ${r.disponibles === 1 ? 'Se programará la única disponible.' : `Se programarán las ${r.disponibles} disponibles.`}` },
  ninguna: { clase: 'danger', icono: LuCircleX, titulo: 'Sin disponibilidad', texto: () => 'Ninguna fecha se puede programar con esta configuración.' },
  validando: { clase: 'info', icono: LuLoader, titulo: 'Validando…', texto: () => 'Consultando la agenda de los profesionales.' },
};

export default function IndicadoresDisponibilidad({ resumen, silencioso = false }) {
  const e = ESTADO[resumen?.estado] ?? ESTADO.validando;
  const Icono = e.icono;
  return (
    <>
      <div className="mag-indicadores">
        <div className="mag-indicador"><span className="mag-indicador-n">{resumen?.solicitadas ?? 0}</span><span className="mag-indicador-l">Citas solicitadas</span></div>
        <div className="mag-indicador ok"><span className="mag-indicador-n">{resumen?.disponibles ?? 0}</span><span className="mag-indicador-l">Disponibles</span></div>
        <div className="mag-indicador mal"><span className="mag-indicador-n">{resumen?.conflictos ?? 0}</span><span className="mag-indicador-l">Con conflictos</span></div>
      </div>
      <div className={`mag-banner ${e.clase}`} role={silencioso ? undefined : 'status'}>
        <Icono className="icon" aria-hidden="true" />
        <div className="mag-banner-body"><span className="mag-banner-title">{e.titulo}</span><span>{e.texto(resumen)}</span></div>
      </div>
    </>
  );
}
