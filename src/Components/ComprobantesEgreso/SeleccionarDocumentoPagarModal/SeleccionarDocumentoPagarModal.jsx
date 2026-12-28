'use client';

import { useEffect, useMemo, useState } from 'react';
import { LuCheck, LuFilePlus2, LuFileSearch } from 'react-icons/lu';
import './SeleccionarDocumentoPagarModal.css';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import SearchField from '@/Components/SearchField/SearchField';
import { documentosPagablesDeTercero, saldoDocumento, sumaSaldos } from '@/hooks/ComprobantesEgreso/detalleDocPagar';
import { useFacturasConPagos } from '@/hooks/ContabilidadPagos/useFacturasConPagos';
import { useLiquidacionesConPagos } from '@/hooks/ContabilidadPagos/useLiquidacionesConPagos';
import { calcularTotales } from '@/hooks/DocumentosPorPagar/calculos';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

const TOTALES = [
  ['neto', 'Neto'], ['iva', 'Iva'], ['retefuente', 'Retefuente'], ['reteica', 'Reteica'],
  ['reteiva', 'Reteiva'], ['retecree', 'Retecree'], ['total', 'Total'],
];

// Textos según lo que se elige: documentos por pagar o liquidaciones.
const TEXTOS = {
  documento: {
    tipo: 'Documento', agregar: 'Agregar documentos por pagar', catalogo: 'Catálogo de documentos por pagar',
    todos: 'Marcar todos los documentos a la vista', sinMarcar: 'Marca los documentos a pagar',
    marcado: 'documento marcado', marcados: 'documentos marcados', cadaUno: 'Se pagará cada uno por su saldo',
    sinCoincidencias: 'Ningún documento coincide con la búsqueda.',
    yaEstan: 'Todos los documentos pendientes de este tercero ya están en el comprobante.',
    ninguno: 'Este tercero no tiene documentos por pagar pendientes.',
  },
  liquidacion: {
    tipo: 'Liquidación', agregar: 'Agregar liquidaciones', catalogo: 'Catálogo de liquidaciones',
    todos: 'Marcar todas las liquidaciones a la vista', sinMarcar: 'Marca las liquidaciones a pagar',
    marcado: 'liquidación marcada', marcados: 'liquidaciones marcadas', cadaUno: 'Se pagará cada una por su saldo',
    sinCoincidencias: 'Ninguna liquidación coincide con la búsqueda.',
    yaEstan: 'Todas las liquidaciones pendientes de este tercero ya están en el comprobante.',
    ninguno: 'Este tercero no tiene liquidaciones pendientes.',
  },
};

