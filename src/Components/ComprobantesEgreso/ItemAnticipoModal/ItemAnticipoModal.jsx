'use client';

import { useEffect, useRef, useState } from 'react';
import { LuFilePlus2, LuPencil, LuSearch } from 'react-icons/lu';
// Misma estructura que "Nuevo detalle" de un comprobante (DetalleDocPagarModal) y "Agregar ítem"
// de Documentos por pagar (.ai-*): formulario a la izquierda, valor e impuestos a la derecha.
// Sus reglas viven allí; aquí solo lo propio (.iam-*).
import '@/Components/DocumentosPorPagar/ItemDocumentoModal/ItemDocumentoModal.css';
import './ItemAnticipoModal.css';
import Button from '@/Components/Button/Button';
import FormSelect from '@/Components/FormSelect/FormSelect';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import CatalogoAseguradorasModal from '@/Components/CatalogoAseguradorasModal/CatalogoAseguradorasModal';
import AreaFuncionalPickerModal from '@/Components/AreaFuncionalPickerModal/AreaFuncionalPickerModal';
import { AREAS_FUNCIONALES_CATALOGO } from '@/hooks/AreaFuncional/areaFuncional';
import {
  aplicarTerceroDetalle, calcularDetalle, filtrarGastosAnticipo, gastoAnticipo, validarDetalle,
} from '@/hooks/ComprobantesEgreso/anticipos';
import {
  IMPORTACIONES, IVA_OPTIONS, RETEFUENTE_OPTIONS, RETEICA_OPTIONS, RETEIVA_OPTIONS, SEDE_ITEM_OPTIONS, aNumero,
} from '@/hooks/DocumentosPorPagar/itemDocumento';
import { TERCEROS_SELECTOR } from '@/hooks/DocumentosPorPagar/nuevoDocumento';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

