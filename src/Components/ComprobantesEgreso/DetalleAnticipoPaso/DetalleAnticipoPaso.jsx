'use client';

import { useState } from 'react';
import { LuSearch } from 'react-icons/lu';
// Franja de datos (.ai-resumen), filas de impuesto (.ai-impuesto) y total (.ai-total) son las
// de "Agregar ítem" de Documentos por pagar; los campos (.cf-*), los del wizard que lo monta.
import '@/Components/DocumentosPorPagar/ItemDocumentoModal/ItemDocumentoModal.css';
import './DetalleAnticipoPaso.css';
import FormSelect from '@/Components/FormSelect/FormSelect';
import { AREAS_FUNCIONALES_CATALOGO } from '@/hooks/AreaFuncional/areaFuncional';
import {
  aplicarTerceroDetalle, calcularDetalle, filtrarGastosAnticipo, gastoAnticipo,
} from '@/hooks/ComprobantesEgreso/anticipos';
import {
  IMPORTACIONES, IVA_OPTIONS, RETEFUENTE_OPTIONS, RETEICA_OPTIONS, RETEIVA_OPTIONS, SEDE_ITEM_OPTIONS, aNumero,
} from '@/hooks/DocumentosPorPagar/itemDocumento';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

function Campo({ id, label, span = 6, requerido = false, error, children }) {
  return (
    <div className={`cf-field cf-span-${span}`}>
      <label htmlFor={id} className="cf-label">
        {label}{requerido && <span className="cf-req" aria-hidden="true"> *</span>}
      </label>
      {children}
      {error && <p className="cf-error" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  );
}

function Resumen({ label, datos }) {
  return (
    <dl className="ai-resumen" aria-label={label}>
      {datos.map(([k, v]) => (
        <div key={k} className="ai-resumen-dato">
          <dt>{k}</dt>
          <dd>{v || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

// Importe: al escribir muestra lo digitado; al salir del campo, con formato de moneda.
function InputMoneda({ id, value, onChange, invalid }) {
  const [enfoque, setEnfoque] = useState(false);
  const mostrado = enfoque || !value ? value : formatMoneda(aNumero(value));
  return (
    <input
      id={id}
      className="cf-input cf-num"
      value={mostrado}
      inputMode="decimal"
      placeholder="0,00"
      aria-invalid={invalid}
      onFocus={() => setEnfoque(true)}
      onBlur={() => setEnfoque(false)}
      onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ''))}
    />
  );
}

function Impuesto({ id, label, value, options, valor, onChange }) {
  return (
    <div className="ai-impuesto cf-span-6">
      <label htmlFor={id} className="cf-label">{label}</label>
      <div className="ai-impuesto-fila">
        <FormSelect id={id} value={value} onChange={onChange} options={options} />
        <output className="ai-valor" aria-label={`Valor ${label}`}>{formatMoneda(valor)}</output>
      </div>
    </div>
  );
}

// Selector de Código gasto en grilla, como el del sistema anterior: descripción, cuenta del
// gasto e id. de egreso contable.
const COLUMNAS_GASTO = [
  { key: 'label', label: 'Descripción' },
  { key: 'cuentaGasto', label: 'Gasto', width: '88px', num: true },
  { key: 'egrCont', label: 'Id. egreso', width: '72px' },
];

// Paso "Detalle" del wizard de nuevo anticipo (NuevoComprobanteModal tipo="anticipo"). Reproduce
// el registro "Adicionando nuevo registro" del sistema anterior: qué gasto es, a qué tercero,
// el valor neto y sus impuestos. Su Total neto es el valor del anticipo.
// `onChange` recibe una función detalle → detalle nuevo; `err(clave)` da el error ya visible.
// `onBuscar('tercero' | 'ccosto')` abre el selector: lo monta el wizard fuera de su <form>,
// para que Enter en el buscador no envíe el paso.
export default function DetalleAnticipoPaso({ detalle: d, onChange, err, onBuscar }) {

  const set = (patch) => onChange((x) => ({ ...x, ...patch }));
  const gasto = gastoAnticipo(d.codGasto);
  const centroCosto = AREAS_FUNCIONALES_CATALOGO.find((a) => a.id === d.cCosto.trim()) ?? null;
  const gastosOptions = filtrarGastosAnticipo(d.filtrarConcepto, d.porIdGasto)
    .map((g) => ({ value: g.codGasto, label: g.gasto, cuentaGasto: g.cuentaGasto, egrCont: g.egrCont }));
  const v = calcularDetalle(d);

  return (
    <section className="cf-section" aria-label="Detalle del anticipo">
      <div className="cf-grid">
        <div className="cf-group-title">Gasto</div>

        <Campo id="cf-det-sede" label="Id. sede" span={6}>
          <FormSelect id="cf-det-sede" value={d.idSede} onChange={(x) => set({ idSede: x })} options={SEDE_ITEM_OPTIONS} />
        </Campo>

        <Campo id="cf-det-ccosto" label="Centro de costo" span={6} requerido error={err('det.cCosto')}>
          <div className="cf-input-wrap">
            <input
              id="cf-det-ccosto"
              className="cf-input cf-input-picker"
              value={centroCosto ? `${centroCosto.id} - ${centroCosto.descripcion}` : d.cCosto}
              placeholder="Selecciona un centro de costo"
              readOnly
              aria-haspopup="dialog"
              aria-invalid={!!err('det.cCosto')}
              onClick={() => onBuscar('ccosto')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onBuscar('ccosto');
                }
              }}
            />
            <button type="button" className="cf-lookup" aria-label="Buscar centro de costo" title="Buscar centro de costo" onClick={() => onBuscar('ccosto')}>
              <LuSearch className="icon" aria-hidden="true" />
            </button>
          </div>
        </Campo>

        <div className="cf-span-12">
          <label className="cf-check">
            <input
              type="checkbox"
              checked={d.filtrarConcepto}
              onChange={(e) => set({ filtrarConcepto: e.target.checked, porIdGasto: e.target.checked ? d.porIdGasto : '' })}
            />
            <span>Filtrar por concepto</span>
          </label>
        </div>

        {d.filtrarConcepto && (
          <Campo id="cf-det-por-id" label="Por id. gasto" span={4}>
            <input id="cf-det-por-id" className="cf-input" value={d.porIdGasto} onChange={(e) => set({ porIdGasto: e.target.value })} />
          </Campo>
        )}
        <Campo id="cf-det-gasto" label="Código gasto" span={d.filtrarConcepto ? 8 : 12} requerido error={err('det.codGasto')}>
          <FormSelect
            id="cf-det-gasto"
            value={d.codGasto}
            onChange={(x) => set({ codGasto: x })}
            options={gastosOptions}
            columnas={COLUMNAS_GASTO}
            placeholder="Selecciona un gasto"
            invalid={!!err('det.codGasto')}
            required
          />
        </Campo>
        <div className="cf-span-12">
          <Resumen
            label="Datos del gasto"
            datos={[['Egr. contable', gasto?.egrCont], ['Cuenta del gasto', gasto?.cuentaGasto], ['Naturaleza', gasto?.naturaleza]]}
          />
        </div>

        <div className="cf-group-title">Tercero</div>

        <Campo id="cf-det-tercero" label="Id. tercero" span={4} requerido error={err('det.idTercero')}>
          <div className="cf-input-wrap">
            <input
              id="cf-det-tercero"
              className="cf-input"
              value={d.idTercero}
              inputMode="numeric"
              maxLength={15}
              aria-invalid={!!err('det.idTercero')}
              onChange={(e) => onChange((x) => aplicarTerceroDetalle(x, e.target.value.replace(/\D/g, '')))}
            />
            <button type="button" className="cf-lookup" aria-label="Buscar tercero" title="Buscar tercero" onClick={() => onBuscar('tercero')}>
              <LuSearch className="icon" aria-hidden="true" />
            </button>
          </div>
        </Campo>
        <Campo id="cf-det-razon" label="Razón social" span={8}>
          <input id="cf-det-razon" className="cf-input" value={d.razonSocial} readOnly tabIndex={-1} />
        </Campo>
        <div className="cf-span-12">
          <Resumen
            label="Datos tributarios del tercero"
            datos={[
              ['Contribuyente', d.contribuyente], ['Autorretenedor', d.autorretenedor],
              ['Cat. reteica', d.catReteica], ['Cat. reteiva', d.catReteiva],
            ]}
          />
        </div>
        <Campo id="cf-det-importacion" label="Id. importación" span={6}>
          <FormSelect id="cf-det-importacion" value={d.idImportacion} onChange={(x) => set({ idImportacion: x })} options={IMPORTACIONES} />
        </Campo>

        <div className="cf-group-title">Valor e impuestos</div>

        <Campo id="cf-det-neto" label="Valor neto" span={6} requerido error={err('det.valorNeto')}>
          <InputMoneda id="cf-det-neto" value={d.valorNeto} invalid={!!err('det.valorNeto')} onChange={(x) => set({ valorNeto: x })} />
        </Campo>
        <div className="cf-span-6" aria-hidden="true" />

        <Impuesto id="cf-det-iva" label="IVA" value={d.tipoIva} options={IVA_OPTIONS} valor={v.iva} onChange={(x) => set({ tipoIva: x })} />
        <Impuesto id="cf-det-rtfn" label="Retefuente" value={d.tipoRtfn} options={RETEFUENTE_OPTIONS} valor={v.retefuente} onChange={(x) => set({ tipoRtfn: x })} />
        {/* Reteica / reteiva: arrancan en la categoría del tercero y se pueden cambiar. */}
        <Impuesto id="cf-det-reteica" label="Reteica" value={d.tipoReteica} options={RETEICA_OPTIONS} valor={v.reteica} onChange={(x) => set({ tipoReteica: x })} />
        <Impuesto id="cf-det-reteiva" label="Reteiva" value={d.tipoReteiva} options={RETEIVA_OPTIONS} valor={v.reteiva} onChange={(x) => set({ tipoReteiva: x })} />

        <dl className="ai-lineas cf-span-12">
          <div><dt>Neto más IVA</dt><dd>{formatMoneda(v.netoMasIva)}</dd></div>
          <div><dt>Autorretención</dt><dd>{v.autRet ? 'Sí' : 'No'}</dd></div>
        </dl>

        <div className="ai-total dap-total cf-span-12" aria-live="polite">
          <span>Total neto (valor del anticipo)</span>
          <strong>{formatMoneda(v.total)}</strong>
        </div>
      </div>
    </section>
  );
}
