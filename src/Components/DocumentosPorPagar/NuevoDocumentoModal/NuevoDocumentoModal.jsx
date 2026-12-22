'use client';

import { useEffect, useRef, useState } from 'react';
import {
  LuArrowRight, LuCheck, LuChevronLeft, LuChevronRight, LuFileText, LuPencil, LuSearch, LuTriangleAlert, LuWallet, LuX,
} from 'react-icons/lu';
import './NuevoDocumentoModal.css';
import Button from '@/Components/Button/Button';
import CatalogoAseguradorasModal from '@/Components/CatalogoAseguradorasModal/CatalogoAseguradorasModal';
import AreaFuncionalPickerModal from '@/Components/AreaFuncionalPickerModal/AreaFuncionalPickerModal';
import { AREAS_FUNCIONALES_CATALOGO } from '@/hooks/AreaFuncional/areaFuncional';
import DescartarDocumentoModal from '../DescartarDocumentoModal/DescartarDocumentoModal';
import DatePicker from '@/Components/DatePicker/DatePicker';
import FormSelect from '@/Components/FormSelect/FormSelect';
import ToggleSwitch from '@/Components/ToggleSwitch/ToggleSwitch';
import {
  CAT_RETEICA, CAT_RETEIVA, etiquetaActividad, etiquetaCategoria, etiquetaContribuyente,
} from '@/hooks/DocumentosPorPagar/itemDocumento';
import {
  CONCEPTO_OPTIONS, CUENTA_OPTIONS, SEDE_FORM_OPTIONS, TERCEROS_SELECTOR, TIPO_DOC_OPTIONS,
  aplicarTercero, buscarTercero, cambiarFechaDoc, cambiarVence, datosCuenta, documentoDuplicado, formularioDesdeDocumento,
  formularioInicial, plazoDelTercero, usarVenceSugerido, validarFormulario, venceSugerido,
} from '@/hooks/DocumentosPorPagar/nuevoDocumento';
import { anticiposDeTercero, registrosSinDocumento, totalAplicado } from '@/hooks/DocumentosPorPagar/anticipos';
import { useRegistrosAnticipos } from '@/hooks/DocumentosPorPagar/useRegistrosAnticipos';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import AnticiposProveedorModal from '../AnticiposProveedorModal/AnticiposProveedorModal';
import ResumenDatos from '../ResumenDatos/ResumenDatos';

// Campos del paso 1 (la factura que se tiene en la mano: quién la emite, su número y fechas);
// el resto de los obligatorios son del paso 2 (Observaciones, también del paso 2, no exige
// nada). Va primero el proveedor para que el duplicado (tercero + N° de documento) se detecte
// antes de llenar la contabilización (antes era al revés y el aviso salía al final).
const CAMPOS_PASO1 = ['idTercero', 'tipoDoc', 'noDocumento', 'fechaDoc', 'vence'];

const PASOS = [
  { value: 'proveedor', label: 'Proveedor', sub: 'Tercero, soporte, fechas y anticipos' },
  { value: 'contable', label: 'Contabilización', sub: 'Sede, centro de costo, concepto y cuenta' },
];

// Campo de formulario: etiqueta arriba, control y, si hay, mensaje de error o texto de ayuda.
// `opcional`: "(opcional)" junto a la etiqueta (todos los opcionales lo dicen, no solo uno).
// `ocultarLabel`: la etiqueta queda solo para lectores de pantalla (cuando el subtítulo del
// grupo ya dice lo mismo, ej. "Tercero").
function Campo({ id, label, span = 4, requerido = false, opcional = false, ocultarLabel = false, error, ayuda, children }) {
  return (
    <div className={`nd-field nd-span-${span}`}>
      <label htmlFor={id} className={ocultarLabel ? 'sr-only' : 'nd-label'}>
        {label}{requerido && <span className="nd-req" aria-hidden="true"> *</span>}
        {opcional && <span className="nd-opcional"> (opcional)</span>}
      </label>
      {children}
      {error && <p className="nd-error" id={`${id}-error`} role="alert">{error}</p>}
      {!error && ayuda && <p className="nd-help" id={`${id}-help`}>{ayuda}</p>}
    </div>
  );
}

