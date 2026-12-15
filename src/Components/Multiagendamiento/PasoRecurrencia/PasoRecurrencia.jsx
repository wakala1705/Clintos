'use client';

import { useState } from 'react';
import { LuCalendar } from 'react-icons/lu';
import './PasoRecurrencia.css';
import ChipFilter from '@/Components/ChipFilter/ChipFilter';
import DatePicker from '@/Components/DatePicker/DatePicker';
import ToggleSwitch from '@/Components/ToggleSwitch/ToggleSwitch';
import { fechaLabel } from '@/hooks/Multiagendamiento/fechasISO';
import {
  CAMPO_INTERVALO, frecuenciaDe, intervaloDe, soloHorarioComun,
} from '@/hooks/Multiagendamiento/recurrencia';
import { validarRecurrencia } from '@/hooks/Multiagendamiento/validaciones';
import ResumenRecurrencia from '../ResumenRecurrencia/ResumenRecurrencia';
import SelectorDiaMes from '../SelectorDiaMes/SelectorDiaMes';
import SelectorDias from '../SelectorDias/SelectorDias';
import SelectorFrecuencia from '../SelectorFrecuencia/SelectorFrecuencia';
import SelectorHorarios from '../SelectorHorarios/SelectorHorarios';

// Contenido del disparador de DatePicker con el formato del módulo (10.DIC.2026);
// mismas clases que su disparador por defecto (dp-valor/dp-placeholder/dp-icono).
function ValorFecha({ iso }) {
  return (
    <>
      <span className={iso ? 'dp-valor' : 'dp-placeholder'}>{iso ? fechaLabel(iso) : 'Seleccionar'}</span>
      <LuCalendar className="icon dp-icono" aria-hidden="true" />
    </>
  );
}

