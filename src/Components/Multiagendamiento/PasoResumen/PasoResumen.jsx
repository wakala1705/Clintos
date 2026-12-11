'use client';

import './PasoResumen.css';
import { LuInfo, LuRefreshCw } from 'react-icons/lu';
import Button from '@/Components/Button/Button';
import ResumenProgramacion from '../ResumenProgramacion/ResumenProgramacion';

// .mag-banner se estila en shared/shared.css. `enviando` bloquea toda
// navegación/edición: actualizar() invalidaría la confirmación en vuelo.
export default function PasoResumen({ borrador, cambio, onEditar, enviando = false }) {
  const conflictos = borrador?.disponibilidad?.resumen?.conflictos ?? 0;
  return (
    <>
      {cambio && (
        <div className="mag-banner warn" role="alert">
          <LuRefreshCw className="icon" aria-hidden="true" />
          <div className="mag-banner-body">
            <span className="mag-banner-title">La disponibilidad cambió antes de confirmar</span>
            <span>Antes: {cambio.antes?.disponibles} disponibles · Ahora: {cambio.despues?.disponibles} disponibles. Revisa la tabla actualizada y vuelve a confirmar.</span>
          </div>
          <Button size="sm" variant="outline" disabled={enviando} onClick={() => onEditar?.('disponibilidad')}>Ver tabla de disponibilidad</Button>
        </div>
      )}
      {!cambio && conflictos > 0 && (
        <div className="mag-banner info" role="note">
          <LuInfo className="icon" aria-hidden="true" />
          <div className="mag-banner-body">{conflictos === 1 ? '1 fecha con conflicto no se creará' : `${conflictos} fechas con conflicto no se crearán`}. Las demás citas se crean al confirmar.</div>
        </div>
      )}
      <ResumenProgramacion borrador={borrador} onEditar={onEditar} deshabilitado={enviando} />
    </>
  );
}