function BotonBuscar({ label, onClick, icon: Icon = LuSearch }) {
  return (
    <button type="button" className="nd-lookup" aria-label={label} title={label} onClick={onClick}>
      <Icon className="icon" aria-hidden="true" />
    </button>
  );
}

// Modal "Nuevo documento": wizard de 2 pasos (Proveedor, Contabilización + observaciones) con riel
// lateral y stepper, como el de nueva cita. Guarda un borrador sin ítems. El padre lo monta solo mientras está abierto,
// así cada apertura arranca con un formulario limpio. `onGuardar` recibe el formulario
// ya validado. Con `documento` (un borrador existente) es el mismo formulario en modo
// edición: precargado y con otros textos; `onGuardar` recibe el formulario para actualizarlo.
// `documentos`: el catálogo, para no repetir tercero + N° de documento (misma regla que Importar).
export default function NuevoDocumentoModal({ hoy, documento = null, documentos = [], onClose, onGuardar, onAviso }) {
  const edicion = Boolean(documento);

  const [inicial] = useState(() => (documento ? formularioDesdeDocumento(documento, hoy) : formularioInicial(hoy)));
  const [form, setForm] = useState(inicial);
  const [tab, setTab] = useState('proveedor');
  const [intentado, setIntentado] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  // Guardado en curso (onGuardar puede devolver una promesa: la llamada al servidor). Mientras
  // dura, el formulario no se cierra ni cambia de paso; si falla, se muestra `errorGuardar`.
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState(null);
  // Selector de tercero abierto ('emisor') o cerrado (null).
  const [buscandoTercero, setBuscandoTercero] = useState(null);
  // Centro de costo: mismo picker y catálogo que el de área funcional del login.
  const [buscandoCCosto, setBuscandoCCosto] = useState(false);
  const [viendoAnticipos, setViendoAnticipos] = useState(false);
  // Datos tributarios del tercero (paso 1): plegados; son referencia, no se llenan.
  const [verTributarios, setVerTributarios] = useState(false);
  // Información adicional del paso 2 (opcional): plegada salvo que ya tenga algo (al editar).
  const [verAdicional, setVerAdicional] = useState(
    () => Boolean(inicial.referencia || inicial.inicioDepreciacion || inicial.observaciones),
  );
  const formRef = useRef(null);

  const duplicado = documentoDuplicado(form, documentos, documento?.numero ?? null);
  const errores = {
    ...validarFormulario(form),
    ...(duplicado && { noDocumento: `Ya existe la factura ${duplicado} con este número para este tercero.` }),
  };
  const sucio = JSON.stringify(form) !== JSON.stringify(inicial);
  // Vencimiento sugerido = fecha del documento + plazo de crédito del tercero. La ayuda dice de
  // dónde sale y, si el usuario eligió otra fecha, ofrece volver a la sugerida.
  const sugerido = venceSugerido(form);
  const plazo = plazoDelTercero(form);
  let ayudaVence;
  if (sugerido && form.vence === sugerido) {
    ayudaVence = plazo === 0 ? 'Sugerida: el tercero cobra de contado.' : `Sugerida: ${plazo} días de crédito del tercero.`;
  } else if (sugerido) {
    ayudaVence = (
      <>
        Sugerida: {formatFecha(sugerido)} ({plazo === 0 ? 'de contado' : `${plazo} días de crédito`}).{' '}
        <button type="button" className="nd-link" onClick={() => setForm((fo) => usarVenceSugerido(fo))}>Usar la sugerida</button>
      </>
    );
  }
  const { tipoCuenta, tipoEntidad } = datosCuenta(form.cuenta);
  const centroCosto = AREAS_FUNCIONALES_CATALOGO.find((a) => a.id === form.cCosto.trim()) ?? null;
  // Anticipos: lo aplicado a este documento y lo que el tercero aún tiene disponible.
  const tercero = buscarTercero(form.idTercero);
  const anticiposAplicados = totalAplicado(form.anticipos);
  // Anticipos del almacén compartido (incluye los creados en Anticipos), sin lo que este mismo
  // documento ya aplicó: al editarlo, eso vuelve a estar disponible.
  const registrosAnticipos = registrosSinDocumento(useRegistrosAnticipos(), documento?.numero);
  const saldoAnticipos = tercero ? anticiposDeTercero(tercero.id, registrosAnticipos).totales.saldo : 0;
  const disponibleAnticipos = Math.max(0, saldoAnticipos - anticiposAplicados);
  const hayDisponible = disponibleAnticipos > 0;
  function abrirAnticipos() {
    if (tercero) {
      setViendoAnticipos(true);
      return;
    }
    onAviso?.('Primero indica el tercero para ver sus anticipos.');
    document.getElementById('nd-tercero')?.focus();
  }
  const paso = PASOS.findIndex((x) => x.value === tab);
  const ultimo = paso === PASOS.length - 1;
  const claves = Object.keys(errores);
  // Claves con error de cada paso (el paso 2 es "todo lo que no es del paso 1").
  const erroresDe = (i) => {
    if (i === 0) return claves.filter((k) => CAMPOS_PASO1.includes(k));
    if (i === 1) return claves.filter((k) => !CAMPOS_PASO1.includes(k));
    return [];
  };
  const erroresPaso = erroresDe(paso);
  const mostrarAviso = intentado && erroresPaso.length > 0;
  // Un paso se desbloquea cuando todos los anteriores están completos.
  const desbloqueado = (i) => i <= paso || PASOS.slice(0, i).every((_, j) => erroresDe(j).length === 0);
  // El duplicado se avisa en cuanto se escribe el número (no espera a "Continuar"): es justo
  // lo que se quiere saber antes de seguir llenando.
  const err = (k) => (intentado || (k === 'noDocumento' && duplicado) ? errores[k] : undefined);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  // Abierta también si Inicio depreciación tiene un error visible: que no quede escondido.
  const adicionalAbierta = verAdicional || Boolean(err('inicioDepreciacion'));

  function pedirCerrar() {
    if (guardando) return;
    if (sucio) setSaliendo(true);
    else onClose();
  }

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key !== 'Escape' || saliendo) return;
      // Si hay un dropdown/calendario abierto, Escape es suyo.
      if (document.querySelector('.form-select-dropdown, .dp-panel, .cam-overlay, .afp-overlay, .anp-overlay')) return;
      // Escape cierra solo este modal (capture: que no llegue al de detalle que está debajo).
      e.stopPropagation();
      if (guardando) return;
      if (sucio) setSaliendo(true);
      else onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [sucio, saliendo, guardando, onClose]);

  // Espera al render con los mensajes, lleva la vista al primer error y le da el foco.
  const irAlPrimerError = () => requestAnimationFrame(() => {
    const msg = formRef.current?.querySelector('.nd-error');
    if (!msg) return;
    msg.scrollIntoView({ block: 'center', behavior: 'smooth' });
    document.getElementById(msg.id.replace(/-error$/, ''))?.focus({ preventScroll: true });
  });

  // Ir a un paso: atrás siempre se puede; adelante exige los pasos que se saltan.
  function ir(i) {
    if (guardando) return;
    for (let j = paso; j < i; j++) {
      if (erroresDe(j).length > 0) {
        setIntentado(true);
        setTab(PASOS[j].value);
        irAlPrimerError();
        return;
      }
    }
    // El paso al que se llega arranca limpio, sin avisos hasta que se intente avanzar.
    setIntentado(false);
    setTab(PASOS[i].value);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (guardando) return;
    if (!ultimo) {
      ir(paso + 1);
      return;
    }
    setIntentado(true);
    const conError = PASOS.findIndex((_, i) => erroresDe(i).length > 0);
    if (conError >= 0) {
      setTab(PASOS[conError].value);
      irAlPrimerError();
      return;
    }
    setGuardando(true);
    setErrorGuardar(null);
    try {
      // Si sale bien, el padre cierra este modal (y abre el detalle).
      await onGuardar(form);
    } catch {
      // El formulario sigue abierto con los datos intactos para reintentar.
      setErrorGuardar('No se pudo guardar la factura. Revisa tu conexión e intenta de nuevo.');
      setGuardando(false);
    }
  }

  const paso2 = (
      <section className="nd-section" aria-label="Contabilización">
        {/* Último paso: lo que se cargó en el paso 1, para no guardar con el tercero o el número
            equivocados. "Editar" vuelve al paso 1. */}
        <div className="nd-recap">
          <dl className="nd-recap-datos" aria-label="Datos del paso Proveedor">
            <div><dt>Tercero</dt><dd title={form.razonSocial}>{form.razonSocial || '—'}</dd></div>
            <div><dt>Documento</dt><dd>{form.tipoDoc && form.noDocumento ? `${form.tipoDoc} N° ${form.noDocumento}` : '—'}</dd></div>
            <div><dt>Vence</dt><dd>{form.vence ? formatFecha(form.vence) : '—'}</dd></div>
            <div><dt>Anticipos</dt><dd>{formatMoneda(anticiposAplicados)}</dd></div>
          </dl>
          <Button variant="secondary" size="sm" icon={LuPencil} onClick={() => ir(0)}>Editar</Button>
        </div>

        <div className="nd-grid">
          {/* Tres grupos, como el paso 1: dónde se imputa, cómo se registra y lo opcional al final. */}
          <h4 className="nd-grupo nd-grupo-primero nd-span-12">Imputación</h4>

          <Campo id="nd-sede" label="Sede" span={6} requerido error={err('idSede')}>
            <FormSelect id="nd-sede" value={form.idSede} onChange={(v) => set({ idSede: v })} options={SEDE_FORM_OPTIONS} required />
          </Campo>

          <Campo id="nd-ccosto" label="Centro de costo" span={6} requerido error={err('cCosto')}>
            {/* Se elige solo desde el selector: muestra "ID - Descripción", guarda el ID. */}
            <div className="nd-input-wrap">
              <input
                id="nd-ccosto"
                className="nd-input nd-input-picker"
                value={centroCosto ? `${centroCosto.id} - ${centroCosto.descripcion}` : form.cCosto}
                placeholder="Selecciona un centro de costo"
                readOnly
                aria-haspopup="dialog"
                aria-invalid={!!err('cCosto')}
                data-required-empty={form.cCosto ? undefined : 'true'}
                onClick={() => setBuscandoCCosto(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setBuscandoCCosto(true);
                  }
                }}
              />
              <BotonBuscar label="Buscar centro de costo" onClick={() => setBuscandoCCosto(true)} />
            </div>
          </Campo>

          <h4 className="nd-grupo nd-span-12">Registro contable</h4>

          {/* "Fecha contable" y no "Fecha": en el paso 1 ya hubo fecha del documento y de vencimiento. */}
          <Campo id="nd-fecha" label="Fecha contable" span={6} requerido error={err('fecha')}>
            <DatePicker id="nd-fecha" value={form.fecha} onChange={(v) => set({ fecha: v })} required invalid={!!err('fecha')} />
          </Campo>

          <Campo id="nd-concepto" label="Concepto" span={6} requerido error={err('concepto')}>
            <FormSelect
              id="nd-concepto"
              value={form.concepto}
              onChange={(v) => set({ concepto: v })}
              options={CONCEPTO_OPTIONS}
              placeholder="Selecciona un concepto"
              required
            />
          </Campo>

          <Campo id="nd-cuenta" label="Cuenta" span={12} requerido error={err('cuenta')}>
            <FormSelect
              id="nd-cuenta"
              value={form.cuenta}
              onChange={(v) => set({ cuenta: v })}
              options={CUENTA_OPTIONS}
              placeholder="Selecciona una cuenta"
              required
            />
          </Campo>

          {/* Vienen de la cuenta y no se editan: franja de resumen, solo con cuenta elegida. */}
          {form.cuenta && (
            <div className="nd-span-12">
              <ResumenDatos
                label="Datos de la cuenta"
                datos={[['Tipo de cuenta', tipoCuenta], ['Tipo de entidad', tipoEntidad]]}
              />
            </div>
          )}

          {/* Información adicional: tres campos opcionales que casi nunca se llenan, plegados para
              que el paso quepa sin scroll. Arranca abierta si alguno ya tiene valor (al editar) o si
              Inicio depreciación tiene un error. */}
          <div className="nd-grupo nd-span-12 nd-grupo-plegable">
            <button
              type="button"
              className="nd-grupo-toggle"
              aria-expanded={adicionalAbierta}
              aria-controls="nd-adicional"
              onClick={() => setVerAdicional(!adicionalAbierta)}
            >
              <LuChevronRight className={`icon${adicionalAbierta ? ' nd-disclosure-abierto' : ''}`} aria-hidden="true" />
              Información adicional <span className="nd-opcional">(opcional)</span>
            </button>
            {!adicionalAbierta && <span className="nd-grupo-hint">Referencia, inicio de depreciación y observaciones</span>}
          </div>

          {adicionalAbierta && (
            <div id="nd-adicional" className="nd-span-12 nd-grid">
              <Campo id="nd-referencia" label="Referencia" span={6} opcional>
                <input id="nd-referencia" className="nd-input" value={form.referencia} onChange={(e) => set({ referencia: e.target.value })} />
              </Campo>

              <Campo id="nd-inicio-dep" label="Inicio depreciación" span={6} opcional error={err('inicioDepreciacion')}>
                <DatePicker
                  id="nd-inicio-dep"
                  value={form.inicioDepreciacion}
                  onChange={(v) => set({ inicioDepreciacion: v })}
                  min={form.fecha || undefined}
                  clearable
                  invalid={!!err('inicioDepreciacion')}
                />
              </Campo>

              <Campo id="nd-observaciones" label="Observaciones" span={12} opcional>
                <textarea
                  id="nd-observaciones"
                  className="nd-input nd-textarea"
                  rows={2}
                  value={form.observaciones}
                  onChange={(e) => set({ observaciones: e.target.value })}
                />
              </Campo>
            </div>
          )}
        </div>
      </section>
  );

  const paso1 = (
      <section className="nd-section" aria-label="Datos del proveedor">
        <div className="nd-grid">
          {/* Tres grupos con subtítulo: quién es el proveedor, qué documento entregó y cómo
              se paga (anticipos y pago electrónico). */}
          <h4 className="nd-grupo nd-grupo-primero nd-span-12">Tercero<span className="nd-req" aria-hidden="true"> *</span></h4>

          <Campo id="nd-tercero" label="Tercero" span={12} requerido ocultarLabel error={err('idTercero')}>
            {/* Un solo campo, como en Comprobantes de egreso: se elige desde el selector y
                muestra "Id - Razón social"; guarda las dos partes por separado. */}
            <div className="nd-input-wrap">
              <input
                id="nd-tercero"
                className="nd-input nd-input-picker"
                value={form.razonSocial ? `${form.idTercero} - ${form.razonSocial}` : form.idTercero}
                placeholder="Selecciona un tercero"
                readOnly
                aria-haspopup="dialog"
                aria-invalid={!!err('idTercero')}
                data-required-empty={form.idTercero ? undefined : 'true'}
                onClick={() => setBuscandoTercero('emisor')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setBuscandoTercero('emisor');
                  }
                }}
              />
              <BotonBuscar label="Buscar tercero" onClick={() => setBuscandoTercero('emisor')} />
            </div>
          </Campo>

          {/* Datos tributarios: vienen del tercero, no se editan y aquí solo son referencia
              (de ellos salen los % de los ítems): plegados y con su significado, no el código
              ("NR", "00"), igual que en el modal de ítem. Sin tercero no se muestran. */}
          {tercero && (
            <div className="nd-span-12 nd-tributarios">
              <button
                type="button"
                className="nd-disclosure"
                aria-expanded={verTributarios}
                aria-controls="nd-tributarios"
                onClick={() => setVerTributarios((x) => !x)}
              >
                <LuChevronRight className={`icon${verTributarios ? ' nd-disclosure-abierto' : ''}`} aria-hidden="true" />
                {verTributarios ? 'Ocultar datos tributarios' : 'Ver datos tributarios'}
              </button>
              {verTributarios && (
                <div id="nd-tributarios">
                  <ResumenDatos
                    label="Datos tributarios del tercero"
                    datos={[
                      ['Contribuyente', etiquetaContribuyente(form.contribuyente)],
                      ['Autorretenedor', form.autorretenedor],
                      ['Categoría reteica', etiquetaCategoria(CAT_RETEICA, form.catReteica)],
                      ['Categoría reteiva', etiquetaCategoria(CAT_RETEIVA, form.catReteiva)],
                      ['Actividad económica', etiquetaActividad(form.actEcon)],
                    ]}
                  />
                </div>
              )}
            </div>
          )}

          <h4 className="nd-grupo nd-span-12">Documento del proveedor</h4>

          <Campo id="nd-tipo-doc" label="Tipo de documento" span={6} requerido error={err('tipoDoc')}>
            <FormSelect
              id="nd-tipo-doc"
              value={form.tipoDoc}
              onChange={(v) => set({ tipoDoc: v })}
              options={TIPO_DOC_OPTIONS}
              placeholder="Selecciona un tipo"
              required
            />
          </Campo>

          <Campo id="nd-numero" label="N° de documento" span={6} requerido error={err('noDocumento')}>
            <input
              id="nd-numero"
              className="nd-input"
              value={form.noDocumento}
              aria-invalid={!!err('noDocumento')}
              onChange={(e) => set({ noDocumento: e.target.value })}
            />
          </Campo>

          <Campo id="nd-fecha-doc" label="Fecha del documento" span={6} requerido error={err('fechaDoc')}>
            <DatePicker id="nd-fecha-doc" value={form.fechaDoc} onChange={(v) => setForm((fo) => cambiarFechaDoc(fo, v))} required invalid={!!err('fechaDoc')} />
          </Campo>

          <Campo id="nd-vence" label="Fecha de vencimiento" span={6} requerido error={err('vence')} ayuda={ayudaVence}>
            <DatePicker
              id="nd-vence"
              value={form.vence}
              onChange={(v) => setForm((fo) => cambiarVence(fo, v))}
              min={form.fechaDoc || undefined}
              required
              invalid={!!err('vence')}
            />
          </Campo>

          {/* Pago: anticipos que se descuentan y cómo se paga. "Pago electrónico" estaba junto
              al N° de documento, pero es del pago, no del soporte del proveedor. */}
          <h4 className="nd-grupo nd-span-12">Pago</h4>

          {/* Anticipos: un bloque que dice qué hay y qué hacer, no un campo de dinero con lupa.
              El botón abre el mismo selector (AnticiposProveedorModal). */}
          <div className="nd-span-12 nd-anticipos" id="nd-anticipos">
            {!tercero && (
              <p className="nd-anticipos-texto nd-anticipos-muted">Elige el tercero para ver sus anticipos.</p>
            )}
            {tercero && anticiposAplicados > 0 && (
              <>
                <p className="nd-anticipos-texto">
                  Anticipos aplicados: <strong>{formatMoneda(anticiposAplicados)}</strong>
                  {hayDisponible && (
                    <span className="nd-anticipos-muted"> · Quedan {formatMoneda(disponibleAnticipos)} disponibles</span>
                  )}
                </p>
                <Button variant="secondary" size="sm" onClick={abrirAnticipos}>Cambiar</Button>
              </>
            )}
            {tercero && anticiposAplicados === 0 && hayDisponible && (
              <>
                <p className="nd-anticipos-texto">
                  {form.razonSocial} tiene <strong>{formatMoneda(disponibleAnticipos)}</strong> en anticipos disponibles.
                </p>
                <Button variant="outline" size="sm" icon={LuWallet} onClick={abrirAnticipos}>Aplicar anticipos</Button>
              </>
            )}
            {tercero && anticiposAplicados === 0 && !hayDisponible && (
              <p className="nd-anticipos-texto nd-anticipos-muted">Sin anticipos disponibles.</p>
            )}
          </div>

          <div className="nd-span-12">
            <ToggleSwitch
              label="Pago electrónico"
              checked={form.pagoElectronico}
              onChange={(v) => set({ pagoElectronico: v })}
            />
          </div>

          {/* Sin "Id. tercero Rtn."/"Razón social" (repetían el emisor: aplicarTercero los
              mantiene iguales) ni Estado/Tipo de registro (siempre Borrador/DocumentosPorPagar). */}
        </div>
      </section>
  );

  return (
    <div className="modal-overlay" role="presentation">
      <div className="modal-card nd-modal" role="dialog" aria-modal="true" aria-labelledby="nd-modal-title">
        <nav className="nd-rail" aria-label="Pasos de la factura">
          <div className="nd-rail-header">
            <div className="nd-eyebrow">{edicion ? 'Editar factura' : 'Nueva factura'}</div>
            <h3 className="nd-rail-title" id="nd-modal-title">Factura por pagar</h3>
            <div className="nd-rail-sub">
              <LuFileText className="icon" aria-hidden="true" />
              <span>{edicion ? `Factura ${documento.numero}` : 'Se guarda como borrador'}</span>
            </div>
          </div>
          <ol className="nd-rail-nav">
            {PASOS.map((x, i) => {
              const locked = !desbloqueado(i);
              const cls = ['nd-rail-step', i === paso && 'active', i < paso && 'done', locked && 'locked'].filter(Boolean).join(' ');
              return (
                <li key={x.value}>
                  <button
                    type="button"
                    className={cls}
                    aria-current={i === paso ? 'step' : undefined}
                    aria-disabled={locked}
                    onClick={() => { if (!locked && i !== paso) ir(i); }}
                  >
                    <span className="nd-rail-circle">{i < paso ? <LuCheck aria-hidden="true" /> : i + 1}</span>
                    <span>
                      <span className="nd-rail-name">{x.label}</span>
                      <span className="nd-rail-hint">{x.sub}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <form ref={formRef} className="nd-main" onSubmit={handleSubmit} noValidate>
          <div className="nd-main-header">
            <div>
              <div className="nd-main-title">{PASOS[paso].label}</div>
              <div className="nd-main-sub">Paso {paso + 1} de {PASOS.length}</div>
            </div>
            <button type="button" className="nd-close" aria-label="Cerrar formulario" title="Cerrar" onClick={pedirCerrar} disabled={guardando}>
              <LuX className="icon" aria-hidden="true" />
            </button>
          </div>

          <div className="nd-body">
            {errorGuardar && (
              <div className="nd-alert" role="alert">
                <LuTriangleAlert className="icon" aria-hidden="true" />
                <span>{errorGuardar}</span>
              </div>
            )}
            {mostrarAviso && (
              <div className="nd-alert" role="alert">
                <LuTriangleAlert className="icon" aria-hidden="true" />
                <span>
                  Completa los campos obligatorios para continuar
                  {' '}({erroresPaso.length} {erroresPaso.length === 1 ? 'pendiente' : 'pendientes'}).
                </span>
              </div>
            )}
            {tab === 'proveedor' && paso1}
            {tab === 'contable' && paso2}
          </div>

          <div className="nd-footer">
            {paso === 0
              ? <Button variant="secondary" onClick={pedirCerrar} disabled={guardando}>Cancelar</Button>
              : <Button variant="secondary" icon={LuChevronLeft} onClick={() => ir(paso - 1)} disabled={guardando}>Atrás</Button>}
            {ultimo
              ? <Button type="submit" loading={guardando}>{guardando ? 'Guardando…' : edicion ? 'Guardar cambios' : 'Guardar borrador'}</Button>
              : <Button type="submit">Continuar<LuArrowRight className="icon" aria-hidden="true" /></Button>}
          </div>
        </form>

        {buscandoTercero && (
          <CatalogoAseguradorasModal
            catalogo={TERCEROS_SELECTOR}
            titulo="Seleccionar tercero"
            onClose={() => setBuscandoTercero(null)}
            onSelect={(id) => setForm((f) => aplicarTercero(f, id))}
          />
        )}

        {viendoAnticipos && tercero && (
          <AnticiposProveedorModal
            idTercero={tercero.id}
            razonSocial={tercero.razonSocial}
            registros={registrosAnticipos}
            aplicados={form.anticipos}
            onAplicar={(lista) => {
              set({ anticipos: lista });
              setViendoAnticipos(false);
              onAviso?.(lista.length
                ? `${lista.length === 1 ? 'Se aplicó 1 anticipo' : `Se aplicaron ${lista.length} anticipos`} por ${formatMoneda(totalAplicado(lista))}.`
                : 'Se quitaron los anticipos de la factura.');
            }}
            onClose={() => setViendoAnticipos(false)}
            onExportar={() => onAviso?.('Exportar anticipos (próxima iteración).')}
          />
        )}

        {buscandoCCosto && (
          <AreaFuncionalPickerModal
            titulo="Seleccionar Centro de costo"
            nombre="centro de costo"
            area={centroCosto}
            onClose={() => setBuscandoCCosto(false)}
            onSelect={(a) => set({ cCosto: a.id })}
          />
        )}

        {saliendo && <DescartarDocumentoModal onSeguir={() => setSaliendo(false)} onDescartar={onClose} />}
      </div>
    </div>
  );
}