export default function PasoRecurrencia({ borrador, actualizar, config, hoy }) {
  const r = borrador?.recurrencia;
  const [tocado, setTocado] = useState({});
  if (!r) return null;
  const { errores } = validarRecurrencia(r, hoy);
  const set = (valor, campo) => { setTocado((t) => ({ ...t, [campo]: true })); actualizar?.({ type: 'recurrencia', valor }); };
  const ver = (campo, mensaje) => (tocado[campo] ? mensaje : undefined);
  const frecuencia = frecuenciaDe(r);
  const diaInicial = Number(r.inicio?.slice(8, 10)) || 1;

  // Cambiar de frecuencia no marca nada como tocado (no muestra errores
  // todavía) y prepara lo que la nueva frecuencia necesita: Diaria y Mensual
  // pasan a horario común (conservan la primera hora que hubiera por día) y
  // Mensual propone el día de la fecha inicial.
  function cambiarFrecuencia(f) {
    if (f === frecuencia) return;
    const valor = { frecuencia: f };
    if (f === 'mensual' && !r.mensual) valor.mensual = { modo: 'dia-mes', dia: diaInicial };
    if (f !== 'semanal' && r.horario.modo !== 'comun') {
      const primera = r.dias.map((d) => r.horario.horas?.[d]).find(Boolean) ?? '';
      valor.horario = { modo: 'comun', hora: primera };
    }
    actualizar?.({ type: 'recurrencia', valor });
  }

  return (
    <>
      <section className="mag-card mag-section" aria-labelledby="mag-rec-a">
        <h3 id="mag-rec-a" className="mag-section-title">A. Frecuencia</h3>
        <SelectorFrecuencia
          frecuencia={frecuencia}
          intervalo={intervaloDe(r)}
          error={ver('intervalo', errores.intervalo)}
          onChangeFrecuencia={cambiarFrecuencia}
          onChangeIntervalo={(n) => set({ [CAMPO_INTERVALO[frecuencia]]: n }, 'intervalo')}
        />
      </section>

      <section className="mag-card mag-section" aria-labelledby="mag-rec-b">
        {frecuencia === 'mensual' ? (
          <>
            <h3 id="mag-rec-b" className="mag-section-title">B. Día de atención</h3>
            <SelectorDiaMes mensual={r.mensual} diaInicial={diaInicial} error={ver('mensual', errores.mensual)} onChange={(mensual) => set({ mensual }, 'mensual')} />
          </>
        ) : frecuencia === 'diaria' ? (
          <>
            <h3 id="mag-rec-b" className="mag-section-title">B. Días de atención</h3>
            <ToggleSwitch label="Excluir fines de semana" checked={r.excluirFinDeSemana !== false} onChange={(v) => set({ excluirFinDeSemana: v }, 'excluir')} />
            <p className="mag-hint">
              {r.excluirFinDeSemana !== false
                ? 'Solo de lunes a viernes: el intervalo cuenta días hábiles (cada 2 = lun, mié, vie, mar…).'
                : 'Todos los días, incluidos sábados y domingos.'}
            </p>
          </>
        ) : (
          <>
            <h3 id="mag-rec-b" className="mag-section-title">B. Días de atención</h3>
            <SelectorDias dias={r.dias} error={ver('dias', errores.dias)} onChange={(dias) => set({ dias }, 'dias')} />
          </>
        )}
      </section>

      <section className="mag-card mag-section" aria-labelledby="mag-rec-c">
        <h3 id="mag-rec-c" className="mag-section-title">C. Horarios</h3>
        <SelectorHorarios
          horario={r.horario}
          dias={r.dias}
          duracionMin={r.duracionMin}
          config={config}
          soloComun={soloHorarioComun(r)}
          errores={{ hora: ver('horario', errores.hora), horas: tocado.horario ? errores.horas : undefined }}
          onChange={(horario) => set({ horario }, 'horario')}
        />
      </section>

      <section className="mag-card mag-section" aria-labelledby="mag-rec-d">
        <h3 id="mag-rec-d" className="mag-section-title">D. Periodo de programación</h3>
        <div className="chip-group segmented" role="group" aria-label="Finalización del periodo">
          <ChipFilter variant="segmented" active={r.fin.tipo === 'fecha'} aria-pressed={r.fin.tipo === 'fecha'} onClick={() => set({ fin: { tipo: 'fecha', hasta: r.fin.tipo === 'fecha' ? r.fin.hasta : '' } }, 'fin')}>Por fecha</ChipFilter>
          <ChipFilter variant="segmented" active={r.fin.tipo === 'cantidad'} aria-pressed={r.fin.tipo === 'cantidad'} onClick={() => set({ fin: { tipo: 'cantidad', n: r.fin.tipo === 'cantidad' ? r.fin.n : 8 } }, 'fin')}>Por cantidad de citas</ChipFilter>
        </div>
        <div className="mag-row">
          <div className="mag-field mag-rec-fecha">
            <span className="mag-label">Fecha inicial<span className="mag-req">*</span></span>
            <DatePicker value={r.inicio} min={hoy} ariaLabel="Fecha inicial" triggerClassName="dp-trigger" invalid={!!ver('inicio', errores.inicio)} onChange={(inicio) => set({ inicio }, 'inicio')}>
              <ValorFecha iso={r.inicio} />
            </DatePicker>
            {ver('inicio', errores.inicio) && <p className="mag-error" role="alert">{errores.inicio}</p>}
          </div>
          {r.fin.tipo === 'fecha' ? (
            <div className="mag-field mag-rec-fecha">
              <span className="mag-label">Fecha final<span className="mag-req">*</span></span>
              <DatePicker value={r.fin.hasta} min={r.inicio || hoy} ariaLabel="Fecha final" triggerClassName="dp-trigger" invalid={!!ver('fin', errores.hasta)} onChange={(hasta) => set({ fin: { tipo: 'fecha', hasta } }, 'fin')}>
                <ValorFecha iso={r.fin.hasta} />
              </DatePicker>
              {ver('fin', errores.hasta) && <p className="mag-error" role="alert">{errores.hasta}</p>}
            </div>
          ) : (
            <div className="mag-field mag-rec-fecha">
              <label htmlFor="mag-cantidad">Cantidad de citas<span className="mag-req">*</span></label>
              <input
                id="mag-cantidad"
                className="mag-input"
                type="number"
                min={1}
                max={200}
                step={1}
                value={Number.isNaN(r.fin.n) ? '' : r.fin.n}
                aria-invalid={!!ver('fin', errores.cantidad)}
                onChange={(e) => set({ fin: { tipo: 'cantidad', n: e.target.value === '' ? Number.NaN : Number(e.target.value) } }, 'fin')}
              />
              {ver('fin', errores.cantidad) ? <p className="mag-error" role="alert">{errores.cantidad}</p> : <p className="mag-hint">Entre 1 y 200 citas.</p>}
            </div>
          )}
        </div>
      </section>

      <ResumenRecurrencia recurrencia={r} servicio={borrador.servicio} />
    </>
  );
}