// Catálogo de Documentos por pagar (solo los pagables), con la estructura del catálogo clásico:
// filtros arriba, grilla, franja de totales del documento marcado y pie con "Elegir".
// Se monta por encima del formulario de detalle: Escape cierra solo este. `excluidos` = DP ya usados.
// Solo lista los documentos del tercero del comprobante (`idTercero`/`razonSocial`): un
// comprobante de egreso le paga a un tercero; por eso "Id. tercero" es fijo, no un filtro.
// `multiple` ("Agregar documentos" del detalle): casillas por fila y de lo visible, la marca se
// conserva al buscar, el pie suma los saldos y `onSelect` recibe la lista de documentos. Sin
// `multiple` (lupa del formulario de ítem): se elige uno y `onSelect` recibe ese documento.
// `clase="liquidacion"` ("Agregar liquidación"): la misma ventana con las liquidaciones del tercero.
export default function SeleccionarDocumentoPagarModal({ clase = 'documento', idTercero, razonSocial, excluidos = [], multiple = false, onSelect, onClose }) {
  const [query, setQuery] = useState('');
  const [noEmisor, setNoEmisor] = useState('');
  const [marcado, setMarcado] = useState(null);
  const [marcados, setMarcados] = useState(() => new Set());

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose]);

  // Pendientes del tercero que todavía no están en el comprobante (antes de buscar).
  const t = TEXTOS[clase];
  const facturas = useFacturasConPagos();
  const liquidaciones = useLiquidacionesConPagos();
  const catalogo = clase === 'liquidacion' ? liquidaciones : facturas;
  const pendientes = useMemo(() => documentosPagablesDeTercero(idTercero, catalogo), [idTercero, catalogo]);
  const disponibles = useMemo(
    () => pendientes.filter((d) => !excluidos.includes(d.numero)),
    [pendientes, excluidos],
  );
  const filas = useMemo(() => {
    const q = query.trim().toLowerCase();
    const e = noEmisor.trim().toLowerCase();
    return disponibles
      .filter((d) => !q || [d.numero, d.concepto].some((v) => v.toLowerCase().includes(q)))
      .filter((d) => !e || d.noDocumento.toLowerCase().includes(e));
  }, [query, noEmisor, disponibles]);
  const hayFiltros = !!(query.trim() || noEmisor.trim());

  const seleccionado = filas.find((d) => d.numero === marcado) ?? null;
  const totales = seleccionado ? calcularTotales(seleccionado.items) : null;
  const saldoMarcado = seleccionado ? saldoDocumento(seleccionado) : 0;

  // Selección múltiple: en el orden del catálogo, aunque alguno no esté a la vista por la búsqueda.
  const elegidos = disponibles.filter((d) => marcados.has(d.numero));
  const fueraDeVista = elegidos.filter((d) => !filas.includes(d)).length;
  const todosVisibles = filas.length > 0 && filas.every((d) => marcados.has(d.numero));
  const algunoVisible = filas.some((d) => marcados.has(d.numero));
  const alternar = (numero) => setMarcados((m) => {
    const n = new Set(m);
    if (n.has(numero)) n.delete(numero); else n.add(numero);
    return n;
  });
  const alternarVisibles = () => setMarcados((m) => {
    const n = new Set(m);
    filas.forEach((d) => (todosVisibles ? n.delete(d.numero) : n.add(d.numero)));
    return n;
  });
  const marcar = (numero) => (multiple ? alternar(numero) : setMarcado(numero));
  const columnas = multiple ? 11 : 10;

  return (
    // Con selección múltiple el clic fuera no cierra: perdería lo marcado.
    <div className="modal-overlay ds-overlay" role="presentation" onMouseDown={(e) => { if (!multiple && e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card ds-modal" role="dialog" aria-modal="true" aria-labelledby="ds-title">
        <ModalHeader icon={multiple ? LuFilePlus2 : LuFileSearch} tone="primary" title={multiple ? t.agregar : t.catalogo} titleId="ds-title" subtitle={razonSocial ? `${razonSocial} · ${idTercero}` : undefined} onClose={onClose} closeLabel="Cerrar catálogo" />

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
                {multiple && (
                  <th className="ds-check-col">
                    <input
                      type="checkbox"
                      className="ds-check"
                      aria-label={t.todos}
                      checked={todosVisibles}
                      ref={(el) => { if (el) el.indeterminate = algunoVisible && !todosVisibles; }}
                      disabled={filas.length === 0}
                      onChange={alternarVisibles}
                    />
                  </th>
                )}
                <th>Tipo</th><th>Número</th><th>Fecha</th><th>Sede</th><th>Nit</th><th>Razón social</th>
                <th>Concepto</th><th className="ds-num">Total</th><th className="ds-num">Saldo</th><th>Documento</th>
              </tr>
            </thead>
            <tbody>
              {filas.length === 0 && (
                <tr><td colSpan={columnas} className="ds-empty" role="status">{hayFiltros ? t.sinCoincidencias : pendientes.length > 0 ? t.yaEstan : t.ninguno}</td></tr>
              )}
              {filas.map((d) => {
                const sel = multiple ? marcados.has(d.numero) : d.numero === marcado;
                return (
                <tr
                  key={d.numero}
                  className={sel ? 'ds-sel' : undefined}
                  aria-selected={sel}
                  tabIndex={0}
                  onClick={() => marcar(d.numero)}
                  onDoubleClick={multiple ? undefined : () => onSelect(d)}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || (multiple && e.key === 'Enter')) { e.preventDefault(); marcar(d.numero); }
                    else if (e.key === 'Enter') { e.preventDefault(); onSelect(d); }
                  }}
                >
                  {multiple && (
                    <td className="ds-check-col">
                      {/* La fila entera marca; la casilla solo lo muestra (y no se enfoca aparte). */}
                      <input type="checkbox" className="ds-check" checked={sel} readOnly tabIndex={-1} aria-label={`Marcar ${d.numero}`} />
                    </td>
                  )}
                  <td>{t.tipo}</td>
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
                );
              })}
            </tbody>
          </table>
        </div>

        {!multiple && (
          <div className="ds-totales" aria-label="Totales del documento marcado">
            {TOTALES.map(([k, label]) => (
              <div key={k} className="ds-total">
                <span className="ds-total-label">{label}</span>
                <span className="ds-total-valor">{formatMoneda(totales ? totales[k] : 0)}</span>
              </div>
            ))}
          </div>
        )}

        {multiple ? (
          <div className="ds-pie">
            <div className="ds-saldo" aria-live="polite">
              <span>
                {elegidos.length === 0 ? t.sinMarcar : `${elegidos.length} ${elegidos.length === 1 ? t.marcado : t.marcados}`}
                {fueraDeVista > 0 && <span className="ds-fuera"> ({fueraDeVista} no {fueraDeVista === 1 ? 'está' : 'están'} a la vista)</span>}
                {` · ${t.cadaUno}`}
              </span>
              <strong>{formatMoneda(sumaSaldos(elegidos))}</strong>
            </div>
            <Button variant="secondary" onClick={onClose}>Cancelar</Button>
            <Button icon={LuFilePlus2} disabled={elegidos.length === 0} onClick={() => onSelect(elegidos)}>
              {elegidos.length > 0 ? `Agregar (${elegidos.length})` : 'Agregar'}
            </Button>
          </div>
        ) : (
          <div className="ds-pie">
            <div className="ds-saldo">
              <span>Total saldo registro marcado</span>
              <strong>{formatMoneda(saldoMarcado)}</strong>
            </div>
            <Button variant="secondary" onClick={onClose}>Cerrar</Button>
            <Button icon={LuCheck} disabled={!seleccionado} onClick={() => seleccionado && onSelect(seleccionado)}>Elegir</Button>
          </div>
        )}
      </div>
    </div>
  );
}
