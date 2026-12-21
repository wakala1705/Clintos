'use client';

import { useEffect, useRef, useState } from 'react';
import {
  LuArrowRight, LuCheck, LuChevronLeft, LuFileText, LuSearch, LuTriangleAlert, LuX,
} from 'react-icons/lu';
import './NuevoDocumentoModal.css';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import CatalogoAseguradorasModal from '@/Components/CatalogoAseguradorasModal/CatalogoAseguradorasModal';
import AreaFuncionalPickerModal from '@/Components/AreaFuncionalPickerModal/AreaFuncionalPickerModal';
import { AREAS_FUNCIONALES_CATALOGO } from '@/hooks/AreaFuncional/areaFuncional';
import DescartarDocumentoModal from '../DescartarDocumentoModal/DescartarDocumentoModal';
import DatePicker from '@/Components/DatePicker/DatePicker';
import FormSelect from '@/Components/FormSelect/FormSelect';
import {
  CONCEPTO_OPTIONS, CUENTA_OPTIONS, SEDE_FORM_OPTIONS, TERCEROS_SELECTOR, TIPO_DOC_OPTIONS,
  aplicarTercero, buscarTercero, datosCuenta, documentoDuplicado, formularioDesdeDocumento, formularioInicial, validarFormulario,
} from '@/hooks/DocumentosPorPagar/nuevoDocumento';
import { anticiposDeTercero, registrosSinDocumento, totalAplicado } from '@/hooks/DocumentosPorPagar/anticipos';
import { useRegistrosAnticipos } from '@/hooks/DocumentosPorPagar/useRegistrosAnticipos';
import { formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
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
  const formRef = useRef(null);

  const duplicado = documentoDuplicado(form, documentos, documento?.numero ?? null);
  const errores = {
    ...validarFormulario(form),
    ...(duplicado && { noDocumento: `Ya existe la factura ${duplicado} con este número para este tercero.` }),
  };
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
        <div className="nd-grid">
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

          {/* Vienen de la cuenta y no se editan: franja de resumen (como los datos tributarios
              del tercero en el paso 1), solo cuando ya hay cuenta elegida. */}
          {form.cuenta && (
            <div className="nd-span-12">
              <ResumenDatos
                label="Datos de la cuenta"
                datos={[['Tipo de cuenta', tipoCuenta], ['Tipo de entidad', tipoEntidad]]}
              />
            </div>
          )}

          <hr className="nd-divider nd-span-12" />

          {/* Opcional: antes era un paso propio; aquí, al final, ahorra un paso. */}
          <div className="nd-field nd-span-12">
            <label htmlFor="nd-observaciones" className="nd-label">
              Observaciones <span className="nd-opcional">(opcional)</span>
            </label>
            <textarea
              id="nd-observaciones"
              className="nd-input nd-textarea"
              rows={3}
              value={form.observaciones}
              onChange={(e) => set({ observaciones: e.target.value })}
            />
          </div>
        </div>
      </section>
  );

  const paso1 = (
      <section className="nd-section" aria-label="Datos del proveedor">
        <div className="nd-grid">
          <Campo id="nd-tercero" label="Tercero" span={12} requerido error={err('idTercero')}>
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

          {/* Vienen del tercero y no se editan aquí: una franja de resumen, no inputs. Sin
              tercero elegido solo mostraría guiones, así que se oculta. */}
          {tercero && (
          <div className="nd-span-12">
            <ResumenDatos
              label="Datos tributarios del tercero"
              datos={[
                ['Contribuyente', form.contribuyente],
                ['Autorretenedor', form.autorretenedor],
                ['Categoría reteica', form.catReteica],
                ['Categoría reteiva', form.catReteiva],
                ['Actividad económica', [form.actEcon, form.actEconCod].filter(Boolean).join(' · ')],
              ]}
            />
          </div>
          )}

          <Campo id="nd-tipo-doc" label="Tipo de documento" requerido error={err('tipoDoc')}>
            <FormSelect
              id="nd-tipo-doc"
              value={form.tipoDoc}
              onChange={(v) => set({ tipoDoc: v })}
              options={TIPO_DOC_OPTIONS}
              placeholder="Selecciona un tipo"
              required
            />
          </Campo>

          <Campo id="nd-numero" label="N° de documento" requerido error={err('noDocumento')}>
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

          <Campo id="nd-fecha-doc" label="Fecha del documento" requerido error={err('fechaDoc')}>
            <DatePicker id="nd-fecha-doc" value={form.fechaDoc} onChange={(v) => set({ fechaDoc: v })} required invalid={!!err('fechaDoc')} />
          </Campo>

          <Campo id="nd-vence" label="Fecha de vencimiento" requerido error={err('vence')}>
            <DatePicker
              id="nd-vence"
              value={form.vence}
              onChange={(v) => set({ vence: v })}
              min={form.fechaDoc || undefined}
              required
              invalid={!!err('vence')}
            />
          </Campo>

          {/* Separa el soporte (arriba) de los anticipos del tercero (abajo). */}
          <hr className="nd-divider nd-span-12" />

          <Campo
            id="nd-anticipos"
            label="Anticipos"
          >
            <div className="nd-input-wrap">
              {/* Lo aplicado a este documento; clic/Enter/lupa abre los anticipos del tercero. */}
              <input
                id="nd-anticipos"
                className="nd-input nd-num nd-input-picker"
                value={formatMoneda(anticiposAplicados)}
                readOnly
                aria-haspopup="dialog"
                aria-describedby={hayDisponible ? 'nd-anticipos-disponible' : undefined}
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

          {/* Saldo de anticipos del tercero sin aplicar: en la misma fila del campo y como
              badge, para que no pase desapercibido. Sin saldo, la celda queda vacía. */}
          <div className="nd-span-8 nd-anticipos-disponible">
            {hayDisponible && (
              <Badge id="nd-anticipos-disponible" tone="success" dot>
                Anticipo disponible: {formatMoneda(disponibleAnticipos)}
              </Badge>
            )}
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
