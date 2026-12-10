'use client';

import './ResumenRecurrencia.css';
import { LuListChecks } from 'react-icons/lu';
import Badge from '@/Components/Badge/Badge';
import { listaDias, textoFrecuencia, textoHorario, textoPeriodo } from '@/hooks/Multiagendamiento/formato';
import { contarFechas } from '@/hooks/Multiagendamiento/recurrencia';

// Resumen compacto de la recurrencia + conteo en vivo de fechas candidatas.
export default function ResumenRecurrencia({ recurrencia, servicio }) {
  const n = contarFechas(recurrencia);
  const completa = n > 0;
  return (
    <div className="mag-resumen-rec" aria-live="polite">
      <LuListChecks className="icon" aria-hidden="true" />
      <div className="mag-resumen-rec-txt">
        {completa ? (
          <>
            <strong>{textoFrecuencia(recurrencia.intervaloSemanas)} · {listaDias(recurrencia.dias)}</strong>
            <span>{textoHorario(recurrencia)} · {textoPeriodo(recurrencia)}</span>
            {servicio && <span className="mag-muted">{servicio.nombre} · {servicio.duracionMin} min</span>}
          </>
        ) : (
          <span>Completa la configuración para estimar las fechas.</span>
        )}
      </div>
      <Badge tone={completa ? 'info' : 'neutral'}>≈ {n} {n === 1 ? 'fecha candidata' : 'fechas candidatas'}</Badge>
    </div>
  );
}
