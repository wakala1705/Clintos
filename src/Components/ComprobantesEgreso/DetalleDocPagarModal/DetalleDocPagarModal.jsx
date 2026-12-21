'use client';

import { useEffect, useRef, useState } from 'react';
import { LuFilePlus2, LuPencil, LuSearch, LuZap } from 'react-icons/lu';
// Misma estructura visual que "Agregar ítem" de Documentos por pagar (.ai-*): formulario a la
// izquierda, valores fijos a la derecha. Sus reglas viven allí; aquí solo lo propio (.dd-*).
import '@/Components/DocumentosPorPagar/ItemDocumentoModal/ItemDocumentoModal.css';
import './DetalleDocPagarModal.css';
import Button from '@/Components/Button/Button';
import ResumenDatos from '@/Components/DocumentosPorPagar/ResumenDatos/ResumenDatos';
import FormSelect from '@/Components/FormSelect/FormSelect';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import DescartarDocumentoModal from '@/Components/DocumentosPorPagar/DescartarDocumentoModal/DescartarDocumentoModal';
import SeleccionarDocumentoPagarModal from '../SeleccionarDocumentoPagarModal/SeleccionarDocumentoPagarModal';
import {
  FORMULARIO_VACIO, PREFIJO_OPTIONS, TIPO_AJUSTE_OPTIONS, aNumero, formularioDesdeDocumento, numeroEnGrilla, saldosDe, validarDetalle,
} from '@/hooks/ComprobantesEgreso/detalleDocPagar';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

