'use client';

import { useEffect, useRef, useState } from 'react';
import {
  LuArrowRight, LuCheck, LuChevronLeft, LuFileText, LuSearch, LuTriangleAlert, LuX,
} from 'react-icons/lu';
import './NuevoDocumentoModal.css';
import Button from '@/Components/Button/Button';
import CatalogoAseguradorasModal from '@/Components/CatalogoAseguradorasModal/CatalogoAseguradorasModal';
import AreaFuncionalPickerModal from '@/Components/AreaFuncionalPickerModal/AreaFuncionalPickerModal';
import { AREAS_FUNCIONALES_CATALOGO } from '@/hooks/AreaFuncional/areaFuncional';
import DescartarDocumentoModal from '../DescartarDocumentoModal/DescartarDocumentoModal';
import DatePicker from '@/Components/DatePicker/DatePicker';
import FormSelect from '@/Components/FormSelect/FormSelect';
import {
  CONCEPTO_OPTIONS, CUENTA_OPTIONS, SEDE_FORM_OPTIONS, TERCEROS_SELECTOR, TIPO_DOC_OPTIONS,
  aplicarTercero, aplicarTerceroRtn, buscarTercero, datosCuenta, formularioDesdeDocumento, formularioInicial, validarFormulario,
} from '@/hooks/DocumentosPorPagar/nuevoDocumento';
import { anticiposDeTercero, registrosSinDocumento, totalAplicado } from '@/hooks/DocumentosPorPagar/anticipos';
import { useRegistrosAnticipos } from '@/hooks/DocumentosPorPagar/useRegistrosAnticipos';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import AnticiposProveedorModal from '../AnticiposProveedorModal/AnticiposProveedorModal';

// Campos del paso 1; el resto de los obligatorios son del paso 2. Observaciones no exige nada.
const CAMPOS_PASO1 = ['idSede', 'cCosto', 'fecha', 'concepto', 'inicioDepreciacion', 'cuenta'];

const PASOS = [
  { value: 'documento', label: 'Documento', sub: 'Sede, centro de costo, concepto y cuenta' },
  { value: 'emisor', label: 'Emisor', sub: 'Tercero, datos tributarios y soporte' },
  { value: 'observaciones', label: 'Observaciones', sub: 'Notas del documento (opcional)' },
];

