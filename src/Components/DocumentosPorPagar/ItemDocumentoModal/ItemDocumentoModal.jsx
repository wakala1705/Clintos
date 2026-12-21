'use client';

import { useEffect, useRef, useState } from 'react';
import { LuPackagePlus, LuSearch } from 'react-icons/lu';
import './ItemDocumentoModal.css';
import Button from '@/Components/Button/Button';
import CatalogoAseguradorasModal from '@/Components/CatalogoAseguradorasModal/CatalogoAseguradorasModal';
import FormSelect from '@/Components/FormSelect/FormSelect';
import AreaFuncionalPickerModal from '@/Components/AreaFuncionalPickerModal/AreaFuncionalPickerModal';
import { AREAS_FUNCIONALES_CATALOGO } from '@/hooks/AreaFuncional/areaFuncional';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import ResumenDatos from '../ResumenDatos/ResumenDatos';
import DescartarDocumentoModal from '../DescartarDocumentoModal/DescartarDocumentoModal';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import { TERCEROS_SELECTOR } from '@/hooks/DocumentosPorPagar/nuevoDocumento';
import {
  ACTIVOS, ADICIONES, CODIGOS_DIFERIDO, IMPORTACIONES, IVA_OPTIONS, RETEFUENTE_OPTIONS, RETEICA_OPTIONS, RETEIVA_OPTIONS,
  SEDE_ITEM_OPTIONS, aNumero, aplicarTerceroItem, calcularForm, construirItem, filtrarGastos, formDesdeItem,
  gastoPorCodigo, itemInicial, validarItem,
} from '@/hooks/DocumentosPorPagar/itemDocumento';

// Campo: etiqueta arriba, control y mensaje de error. `span` = columnas de 12.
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

