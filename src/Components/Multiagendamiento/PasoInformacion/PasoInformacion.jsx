'use client';

import { useState } from 'react';
import './PasoInformacion.css';
import { LuInfo } from 'react-icons/lu';
import FormSelect from '@/Components/FormSelect/FormSelect';
import { listarFinalidades } from '@/hooks/Multiagendamiento/multiagendamientoService';
import { useCargaAsync } from '@/hooks/Multiagendamiento/useCargaAsync';

export default function PasoInformacion({ borrador, actualizar }) {
  const { datos } = useCargaAsync(listarFinalidades, 'finalidades');
  const [tocado, setTocado] = useState(false);
  const { finalidad, telefono } = borrador?.informacion ?? { finalidad: '', telefono: '' };
  const digitos = (telefono ?? '').replace(/\s/g, '');
  const telefonoInvalido = tocado && !/^\d{7,10}$/.test(digitos);
  const n = borrador?.disponibilidad?.resumen?.disponibles ?? 0;

  return (
    <>
      <div className="mag-card mag-info-form">
        <div className="form-field mag-field">
          <label htmlFor="mag-finalidad">Finalidad<span className="mag-req">*</span></label>
          <FormSelect
            id="mag-finalidad"
            value={finalidad}
            onChange={(v) => actualizar?.({ type: 'informacion', valor: { finalidad: v } })}
            options={(datos ?? []).map((f) => ({ value: f, label: f }))}
            placeholder="-- Seleccionar finalidad --"
          />
        </div>
        <div className="mag-field">
          <label htmlFor="mag-telefono">Teléfono de aviso<span className="mag-req">*</span></label>
          <input
            id="mag-telefono"
            className="mag-input"
            type="tel"
            inputMode="numeric"
            placeholder="Ej: 310 842 9173"
            value={telefono ?? ''}
            aria-invalid={telefonoInvalido}
            aria-describedby="mag-telefono-hint"
            onBlur={() => setTocado(true)}
            onChange={(e) => actualizar?.({ type: 'informacion', valor: { telefono: e.target.value } })}
          />
          {telefonoInvalido
            ? <p className="mag-error" id="mag-telefono-hint" role="alert">Ingresa entre 7 y 10 dígitos.</p>
            : <p className="mag-hint" id="mag-telefono-hint">Entre 7 y 10 dígitos, sin indicativo (ej: 310 842 9173)</p>}
        </div>
      </div>
      <div className="mag-banner info" role="note">
        <LuInfo className="icon" aria-hidden="true" />
        <div className="mag-banner-body">
          {n === 1 ? 'Estos datos se aplican a la única cita disponible de la programación.' : `Estos datos se aplican a las ${n} citas disponibles de la programación.`} Cada cita se crea como un registro independiente.
        </div>
      </div>
    </>
  );
}
