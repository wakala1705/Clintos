'use client';

import './EstadoExcepcion.css';
import Button from '@/Components/Button/Button';

// Estado de pantalla (excepción o resultado) con una acción posible.
// Estilos base en Multiagendamiento/shared/shared.css (.mag-estado*).
export default function EstadoExcepcion({
  icono: Icono, tono = 'neutral', titulo, acciones = [], role = 'alert', detalle, children,
}) {
  return (
    <div className="mag-estado" role={role}>
      {Icono && (
        <span className={`mag-estado-icon ${tono}`} aria-hidden="true"><Icono className="icon" /></span>
      )}
      <h3>{titulo}</h3>
      {children && <p>{children}</p>}
      {detalle}
      {acciones.length > 0 && (
        <div className="mag-estado-acciones">
          {acciones.map((a) => (
            <Button key={a.label} variant={a.variant ?? 'primary'} icon={a.icon} disabled={a.disabled} onClick={a.onClick}>{a.label}</Button>
          ))}
        </div>
      )}
    </div>
  );
}