function Campo({ id, label, span = 6, requerido = false, error, children }) {
  return (
    <div className={`ai-field ai-span-${span}`}>
      <label htmlFor={id} className="ai-label">
        {label}{requerido && <span className="ai-req" aria-hidden="true"> *</span>}
      </label>
      {children}
      {error && <p className="ai-error" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  );
}

// Datos de solo lectura en una franja compacta, en vez de un input gris por dato.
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
      className="ai-input ai-num"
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

// Tipo de impuesto + su valor calculado en la misma fila (panel derecho).
function Impuesto({ id, label, value, options, valor, onChange }) {
  return (
    <div className="ai-impuesto">
      <label htmlFor={id} className="ai-label">{label}</label>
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

// "Nuevo detalle" / "Editando detalle" de un anticipo, desde su "Ver detalle": el mismo papel
// (y la misma disposición en dos columnas) que DetalleDocPagarModal en un comprobante de egreso.
// Reproduce el registro "Adicionando nuevo registro" del sistema anterior: qué gasto es, a qué
// tercero, el valor neto y sus impuestos. El valor del anticipo es la suma de los Total neto.
// `inicial` = formulario de partida; `item` null = nuevo, si no el número del ítem que se edita;
// `numeroItem` = el que tendrá el nuevo. El padre lo monta con `key` distinto por apertura.
export default function ItemAnticipoModal({ anticipo, item, numeroItem, inicial, onGuardar, onClose }) {
  const [form, setForm] = useState(inicial);
  const [intentado, setIntentado] = useState(false);
  // Selector abierto: 'tercero' | 'ccosto' | null. Se montan fuera del <form> (Enter en su buscador no guarda).
  const [buscando, setBuscando] = useState(null);
  const bodyRef = useRef(null);
  const errores = validarDetalle(form);
  const err = (k) => (intentado ? errores[k] : undefined);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const centroCosto = AREAS_FUNCIONALES_CATALOGO.find((a) => a.id === form.cCosto.trim()) ?? null;
  const gasto = gastoAnticipo(form.codGasto);
  const gastosOptions = filtrarGastosAnticipo(form.filtrarConcepto, form.porIdGasto)
    .map((g) => ({ value: g.codGasto, label: g.gasto, cuentaGasto: g.cuentaGasto, egrCont: g.egrCont }));
  const v = calcularDetalle(form);

  // Escape cierra solo este modal (captura: que no llegue al "Ver detalle" de debajo). Con un
  // selector o un desplegable abierto, Escape es de ellos.
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key !== 'Escape' || buscando) return;
      if (document.querySelector('.form-select-dropdown')) return;
      e.stopPropagation();
      onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [buscando, onClose]);

  function handleSubmit(e) {
    e.preventDefault();
    setIntentado(true);
    if (Object.keys(errores).length > 0) {
      requestAnimationFrame(() => {
        const msg = bodyRef.current?.querySelector('.ai-error');
        if (!msg) return;
        msg.scrollIntoView({ block: 'center', behavior: 'smooth' });
        document.getElementById(msg.id.replace(/-error$/, ''))?.focus({ preventScroll: true });
      });
      return;
    }
    onGuardar(form);
  }

  const abrirCCosto = () => setBuscando('ccosto');

  return (
    <div className="modal-overlay ai-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
        <form className="modal-card ai-modal iam-modal" role="dialog" aria-modal="true" aria-labelledby="iam-title" noValidate onSubmit={handleSubmit}>
          <ModalHeader
            icon={item ? LuPencil : LuFilePlus2}
            tone="primary"
            title={item ? 'Editando detalle' : 'Nuevo detalle'}
            titleId="iam-title"
            subtitle={`Anticipo ${anticipo.numero} · Ítem ${item ?? numeroItem}`}
            onClose={onClose}
            closeLabel="Cerrar sin guardar"
          />

          <div className="ai-body" ref={bodyRef}>
            <div className="ai-main">
              <section className="ai-grid" aria-label="Gasto">
                <Campo id="iam-sede" label="Id. sede" span={6}>
                  <FormSelect id="iam-sede" value={form.idSede} onChange={(x) => set({ idSede: x })} options={SEDE_ITEM_OPTIONS} />
                </Campo>
                <Campo id="iam-ccosto" label="Centro de costo" span={6} requerido error={err('det.cCosto')}>
                  <div className="ai-input-wrap">
                    <input
                      id="iam-ccosto"
                      className="ai-input ai-input-picker"
                      value={centroCosto ? `${centroCosto.id} - ${centroCosto.descripcion}` : form.cCosto}
                      placeholder="Selecciona un centro de costo"
                      readOnly
                      aria-haspopup="dialog"
                      aria-invalid={!!err('det.cCosto')}
                      onClick={abrirCCosto}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          abrirCCosto();
                        }
                      }}
                    />
                    <button type="button" className="ai-lookup" aria-label="Buscar centro de costo" title="Buscar centro de costo" onClick={abrirCCosto}>
                      <LuSearch className="icon" aria-hidden="true" />
                    </button>
                  </div>
                </Campo>

                <div className="ai-span-12">
                  <label className="ai-check">
                    <input
                      type="checkbox"
                      checked={form.filtrarConcepto}
                      onChange={(e) => set({ filtrarConcepto: e.target.checked, porIdGasto: e.target.checked ? form.porIdGasto : '' })}
                    />
                    <span>Filtrar por concepto</span>
                  </label>
                </div>
                {form.filtrarConcepto && (
                  <Campo id="iam-por-id" label="Por id. gasto" span={4}>
                    <input id="iam-por-id" className="ai-input" value={form.porIdGasto} onChange={(e) => set({ porIdGasto: e.target.value })} />
                  </Campo>
                )}
                <Campo id="iam-gasto" label="Código gasto" span={form.filtrarConcepto ? 8 : 12} requerido error={err('det.codGasto')}>
                  <FormSelect
                    id="iam-gasto"
                    value={form.codGasto}
                    onChange={(x) => set({ codGasto: x })}
                    options={gastosOptions}
                    columnas={COLUMNAS_GASTO}
                    placeholder="Selecciona un gasto"
                    invalid={!!err('det.codGasto')}
                    required
                  />
                </Campo>
                <div className="ai-span-12">
                  <Resumen
                    label="Datos del gasto"
                    datos={[['Egr. contable', gasto?.egrCont], ['Cuenta del gasto', gasto?.cuentaGasto], ['Naturaleza', gasto?.naturaleza]]}
                  />
                </div>
              </section>

              <section className="ai-grid" aria-label="Tercero">
                <Campo id="iam-tercero" label="Id. tercero" span={4} requerido error={err('det.idTercero')}>
                  <div className="ai-input-wrap">
                    <input
                      id="iam-tercero"
                      className="ai-input"
                      value={form.idTercero}
                      inputMode="numeric"
                      maxLength={15}
                      aria-invalid={!!err('det.idTercero')}
                      onChange={(e) => setForm((f) => aplicarTerceroDetalle(f, e.target.value.replace(/\D/g, '')))}
                    />
                    <button type="button" className="ai-lookup" aria-label="Buscar tercero" title="Buscar tercero" onClick={() => setBuscando('tercero')}>
                      <LuSearch className="icon" aria-hidden="true" />
                    </button>
                  </div>
                </Campo>
                <Campo id="iam-razon" label="Razón social" span={8}>
                  <input id="iam-razon" className="ai-input" value={form.razonSocial} readOnly tabIndex={-1} />
                </Campo>
                <div className="ai-span-12">
                  <Resumen
                    label="Datos tributarios del tercero"
                    datos={[
                      ['Contribuyente', form.contribuyente], ['Autorretenedor', form.autorretenedor],
                      ['Cat. reteica', form.catReteica], ['Cat. reteiva', form.catReteiva],
                    ]}
                  />
                </div>
                <Campo id="iam-importacion" label="Id. importación" span={6}>
                  <FormSelect id="iam-importacion" value={form.idImportacion} onChange={(x) => set({ idImportacion: x })} options={IMPORTACIONES} />
                </Campo>
              </section>
            </div>

            <aside className="ai-side" aria-label="Valor e impuestos">
              <Campo id="iam-neto" label="Valor neto" span={12} requerido error={err('det.valorNeto')}>
                <InputMoneda id="iam-neto" value={form.valorNeto} invalid={!!err('det.valorNeto')} onChange={(x) => set({ valorNeto: x })} />
              </Campo>
              <Impuesto id="iam-iva" label="IVA" value={form.tipoIva} options={IVA_OPTIONS} valor={v.iva} onChange={(x) => set({ tipoIva: x })} />
              <Impuesto id="iam-rtfn" label="Retefuente" value={form.tipoRtfn} options={RETEFUENTE_OPTIONS} valor={v.retefuente} onChange={(x) => set({ tipoRtfn: x })} />
              {/* Reteica / reteiva: arrancan en la categoría del tercero y se pueden cambiar. */}
              <Impuesto id="iam-reteica" label="Reteica" value={form.tipoReteica} options={RETEICA_OPTIONS} valor={v.reteica} onChange={(x) => set({ tipoReteica: x })} />
              <Impuesto id="iam-reteiva" label="Reteiva" value={form.tipoReteiva} options={RETEIVA_OPTIONS} valor={v.reteiva} onChange={(x) => set({ tipoReteiva: x })} />

              <dl className="ai-lineas">
                <div><dt>Neto más IVA</dt><dd>{formatMoneda(v.netoMasIva)}</dd></div>
                <div><dt>Autorretención</dt><dd>{v.autRet ? 'Sí' : 'No'}</dd></div>
              </dl>

              <div className="ai-total" aria-live="polite">
                <span>Total neto</span>
                <strong>{formatMoneda(v.total)}</strong>
              </div>
            </aside>
          </div>

          <div className="modal-footer">
            <p className="ce-leyenda-req"><span aria-hidden="true">*</span> Campo obligatorio</p>
            <Button variant="secondary" onClick={onClose}>Cancelar</Button>
            <Button type="submit">{item ? 'Guardar cambios' : 'Agregar detalle'}</Button>
          </div>
        </form>

      {/* Los selectores van dentro del overlay (encima de este modal), fuera del <form>. */}
      {buscando === 'tercero' && (
        <CatalogoAseguradorasModal
          catalogo={TERCEROS_SELECTOR}
          titulo="Seleccionar tercero"
          onClose={() => setBuscando(null)}
          onSelect={(id) => setForm((f) => aplicarTerceroDetalle(f, id))}
        />
      )}

      {buscando === 'ccosto' && (
        <AreaFuncionalPickerModal
          titulo="Seleccionar Centro de costo"
          nombre="centro de costo"
          area={centroCosto}
          onClose={() => setBuscando(null)}
          onSelect={(a) => set({ cCosto: a.id })}
        />
      )}
    </div>
  );
}