function Campo({ id, label, span = 6, requerido = false, error, children }) {
  return (
    <div className={`ai-field ai-span-${span}`}>
      <label htmlFor={id} className="ai-label">{label}{requerido && <span className="ai-req" aria-hidden="true"> *</span>}</label>
      {children}
      {error && <p className="ai-error" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  );
}

// Importe: al escribir muestra lo digitado; al salir del campo, con formato de moneda.
function InputMoneda({ id, value, onChange, invalid, fuerte = false }) {
  const [enfoque, setEnfoque] = useState(false);
  const mostrado = enfoque || !value ? value : formatMoneda(aNumero(value));
  return (
    <input
      id={id}
      className={`ai-input ai-num${fuerte ? ' dpd-fuerte' : ''}`}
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

// Formulario de "Agregar ítem" / "Editar ítem" (documento por pagar o liquidación) del comprobante.
// Como ItemDocumentoModal de Documentos por pagar: el clic fuera no cierra, y con cambios
// X / Cancelar / Escape piden confirmar (DescartarDocumentoModal) antes de perderlos.
// `inicial` = formulario de partida; `item` null = nuevo. `otrosDocs` = DP ya usados por otras
// filas. El padre lo monta con `key` distinto por apertura. El ⚡ del tipo de ajuste aún no hace nada.
export default function DetalleDocPagarModal({ comprobante, item, inicial, otrosDocs, onGuardar, onClose }) {
  const [form, setForm] = useState(inicial);
  // El mismo número que muestra la grilla (liquidaciones y documentos numerados seguidos).
  const numeroItem = numeroEnGrilla(comprobante, form.prefijo, item);
  const [intentado, setIntentado] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const sucio = JSON.stringify(form) !== JSON.stringify(inicial);
  const pedirCerrar = () => (sucio ? setSaliendo(true) : onClose());
  const bodyRef = useRef(null);
  const errores = validarDetalle(form, otrosDocs);
  const err = (k) => (intentado ? errores[k] : undefined);
  const { saldoContable, saldo } = saldosDe(form);
  const pendiente = saldo - aNumero(form.valorPago);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const esLq = form.prefijo === 'LQ';
  // Cambiar DP ↔ LQ descarta lo autollenado del documento anterior (sede y referencia se conservan).
  const cambiarPrefijo = (prefijo) => setForm((f) => ({ ...FORMULARIO_VACIO, prefijo, idSede: f.idSede, referencia: f.referencia }));
  // Documentos DP ya usados en el comprobante (el buscador no los ofrece).
  const dpUsados = otrosDocs.filter((k) => k.startsWith('DP:')).map((k) => k.slice(3));

  // Escape cierra solo este modal (capture: que no llegue al modal de detalle que está debajo).
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key !== 'Escape' || buscando || saliendo) return;
      if (document.querySelector('.form-select-dropdown')) return;
      e.stopPropagation();
      if (sucio) setSaliendo(true);
      else onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [buscando, saliendo, sucio, onClose]);

  function elegirDocumento(documento) {
    setForm((f) => formularioDesdeDocumento(documento, f));
    setBuscando(false);
  }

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

  const dinero = (id, key, label, fuerte = false, requerido = false) => (
    <Campo id={id} label={label} span={12} requerido={requerido} error={err(key)}>
      <InputMoneda id={id} value={form[key]} invalid={!!err(key)} fuerte={fuerte} onChange={(x) => set({ [key]: x })} />
    </Campo>
  );
  const abrirBuscador = () => setBuscando(true);
  // Cifras de solo lectura del documento DP: "—" mientras no se haya elegido el documento.
  const conDoc = Boolean(form.docNumero);
  const monto = (v) => (conDoc ? formatMoneda(aNumero(v)) : '—');
  const menos = (v) => (!conDoc ? '—' : aNumero(v) > 0 ? `−${formatMoneda(aNumero(v))}` : formatMoneda(0));

  return (
    <>
      <div className="modal-overlay ai-overlay" role="presentation">
        <form className="modal-card ai-modal dpd-modal" role="dialog" aria-modal="true" aria-labelledby="dpd-title" noValidate onSubmit={handleSubmit}>
          <ModalHeader
            icon={item ? LuPencil : LuFilePlus2}
            tone="primary"
            title={item ? 'Editar ítem' : 'Agregar ítem'}
            titleId="dpd-title"
            subtitle={`Comprobante ${comprobante.numero} · Ítem ${numeroItem}`}
            onClose={pedirCerrar}
            closeLabel="Cerrar"
          />

          <div className="ai-body" ref={bodyRef}>
            <div className="ai-main">
              <section className="ai-grid" aria-label="Documento por pagar">
                <Campo id="dd-doc" label={esLq ? 'N° liquidación' : 'N° documento por pagar'} span={12} requerido error={err('docNumero')}>
                  <div className="ai-group">
                    <div className="dpd-prefijo">
                      <FormSelect id="dd-prefijo" value={form.prefijo} onChange={cambiarPrefijo} options={PREFIJO_OPTIONS} disabled={Boolean(item)} />
                    </div>
                    <div className="ai-input-wrap">
                      {esLq ? (
                        <input
                          id="dd-doc" className="ai-input" value={form.docNumero} placeholder="Número de la liquidación"
                          aria-invalid={!!err('docNumero')} onChange={(e) => set({ docNumero: e.target.value })}
                        />
                      ) : (
                        <>
                          <input
                            id="dd-doc" className="ai-input dpd-pick" value={form.docNumero} readOnly placeholder="Selecciona un documento"
                            aria-invalid={!!err('docNumero')} onClick={abrirBuscador}
                          />
                          <button type="button" className="ai-lookup" aria-label="Buscar documento por pagar" title="Buscar documento por pagar" onClick={abrirBuscador}>
                            <LuSearch className="icon" aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </Campo>

                <Campo id="dd-razon" label="Razón social" span={12} requerido={esLq} error={err('razonSocial')}>
                  <input
                    id="dd-razon" className="ai-input" value={form.razonSocial} readOnly={!esLq} tabIndex={esLq ? undefined : -1}
                    placeholder={esLq ? 'Tercero de la liquidación' : 'Se completa al elegir el documento'}
                    aria-invalid={!!err('razonSocial')} onChange={(e) => set({ razonSocial: e.target.value })}
                  />
                </Campo>
                <div className="ai-span-12">
                  <ResumenDatos
                    label="Datos del documento"
                    datos={[['Sede', form.idSede], ['Id. tercero', form.idTercero], ['Fecha de pago', form.fechaPago && formatFecha(form.fechaPago)], ['Concepto', form.concepto]]}
                  />
                </div>

                <Campo id="dd-tipodoc" label="Tipo de documento" span={3}>
                  <input id="dd-tipodoc" className="ai-input" value={form.tipoDoc} onChange={(e) => set({ tipoDoc: e.target.value })} />
                </Campo>
                <Campo id="dd-nodoc" label="N° documento" span={3}>
                  <input id="dd-nodoc" className="ai-input" value={form.noDocumento} onChange={(e) => set({ noDocumento: e.target.value })} />
                </Campo>
                <Campo id="dd-ref" label="Referencia" span={6}>
                  <input id="dd-ref" className="ai-input" value={form.referencia} onChange={(e) => set({ referencia: e.target.value })} />
                </Campo>
              </section>

              <section className="ai-grid" aria-label="Ajuste">
                <Campo id="dd-tipoaj" label="Tipo de ajuste" span={12} error={err('idTipoAjuste')}>
                  <div className="ai-group">
                    <div className="ai-input-wrap dpd-select">
                      <FormSelect id="dd-tipoaj" value={form.idTipoAjuste} onChange={(v) => set({ idTipoAjuste: v })} options={TIPO_AJUSTE_OPTIONS} invalid={!!err('idTipoAjuste')} />
                    </div>
                    <button type="button" className="dpd-bolt" aria-label="Acción del tipo de ajuste (sin acción por ahora)" title="Sin acción por ahora">
                      <LuZap className="icon" aria-hidden="true" />
                    </button>
                  </div>
                </Campo>
                <Campo id="dd-vajuste" label="Valor ajuste" span={4} error={err('valorAjuste')}>
                  <InputMoneda id="dd-vajuste" value={form.valorAjuste} invalid={!!err('valorAjuste')} onChange={(x) => set({ valorAjuste: x })} />
                </Campo>
                <Campo id="dd-base" label="Base ajuste" span={4}>
                  <InputMoneda id="dd-base" value={form.baseAjuste} onChange={(x) => set({ baseAjuste: x })} />
                </Campo>
                <Campo id="dd-naturaleza" label="Naturaleza" span={4}>
                  <input id="dd-naturaleza" className="ai-input" value={String(form.naturaleza)} readOnly tabIndex={-1} />
                </Campo>
              </section>
            </div>

            <aside className="ai-side" aria-label="Valores y saldos">
              {esLq ? (
                <>
                  {/* LQ: sin catálogo todavía, sus valores se digitan. */}
                  {dinero('dd-neto', 'totalNeto', 'Total neto')}
                  {dinero('dd-totaldoc', 'totalDocumento', 'Total documento')}
                  {dinero('dd-ant', 'antProveedores', 'Anticipos al proveedor')}
                  {dinero('dd-aplicar', 'valorPorAplicar', 'Valor por aplicar')}
                  <Campo id="dd-cta" label="Cuenta por pagar" span={12}>
                    <input id="dd-cta" className="ai-input" value={form.ctaXPagar} onChange={(e) => set({ ctaXPagar: e.target.value })} />
                  </Campo>

                  <dl className="ai-lineas">
                    <div><dt>Saldo contable</dt><dd>{formatMoneda(saldoContable)}</dd></div>
                    <div><dt>Saldo</dt><dd>{formatMoneda(saldo)}</dd></div>
                  </dl>
                </>
              ) : (
                // DP: los valores vienen del documento ya contabilizado; no se editan al pagar
                // (cambiarlos descuadraría el pago contra la cuenta por pagar). Solo Valor pago.
                <dl className="dpd-calculo">
                  <div className="dpd-calc-sec"><dt>Total neto</dt><dd>{monto(form.totalNeto)}</dd></div>
                  <div className="dpd-calc-sec dpd-calc-cta"><dt>Cuenta por pagar</dt><dd>{form.ctaXPagar || '—'}</dd></div>
                  <div><dt>Total documento</dt><dd>{monto(form.totalDocumento)}</dd></div>
                  <div><dt>Anticipos al proveedor</dt><dd>{menos(form.antProveedores)}</dd></div>
                  <div className="dpd-calc-sub"><dt>Saldo contable</dt><dd>{monto(saldoContable)}</dd></div>
                  <div><dt>Pagado en otros comprobantes</dt><dd>{menos(form.pagadoAntes)}</dd></div>
                  <div><dt>Valor por aplicar</dt><dd>{menos(form.valorPorAplicar)}</dd></div>
                  <div className="dpd-calc-sub dpd-calc-saldo"><dt>Saldo</dt><dd>{monto(saldo)}</dd></div>
                </dl>
              )}

              {dinero('dd-pago', 'valorPago', 'Valor pago', true, true)}

              <div className="ai-total" aria-live="polite">
                <span>Queda por pagar</span>
                <strong>{formatMoneda(pendiente)}</strong>
              </div>
            </aside>
          </div>

          <div className="modal-footer">
            <p className="ce-leyenda-req"><span aria-hidden="true">*</span> Campo obligatorio</p>
            <Button variant="secondary" onClick={pedirCerrar}>Cancelar</Button>
            <Button type="submit">Guardar</Button>
          </div>
        </form>
      </div>

      {saliendo && (
        <DescartarDocumentoModal
          titulo={item ? '¿Descartar los cambios del ítem?' : '¿Descartar este ítem?'}
          onSeguir={() => setSaliendo(false)}
          onDescartar={onClose}
        />
      )}

      {buscando && (
        <SeleccionarDocumentoPagarModal idTercero={comprobante.idTercero} razonSocial={comprobante.razonSocial} excluidos={dpUsados} onSelect={elegirDocumento} onClose={() => setBuscando(false)} />
      )}
    </>
  );
}
