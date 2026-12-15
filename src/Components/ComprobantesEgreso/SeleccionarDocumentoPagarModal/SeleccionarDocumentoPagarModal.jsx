'use client';

import { useEffect, useMemo, useState } from 'react';
import { LuCheck, LuFileSearch } from 'react-icons/lu';
import './SeleccionarDocumentoPagarModal.css';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import SearchField from '@/Components/SearchField/SearchField';
import { documentosPagablesDeTercero, saldoDocumento } from '@/hooks/ComprobantesEgreso/detalleDocPagar';
import { calcularTotales } from '@/hooks/DocumentosPorPagar/calculos';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

const TOTALES = [
  ['neto', 'Neto'], ['iva', 'Iva'], ['retefuente', 'Retefuente'], ['reteica', 'Reteica'],
  ['reteiva', 'Reteiva'], ['retecree', 'Retecree'], ['total', 'Total'],
];

// Catálogo de Documentos por pagar (solo los pagables), con la estructura del catálogo clásico:
// filtros arriba, grilla, franja de totales del documento marcado y pie con "Elegir".
// Se monta por encima del formulario de detalle: Escape cierra solo este. `excluidos` = DP ya usados.
// Solo lista los documentos del tercero del comprobante (`idTercero`/`razonSocial`): un
// comprobante de egreso le paga a un tercero; por eso "Id. tercero" es fijo, no un filtro.
export default function SeleccionarDocumentoPagarModal({ idTercero, razonSocial, excluidos = [], onSelect, onClose }) {
  const [query, setQuery] = useState('');
  const [noEmisor, setNoEmisor] = useState('');
  const [marcado, setMarcado] = useState(null);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose]);

  const filas = useMemo(() => {
    const q = query.trim().toLowerCase();
    const e = noEmisor.trim().toLowerCase();
    return documentosPagablesDeTercero(idTercero)
      .filter((d) => !excluidos.includes(d.numero))
      .filter((d) => !q || [d.numero, d.concepto].some((v) => v.toLowerCase().includes(q)))
      .filter((d) => !e || d.noDocumento.toLowerCase().includes(e));
  }, [query, idTercero, noEmisor, excluidos]);
  const hayFiltros = !!(query.trim() || noEmisor.trim());

  const seleccionado = filas.find((d) => d.numero === marcado) ?? null;
  const totales = seleccionado ? calcularTotales(seleccionado.items) : null;
  const saldoMarcado = seleccionado ? saldoDocumento(seleccionado) : 0;

  return (
    <div className="modal-overlay ds-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card ds-modal" role="dialog" aria-modal="true" aria-labelledby="ds-title">
        <ModalHeader icon={LuFileSearch} tone="primary" title="Catálogo de documentos por pagar" titleId="ds-title" subtitle={razonSocial ? `${razonSocial} · ${idTercero}` : undefined} onClose={onClose} closeLabel="Cerrar catálogo" />

        <div className="ds-filtros">
          <SearchField value={query} onChange={setQuery} placeholder="Buscar por número o concepto" className="ds-search" />
          <label className="ds-filtro">
            <span>Id. tercero</span>
            <input className="ds-input" value={idTercero ?? ''} readOnly title="Tercero del comprobante de egreso" />
          </label>
          <label className="ds-filtro">
            <span>No. doc. emisor</span>
            <input className="ds-input" value={noEmisor} onChange={(e) => setNoEmisor(e.target.value)} />
          </label>
        </div>

        <div className="ds-tabla-wrap">
          <table className="ds-tabla">
            <thead>
              <tr>
                <th>Tipo</th><th>Número</th><th>Fecha</th><th>Sede</th><th>Nit</th><th>Razón social</th>
                <th>Concepto</th><th className="ds-num">Total</th><th className="ds-num">Saldo</th><th>Documento</th>
              </tr>
            </thead>
            <tbody>
              {filas.length === 0 && (
                <tr><td colSpan={10} className="ds-empty" role="status">{hayFiltros ? 'Ningún documento coincide con la búsqueda.' : 'Este tercero no tiene documentos por pagar pendientes.'}</td></tr>
              )}
              {filas.map((d) => (
                <tr
                  key={d.numero}
                  className={d.numero === marcado ? 'ds-sel' : undefined}
                  aria-selected={d.numero === marcado}
                  tabIndex={0}
                  onClick={() => setMarcado(d.numero)}
                  onDoubleClick={() => onSelect(d)}
                  onKeyDown={(e) => {
                    if (e.key === ' ') { e.preventDefault(); setMarcado(d.numero); }
                    if (e.key === 'Enter') { e.preventDefault(); onSelect(d); }
                  }}
                >
                  <td>DP</td>
                  <td className="ds-strong">{d.numero}</td>
                  <td>{formatFecha(d.fecha)}</td>
                  <td>{d.sede}</td>
                  <td>{d.idTercero}</td>
                  <td>{d.razonSocial}</td>
                  <td>{d.concepto}</td>
                  <td className="ds-num">{formatMoneda(calcularTotales(d.items).total)}</td>
                  <td className="ds-num ds-strong">{formatMoneda(saldoDocumento(d))}</td>
                  <td>{d.tipoDoc} {d.noDocumento}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ds-totales" aria-label="Totales del documento marcado">
          {TOTALES.map(([k, label]) => (
            <div key={k} className="ds-total">
              <span className="ds-total-label">{label}</span>
              <span className="ds-total-valor">{formatMoneda(totales ? totales[k] : 0)}</span>
            </div>
          ))}
        </div>

        <div className="ds-pie">
          <div className="ds-saldo">
            <span>Total saldo registro marcado</span>
            <strong>{formatMoneda(saldoMarcado)}</strong>
          </div>
          <Button variant="secondary" onClick={onClose}>Cerrar</Button>
          <Button icon={LuCheck} disabled={!seleccionado} onClick={() => seleccionado && onSelect(seleccionado)}>Elegir</Button>
        </div>
      </div>
    </div>
  );
}
