'use client';

import './SelectorDiaMes.css';
import ChipFilter from '@/Components/ChipFilter/ChipFilter';
import FormSelect from '@/Components/FormSelect/FormSelect';
import { DIAS_NOMBRE } from '@/hooks/Multiagendamiento/fechasISO';
import { ORDINALES } from '@/hooks/Multiagendamiento/formato';

const DIAS_MES = Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: `Día ${i + 1}` }));
const OPC_ORDINAL = ORDINALES.map((o) => ({ value: String(o.value), label: o.label }));
const OPC_DIA_SEMANA = DIAS_NOMBRE.map((nombre, i) => ({ value: String(i), label: nombre }));

// Día del mes de una recurrencia mensual: un día fijo (1–31) o el N-ésimo día
// de la semana del mes ("segundo martes", "último viernes"). `diaInicial` es
// el día de la fecha inicial: se usa para proponer el valor al cambiar de modo.
// .mag-field / .mag-hint / .mag-error se estilan en shared/shared.css.
export default function SelectorDiaMes({ mensual, diaInicial, onChange, error }) {
  const m = mensual ?? { modo: 'dia-mes', dia: diaInicial };

  function cambiarModo(modo) {
    if (modo === m.modo) return;
    if (modo === 'dia-mes') onChange?.({ modo, dia: diaInicial });
    else onChange?.({ modo, ordinal: Math.min(Math.ceil(diaInicial / 7), 4), diaSemana: 0 });
  }

  return (
    <div className="mag-diames">
      <div className="chip-group segmented" role="group" aria-label="Cómo se elige el día del mes">
        <ChipFilter variant="segmented" active={m.modo === 'dia-mes'} aria-pressed={m.modo === 'dia-mes'} onClick={() => cambiarModo('dia-mes')}>Día del mes</ChipFilter>
        <ChipFilter variant="segmented" active={m.modo === 'dia-semana'} aria-pressed={m.modo === 'dia-semana'} onClick={() => cambiarModo('dia-semana')}>Día de la semana</ChipFilter>
      </div>

      {m.modo === 'dia-mes' ? (
        <div className="mag-field mag-diames-campo">
          <label htmlFor="mag-dia-mes">Día<span className="mag-req">*</span></label>
          <FormSelect id="mag-dia-mes" value={String(m.dia)} options={DIAS_MES} onChange={(v) => onChange?.({ modo: 'dia-mes', dia: Number(v) })} />
          {m.dia > 28 && <p className="mag-hint">Los meses sin el día {m.dia} usan su último día.</p>}
        </div>
      ) : (
        <div className="mag-row">
          <div className="mag-field mag-diames-campo">
            <label htmlFor="mag-ordinal">Semana<span className="mag-req">*</span></label>
            <FormSelect id="mag-ordinal" value={String(m.ordinal)} options={OPC_ORDINAL} onChange={(v) => onChange?.({ ...m, ordinal: Number(v) })} />
          </div>
          <div className="mag-field mag-diames-campo">
            <label htmlFor="mag-dia-semana">Día<span className="mag-req">*</span></label>
            <FormSelect id="mag-dia-semana" value={String(m.diaSemana)} options={OPC_DIA_SEMANA} onChange={(v) => onChange?.({ ...m, diaSemana: Number(v) })} />
          </div>
        </div>
      )}
      {error && <p className="mag-error" role="alert">{error}</p>}
    </div>
  );
}