// Campo de formulario: etiqueta arriba, control y, si hay, mensaje de error o texto de ayuda.
function Campo({ id, label, span = 4, requerido = false, error, ayuda, children }) {
  return (
    <div className={`nd-field nd-span-${span}`}>
      <label htmlFor={id} className="nd-label">
        {label}{requerido && <span className="nd-req" aria-hidden="true"> *</span>}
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

// Modal "Nuevo documento": wizard de 3 pasos (Documento, Emisor, Observaciones) con riel
// lateral y stepper, como el de nueva cita. Guarda un borrador sin ítems. El padre lo monta solo mientras está abierto,
// así cada apertura arranca con un formulario limpio. `onGuardar` recibe el formulario
// ya validado. Con `documento` (un borrador existente) es el mismo formulario en modo
// edición: precargado y con otros textos; `onGuardar` recibe el formulario para actualizarlo.
export default function NuevoDocumentoModal({ hoy, documento = null, onClose, onGuardar, onAviso }) {
  const edicion = Boolean(documento);
  // Cuando algo no tiene catálogo propio todavía, el botón de lupa avisa en vez de no hacer nada.
  const buscador = (nombre) => () => onAviso?.(`Buscador de ${nombre} (próxima iteración).`);

  const [inicial] = useState(() => (documento ? formularioDesdeDocumento(documento, hoy) : formularioInicial(hoy)));
  const [form, setForm] = useState(inicial);
  const [tab, setTab] = useState('documento');
  const [intentado, setIntentado] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  // Guardado en curso (onGuardar puede devolver una promesa: la llamada al servidor). Mientras
  // dura, el formulario no se cierra ni cambia de paso; si falla, se muestra `errorGuardar`.
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState(null);
  // Qué campo de tercero abrió el selector: 'emisor' | 'rtn' | null.
  const [buscandoTercero, setBuscandoTercero] = useState(null);
  // Centro de costo: mismo picker y catálogo que el de área funcional del login.
  const [buscandoCCosto, setBuscandoCCosto] = useState(false);
  const [viendoAnticipos, setViendoAnticipos] = useState(false);
  const formRef = useRef(null);

  const errores = validarFormulario(form);
  const sucio = JSON.stringify(form) !== JSON.stringify(inicial);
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
  const err = (k) => (intentado ? errores[k] : undefined);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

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
      setErrorGuardar('No se pudo guardar el documento. Revisa tu conexión e intenta de nuevo.');
      setGuardando(false);
    }
  }

  const paso1 = (
      <section className="nd-section" aria-label="Datos del documento">
        <div className="nd-grid">
          <Campo id="nd-sede" label="Id. sede" span={6} requerido error={err('idSede')}>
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

          <Campo id="nd-fecha" label="Fecha" span={6} requerido error={err('fecha')}>
            <DatePicker id="nd-fecha" value={form.fecha} onChange={(v) => set({ fecha: v })} required invalid={!!err('fecha')} />
          </Campo>

          <Campo id="nd-inicio-dep" label="Inicio depreciación" span={6} error={err('inicioDepreciacion')}>
            <DatePicker
              id="nd-inicio-dep"
              value={form.inicioDepreciacion}
              onChange={(v) => set({ inicioDepreciacion: v })}
              min={form.fecha || undefined}
              clearable
              invalid={!!err('inicioDepreciacion')}
            />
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

          <Campo id="nd-referencia" label="Referencia" span={6}>
            <input id="nd-referencia" className="nd-input" value={form.referencia} onChange={(e) => set({ referencia: e.target.value })} />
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

          <Campo id="nd-tipo-cuenta" label="Id. tipo cuenta" span={6}>
            <input id="nd-tipo-cuenta" className="nd-input" value={tipoCuenta} readOnly />
          </Campo>

          <Campo id="nd-tipo-entidad" label="Id. tipo entidad" span={6}>
            <input id="nd-tipo-entidad" className="nd-input" value={tipoEntidad} readOnly />
          </Campo>
        </div>
      </section>
  );

  const paso2 = (
      <section className="nd-section" aria-label="Datos del emisor">
        <div className="nd-grid">
          <Campo id="nd-tercero" label="Id. tercero" requerido error={err('idTercero')}>
            <div className="nd-input-wrap">
              <input
                id="nd-tercero"
                className="nd-input"
                value={form.idTercero}
                inputMode="numeric"
                aria-invalid={!!err('idTercero')}
                onChange={(e) => setForm((f) => aplicarTercero(f, e.target.value))}
              />
              <BotonBuscar label="Buscar tercero" onClick={() => setBuscandoTercero('emisor')} />
            </div>
          </Campo>

          <Campo id="nd-razon" label="Razón social" span={8}>
            <input id="nd-razon" className="nd-input" value={form.razonSocial} readOnly />
          </Campo>

          <Campo
            id="nd-anticipos"
            label="Anticipos"
            span={3}
            ayuda={saldoAnticipos > 0 ? `Disponible: ${formatMoneda(disponibleAnticipos)}` : undefined}
          >
            <div className="nd-input-wrap">
              {/* Lo aplicado a este documento; clic/Enter/lupa abre los anticipos del tercero. */}
              <input
                id="nd-anticipos"
                className="nd-input nd-num nd-input-picker"
                value={formatMoneda(anticiposAplicados)}
                readOnly
                aria-haspopup="dialog"
                aria-describedby={saldoAnticipos > 0 ? 'nd-anticipos-help' : undefined}
                onClick={abrirAnticipos}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    abrirAnticipos();
                  }
                }}
              />
              <BotonBuscar label="Ver anticipos del tercero" onClick={abrirAnticipos} />
            </div>
          </Campo>

          <Campo id="nd-contribuyente" label="Contribuyente" span={3}>
            <input id="nd-contribuyente" className="nd-input" value={form.contribuyente} readOnly />
          </Campo>

          <Campo id="nd-autorret" label="Autorretenedor" span={3}>
            <input id="nd-autorret" className="nd-input" value={form.autorretenedor} readOnly />
          </Campo>

          <Campo id="nd-cat-reteica" label="Cat. reteica" span={3}>
            <div className="nd-input-wrap">
              <input id="nd-cat-reteica" className="nd-input" value={form.catReteica} readOnly />
              <BotonBuscar label="Buscar categoría de reteica" onClick={buscador('categorías de reteica')} />
            </div>
          </Campo>

          <Campo id="nd-cat-reteiva" label="Cat. reteiva" span={3}>
            <div className="nd-input-wrap">
              <input id="nd-cat-reteiva" className="nd-input" value={form.catReteiva} readOnly />
              <BotonBuscar label="Buscar categoría de reteiva" onClick={buscador('categorías de reteiva')} />
            </div>
          </Campo>

          <Campo id="nd-act-econ" label="Act. econ." span={6}>
            <div className="nd-group">
              <input id="nd-act-econ" className="nd-input" value={form.actEcon} readOnly />
              <div className="nd-input-wrap nd-input-wrap-cod">
                <input className="nd-input" value={form.actEconCod} readOnly aria-label="Código de actividad económica" />
                <BotonBuscar label="Buscar actividad económica" onClick={buscador('actividades económicas')} />
              </div>
            </div>
          </Campo>

          <Campo id="nd-retecree" label="% retecree" span={3} error={err('retecree')}>
            <input
              id="nd-retecree"
              className="nd-input nd-num"
              value={form.retecree}
              inputMode="decimal"
              aria-invalid={!!err('retecree')}
              onChange={(e) => set({ retecree: e.target.value })}
            />
          </Campo>

          <Campo id="nd-tipo-doc" label="Tipo documento" requerido error={err('tipoDoc')}>
            <FormSelect
              id="nd-tipo-doc"
              value={form.tipoDoc}
              onChange={(v) => set({ tipoDoc: v })}
              options={TIPO_DOC_OPTIONS}
              placeholder="Selecciona un tipo"
              required
            />
          </Campo>

          <Campo id="nd-numero" label="Número" requerido error={err('noDocumento')}>
            <input
              id="nd-numero"
              className="nd-input"
              value={form.noDocumento}
              aria-invalid={!!err('noDocumento')}
              onChange={(e) => set({ noDocumento: e.target.value })}
            />
          </Campo>

          <div className="nd-field nd-span-4 nd-check-field">
            <label className="nd-check">
              <input type="checkbox" checked={form.pagoElectronico} onChange={(e) => set({ pagoElectronico: e.target.checked })} />
              <span>Pago electrónico</span>
            </label>
          </div>

          <Campo id="nd-fecha-doc" label="Fecha doc." requerido error={err('fechaDoc')}>
            <DatePicker id="nd-fecha-doc" value={form.fechaDoc} onChange={(v) => set({ fechaDoc: v })} required invalid={!!err('fechaDoc')} />
          </Campo>

          <Campo id="nd-vence" label="Fecha vence" requerido error={err('vence')}>
            <DatePicker
              id="nd-vence"
              value={form.vence}
              onChange={(v) => set({ vence: v })}
              min={form.fechaDoc || undefined}
              required
              invalid={!!err('vence')}
            />
          </Campo>

          <div className="nd-span-4" aria-hidden="true" />

          <Campo id="nd-tercero-rtn" label="Id. tercero Rtn.">
            <div className="nd-input-wrap">
              <input
                id="nd-tercero-rtn"
                className="nd-input"
                value={form.idTerceroRtn}
                inputMode="numeric"
                onChange={(e) => setForm((f) => aplicarTerceroRtn(f, e.target.value))}
              />
              <BotonBuscar label="Buscar tercero de retención" onClick={() => setBuscandoTercero('rtn')} />
            </div>
          </Campo>

          <Campo id="nd-razon-rtn" label="Razón social" span={8}>
            <input id="nd-razon-rtn" className="nd-input" value={form.razonSocialRtn} onChange={(e) => set({ razonSocialRtn: e.target.value })} />
          </Campo>

          <Campo id="nd-estado" label="Estado" span={4}>
            <input id="nd-estado" className="nd-input" value="Borrador" readOnly />
          </Campo>

          <Campo id="nd-tipo-registro" label="Tipo de registro" span={8}>
            <input id="nd-tipo-registro" className="nd-input" value="DocumentosPorPagar" readOnly />
          </Campo>
        </div>
      </section>
  );

  return (
    <div className="modal-overlay" role="presentation">
      <div className="modal-card nd-modal" role="dialog" aria-modal="true" aria-labelledby="nd-modal-title">
        <nav className="nd-rail" aria-label="Pasos del documento">
          <div className="nd-rail-header">
            <div className="nd-eyebrow">{edicion ? 'Editar documento' : 'Nuevo documento'}</div>
            <h3 className="nd-rail-title" id="nd-modal-title">Documento por pagar</h3>
            <div className="nd-rail-sub">
              <LuFileText className="icon" aria-hidden="true" />
              <span>{edicion ? `Documento ${documento.numero}` : 'Se guarda como borrador'}</span>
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
            {tab === 'documento' && paso1}
            {tab === 'emisor' && paso2}

            {tab === 'observaciones' && (
              <div className="nd-field">
                <label htmlFor="nd-observaciones" className="nd-label">Observaciones</label>
                <textarea
                  id="nd-observaciones"
                  className="nd-input nd-textarea"
                  rows={8}
                  value={form.observaciones}
                  onChange={(e) => set({ observaciones: e.target.value })}
                />
              </div>
            )}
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
            onSelect={(id) => setForm((f) => (buscandoTercero === 'rtn' ? aplicarTerceroRtn(f, id) : aplicarTercero(f, id)))}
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
                : 'Se quitaron los anticipos del documento.');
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