function Casilla({ id, label, checked, onChange }) {
  return (
    <label className="ai-check" htmlFor={id}>
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

// Importe: al escribir muestra lo digitado; al salir del campo, con formato de moneda (750.000,00).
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

// Modal "Agregar ítem" de un documento en borrador. Reproduce los campos de la pestaña
// General del formulario "Editando detalle" del sistema anterior: a la izquierda qué se
// gasta y a quién (los datos de catálogo, en franjas de solo lectura); a la derecha, fijo,
// los valores con su Total a pagar. El padre lo monta solo mientras está abierto;
// `onGuardar` recibe el ítem ya construido (con su número).
// `item` (opcional): ítem existente que se edita; sin él, se agrega uno nuevo al final.
// Cerrar con cambios (X, Cancelar o Escape) pide confirmar antes de descartarlos; el clic
// fuera del modal no lo cierra (son muchos campos para perderlos por un clic de más).
export default function ItemDocumentoModal({ documento, item, onClose, onGuardar, onAviso }) {
  const numeroItem = item ? item.item : documento.items.length + 1;
  const [inicial] = useState(() => (item ? formDesdeItem(item, documento) : itemInicial(documento)));
  const [form, setForm] = useState(inicial);
  const [intentado, setIntentado] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const sucio = JSON.stringify(form) !== JSON.stringify(inicial);
  function pedirCerrar() {
    if (sucio) setSaliendo(true);
    else onClose();
  }
  const [buscandoTercero, setBuscandoTercero] = useState(false);
  // Centro de costo: mismo picker y catálogo que el del nuevo documento (área funcional).
  const [buscandoCCosto, setBuscandoCCosto] = useState(false);
  const bodyRef = useRef(null);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const errores = validarItem(form);
  const err = (k) => (intentado ? errores[k] : undefined);
  const { valores: v, autRet } = calcularForm(form);
  const gasto = gastoPorCodigo(form.codGasto);
  const centroCosto = AREAS_FUNCIONALES_CATALOGO.find((a) => a.id === form.cCosto.trim()) ?? null;
  const gastosOptions = filtrarGastos(form.filtrarConcepto, form.porIdGasto)
    .map((g) => ({ value: g.codGasto, label: g.gasto }));
  const avisoLupa = (nombre) => () => onAviso?.(`Buscador de ${nombre} (próxima iteración).`);

  // Escape cierra solo este modal (capture: que no llegue al modal de detalle que está debajo).
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key !== 'Escape' || buscandoTercero || saliendo) return;
      if (document.querySelector('.form-select-dropdown, .cam-overlay, .afp-overlay')) return;
      e.stopPropagation();
      if (sucio) setSaliendo(true);
      else onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [buscandoTercero, saliendo, sucio, onClose]);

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
    onGuardar(construirItem(form, numeroItem));
  }

  const lupa = (label, onClick) => (
    <button type="button" className="ai-lookup" aria-label={label} title={label} onClick={onClick}>
      <LuSearch className="icon" aria-hidden="true" />
    </button>
  );

  return (
    <div className="modal-overlay ai-overlay" role="presentation">
      <form className="modal-card ai-modal" role="dialog" aria-modal="true" aria-labelledby="ai-title" noValidate onSubmit={handleSubmit}>
        <ModalHeader
          icon={LuPackagePlus}
          tone="primary"
          title={item ? 'Editar ítem' : 'Agregar ítem'}
          titleId="ai-title"
          subtitle={`Factura ${documento.numero} · Ítem ${numeroItem}`}
          onClose={pedirCerrar}
          closeLabel="Cerrar sin guardar"
        />

        <div className="ai-body" ref={bodyRef}>
          <div className="ai-main">
            <section className="ai-grid" aria-label="Imputación del gasto">
              <Campo id="ai-sede" label="Sede" span={4}>
                <FormSelect id="ai-sede" value={form.idSede} onChange={(x) => set({ idSede: x })} options={SEDE_ITEM_OPTIONS} />
              </Campo>
              <Campo id="ai-ccosto" label="Centro de costo" span={8} requerido error={err('cCosto')}>
                {/* Igual que en el nuevo documento: se elige solo desde el selector,
                    muestra "ID - Descripción" y guarda el ID. */}
                <div className="ai-input-wrap">
                  <input
                    id="ai-ccosto"
                    className="ai-input ai-input-picker"
                    value={centroCosto ? `${centroCosto.id} - ${centroCosto.descripcion}` : form.cCosto}
                    placeholder="Selecciona un centro de costo"
                    readOnly
                    aria-haspopup="dialog"
                    aria-invalid={!!err('cCosto')}
                    onClick={() => setBuscandoCCosto(true)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setBuscandoCCosto(true);
                      }
                    }}
                  />
                  {lupa('Buscar centro de costo', () => setBuscandoCCosto(true))}
                </div>
              </Campo>

              {form.filtrarConcepto && (
                <Campo id="ai-por-id" label="Código contiene" span={4}>
                  <input id="ai-por-id" className="ai-input" value={form.porIdGasto} onChange={(e) => set({ porIdGasto: e.target.value })} />
                </Campo>
              )}
              <Campo id="ai-gasto" label="Código de gasto" span={form.filtrarConcepto ? 8 : 12} requerido error={err('codGasto')}>
                <FormSelect
                  id="ai-gasto"
                  value={form.codGasto}
                  onChange={(x) => set({ codGasto: x })}
                  options={gastosOptions}
                  placeholder="Selecciona un gasto"
                  invalid={!!err('codGasto')}
                  required
                />
              </Campo>
              <div className="ai-span-12">
                <ResumenDatos
                  label="Datos del gasto"
                  datos={[['Egreso contable', gasto?.egrCont], ['Cuenta del gasto', gasto?.cuentaGasto], ['Naturaleza', gasto?.naturaleza]]}
                />
              </div>

              <div className="ai-span-12 ai-opciones">
                <Casilla
                  id="ai-filtrar" label="Filtrar por concepto" checked={form.filtrarConcepto}
                  onChange={(c) => set({ filtrarConcepto: c, porIdGasto: c ? form.porIdGasto : '' })}
                />
                <Casilla
                  id="ai-diferido" label="Es diferido" checked={form.esDiferido}
                  onChange={(c) => set({ esDiferido: c, codDiferido: c ? form.codDiferido : '' })}
                />
                <Casilla
                  id="ai-activo-fijo" label="Manejo activo fijo" checked={form.manejoActivoFijo}
                  onChange={(c) => set({ manejoActivoFijo: c, noActivo: c ? form.noActivo : '', noAdicion: c ? form.noAdicion : '' })}
                />
              </div>

              {form.esDiferido && (
                <Campo id="ai-cod-diferido" label="Código diferido" span={6} requerido error={err('codDiferido')}>
                  <FormSelect
                    id="ai-cod-diferido"
                    value={form.codDiferido}
                    onChange={(x) => set({ codDiferido: x })}
                    options={CODIGOS_DIFERIDO}
                    placeholder="Selecciona una opción"
                    invalid={!!err('codDiferido')}
                  />
                </Campo>
              )}
              {form.manejoActivoFijo && (
                <>
                  <Campo id="ai-no-activo" label="N° de activo" span={3} requerido error={err('noActivo')}>
                    <FormSelect
                      id="ai-no-activo"
                      value={form.noActivo}
                      onChange={(x) => set({ noActivo: x })}
                      options={ACTIVOS}
                      placeholder="Selecciona"
                      invalid={!!err('noActivo')}
                    />
                  </Campo>
                  <Campo id="ai-no-adicion" label="N° de adición" span={3}>
                    <FormSelect id="ai-no-adicion" value={form.noAdicion} onChange={(x) => set({ noAdicion: x })} options={ADICIONES} placeholder="Selecciona" />
                  </Campo>
                </>
              )}
            </section>

            <section className="ai-grid" aria-label="Tercero">
              <Campo id="ai-tercero" label="Tercero" span={12} requerido error={err('idTercero')}>
                {/* Un solo campo, como en Nuevo documento: se elige desde el selector y muestra
                    "Id - Razón social"; guarda las dos partes por separado. */}
                <div className="ai-input-wrap">
                  <input
                    id="ai-tercero"
                    className="ai-input ai-input-picker"
                    value={form.razonSocial ? `${form.idTercero} - ${form.razonSocial}` : form.idTercero}
                    placeholder="Selecciona un tercero"
                    readOnly
                    aria-haspopup="dialog"
                    aria-invalid={!!err('idTercero')}
                    onClick={() => setBuscandoTercero(true)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setBuscandoTercero(true);
                      }
                    }}
                  />
                  {lupa('Buscar tercero', () => setBuscandoTercero(true))}
                </div>
              </Campo>
              <div className="ai-span-12">
                <ResumenDatos
                  label="Datos tributarios del tercero"
                  datos={[
                    ['Contribuyente', form.contribuyente], ['Autorretenedor', form.autorretenedor],
                    ['Categoría reteica', form.catReteica], ['Categoría reteiva', form.catReteiva], ['Actividad económica', form.actEcon],
                  ]}
                />
              </div>
              <Campo id="ai-importacion" label="Importación" span={6}>
                <FormSelect id="ai-importacion" value={form.idImportacion} onChange={(x) => set({ idImportacion: x })} options={IMPORTACIONES} />
              </Campo>
            </section>
          </div>

          <aside className="ai-side" aria-label="Valores e impuestos">
            <Campo id="ai-neto" label="Valor neto" span={12} requerido error={err('valorNeto')}>
              <InputMoneda id="ai-neto" value={form.valorNeto} invalid={!!err('valorNeto')} onChange={(x) => set({ valorNeto: x })} />
            </Campo>

            <div className="ai-impuesto">
              <label htmlFor="ai-tipo-iva" className="ai-label">IVA</label>
              <div className="ai-impuesto-fila">
                <FormSelect id="ai-tipo-iva" value={form.tipoIva} onChange={(x) => set({ tipoIva: x })} options={IVA_OPTIONS} />
                <output className="ai-valor" aria-label="Valor IVA">{formatMoneda(v.iva)}</output>
              </div>
            </div>
            <div className="ai-impuesto">
              <label htmlFor="ai-tipo-rtfn" className="ai-label">Retefuente</label>
              <div className="ai-impuesto-fila">
                <FormSelect id="ai-tipo-rtfn" value={form.tipoRtfn} onChange={(x) => set({ tipoRtfn: x })} options={RETEFUENTE_OPTIONS} />
                <output className="ai-valor" aria-label="Valor retefuente">{formatMoneda(v.retefuente)}</output>
              </div>
            </div>
            {/* Reteica / reteiva: arrancan en la categoría del tercero y se pueden cambiar. */}
            <div className="ai-impuesto">
              <label htmlFor="ai-tipo-reteica" className="ai-label">Reteica</label>
              <div className="ai-impuesto-fila">
                <FormSelect id="ai-tipo-reteica" value={form.tipoReteica} onChange={(x) => set({ tipoReteica: x })} options={RETEICA_OPTIONS} />
                <output className="ai-valor" aria-label="Valor reteica">{formatMoneda(v.reteica)}</output>
              </div>
            </div>
            <div className="ai-impuesto">
              <label htmlFor="ai-tipo-reteiva" className="ai-label">Reteiva</label>
              <div className="ai-impuesto-fila">
                <FormSelect id="ai-tipo-reteiva" value={form.tipoReteiva} onChange={(x) => set({ tipoReteiva: x })} options={RETEIVA_OPTIONS} />
                <output className="ai-valor" aria-label="Valor reteiva">{formatMoneda(v.reteiva)}</output>
              </div>
            </div>
            {/* Sobretasa: % digitado sobre el valor neto; al lado, su valor. */}
            <div className="ai-impuesto">
              <label htmlFor="ai-sobretasa" className="ai-label">Sobretasa (%)</label>
              <div className="ai-impuesto-fila">
                <input
                  id="ai-sobretasa"
                  className="ai-input ai-num"
                  value={form.sobretasaPct}
                  inputMode="decimal"
                  placeholder="0"
                  aria-invalid={!!err('sobretasaPct')}
                  aria-describedby={err('sobretasaPct') ? 'ai-sobretasa-error' : undefined}
                  onChange={(e) => set({ sobretasaPct: e.target.value.replace(/[^\d.,]/g, '') })}
                />
                <output className="ai-valor" aria-label="Valor sobretasa">{formatMoneda(v.sobretasa)}</output>
              </div>
              {err('sobretasaPct') && <p className="ai-error" id="ai-sobretasa-error" role="alert">{err('sobretasaPct')}</p>}
            </div>
            <div className="ai-impuesto">
              <label htmlFor="ai-descuento" className="ai-label">Descuento</label>
              <div className="ai-impuesto-fila">
                <InputMoneda id="ai-descuento" value={form.descuento} invalid={!!err('descuento')} onChange={(x) => set({ descuento: x })} />
              </div>
              {err('descuento') && <p className="ai-error" id="ai-descuento-error" role="alert">{err('descuento')}</p>}
            </div>

            {/* Sin "Redondeo": era un 1.000 fijo heredado del sistema anterior que no entraba en
                ningún cálculo (calculos.js redondea a centavos por concepto). */}
            <dl className="ai-lineas">
              <div><dt>Autorretención</dt><dd>{autRet ? 'Sí' : 'No'}</dd></div>
            </dl>

            <div className="ai-total" aria-live="polite">
              <span>Total a pagar</span>
              <strong>{formatMoneda(v.total)}</strong>
            </div>
          </aside>
        </div>

        <div className="modal-footer">
          <Button variant="secondary" onClick={pedirCerrar}>Cancelar</Button>
          <Button type="submit">{item ? 'Guardar ítem' : 'Agregar ítem'}</Button>
        </div>

        {buscandoTercero && (
          <CatalogoAseguradorasModal
            catalogo={TERCEROS_SELECTOR}
            titulo="Seleccionar tercero"
            onClose={() => setBuscandoTercero(false)}
            onSelect={(id) => setForm((f) => aplicarTerceroItem(f, id))}
          />
        )}
      </form>

      {/* Fuera del <form>: Enter en su buscador no debe enviar el ítem. */}
      {buscandoCCosto && (
        <AreaFuncionalPickerModal
          titulo="Seleccionar Centro de costo"
          nombre="centro de costo"
          area={centroCosto}
          onClose={() => setBuscandoCCosto(false)}
          onSelect={(a) => set({ cCosto: a.id })}
        />
      )}

      {saliendo && (
        <DescartarDocumentoModal
          titulo={item ? '¿Descartar los cambios del ítem?' : '¿Descartar este ítem?'}
          descripcion="Perderás lo que ingresaste en este formulario. Esta acción no se puede deshacer."
          onSeguir={() => setSaliendo(false)}
          onDescartar={onClose}
        />
      )}
    </div>
  );
}
