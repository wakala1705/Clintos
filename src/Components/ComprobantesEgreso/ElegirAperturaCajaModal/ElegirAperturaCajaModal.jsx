'use client';

import { useEffect, useMemo, useState } from 'react';
import { LuCheck, LuWallet } from 'react-icons/lu';
import './ElegirAperturaCajaModal.css';
import Button from '@/Components/Button/Button';
import DatePicker from '@/Components/DatePicker/DatePicker';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import { APERTURAS_CAJA, fechaHoraApertura, filtrarAperturas } from '@/hooks/ComprobantesEgreso/aperturasCaja';

// Catálogo "Elegir apertura de caja" (lupa de Id. transacción del comprobante de egreso).
// Filtros arriba (se aplican al escribir, sin "Refresh"), grilla y pie con "Elegir".
// Clic marca, doble clic / Enter elige. Se monta encima del formulario: Escape cierra solo este.
export default function ElegirAperturaCajaModal({ onSelect, onClose }) {
  const [filtros, setFiltros] = useState({ fecha: '', apertura: '', caja: '', cajero: '' });
  const [marcada, setMarcada] = useState(null);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      // Si el calendario del filtro de fecha está abierto, Escape es suyo.
      if (document.querySelector('.dp-panel')) return;
      e.stopPropagation();
      onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose]);

  const filas = useMemo(() => filtrarAperturas(APERTURAS_CAJA, filtros), [filtros]);
  const seleccionada = filas.find((a) => a.apertura === marcada) ?? null;
  const setFiltro = (patch) => setFiltros((f) => ({ ...f, ...patch }));

  return (
    <div className="modal-overlay ac-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card ac-modal" role="dialog" aria-modal="true" aria-labelledby="ac-title">
        <ModalHeader
          icon={LuWallet}
          tone="primary"
          title="Elegir apertura de caja"
          titleId="ac-title"
          subtitle="Por consecutivo"
          onClose={onClose}
          closeLabel="Cerrar catálogo"
        />

        <div className="ac-filtros">
          <div className="ac-filtro">
            <span>Fecha apertura</span>
            <DatePicker
              value={filtros.fecha}
              onChange={(v) => setFiltro({ fecha: v })}
              ariaLabel="Fecha de apertura"
              clearable
            />
          </div>
          <label className="ac-filtro">
            <span>Apertura</span>
            <input className="ac-input" value={filtros.apertura} inputMode="numeric" onChange={(e) => setFiltro({ apertura: e.target.value })} />
          </label>
          <label className="ac-filtro">
            <span>Caja</span>
            <input className="ac-input ac-input-corto" value={filtros.caja} onChange={(e) => setFiltro({ caja: e.target.value })} />
          </label>
          <label className="ac-filtro">
            <span>Cajero</span>
            <input className="ac-input ac-input-corto" value={filtros.cajero} onChange={(e) => setFiltro({ cajero: e.target.value })} />
          </label>
        </div>

        <div className="ac-tabla-wrap">
          <table className="ac-tabla">
            <thead>
              <tr>
                <th>Apertura</th><th>Id. sede</th><th>C. costo</th><th>Caja</th><th>Turno</th>
                <th>Cajero</th><th>Id. cta.</th><th>Fecha apertura</th>
              </tr>
            </thead>
            <tbody>
              {filas.length === 0 && (
                <tr><td colSpan={8} className="ac-empty" role="status">No hay aperturas de caja para los filtros aplicados.</td></tr>
              )}
              {filas.map((a) => (
                <tr
                  key={a.apertura}
                  className={a.apertura === marcada ? 'ac-sel' : undefined}
                  aria-selected={a.apertura === marcada}
                  tabIndex={0}
                  onClick={() => setMarcada(a.apertura)}
                  onDoubleClick={() => onSelect(a)}
                  onKeyDown={(e) => {
                    if (e.key === ' ') { e.preventDefault(); setMarcada(a.apertura); }
                    if (e.key === 'Enter') { e.preventDefault(); onSelect(a); }
                  }}
                >
                  <td className="ac-strong">{a.apertura}</td>
                  <td>{a.idSede}</td>
                  <td>{a.cCosto}</td>
                  <td>{a.caja}</td>
                  <td>{a.turno}</td>
                  <td>{a.cajero}</td>
                  <td>{a.idCuenta}</td>
                  <td>{fechaHoraApertura(a)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ac-pie">
          <span className="ac-conteo" role="status">
            {filas.length} {filas.length === 1 ? 'apertura' : 'aperturas'}
          </span>
          <Button variant="secondary" onClick={onClose}>Cerrar</Button>
          <Button icon={LuCheck} disabled={!seleccionada} onClick={() => seleccionada && onSelect(seleccionada)}>Elegir</Button>
        </div>
      </div>
    </div>
  );
}
