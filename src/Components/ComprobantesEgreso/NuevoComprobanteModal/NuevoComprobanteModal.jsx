'use client';

import { useEffect, useRef, useState } from 'react';
import {
  LuArrowRight, LuCheck, LuChevronLeft, LuFileText, LuInfo, LuSearch, LuTriangleAlert, LuX,
} from 'react-icons/lu';
import './NuevoComprobanteModal.css';
import Button from '@/Components/Button/Button';
import CatalogoAseguradorasModal from '@/Components/CatalogoAseguradorasModal/CatalogoAseguradorasModal';
import DatePicker from '@/Components/DatePicker/DatePicker';
import FormSelect from '@/Components/FormSelect/FormSelect';
import ResumenDatos from '@/Components/DocumentosPorPagar/ResumenDatos/ResumenDatos';
import DescartarDocumentoModal from '@/Components/DocumentosPorPagar/DescartarDocumentoModal/DescartarDocumentoModal';
import ElegirAperturaCajaModal from '../ElegirAperturaCajaModal/ElegirAperturaCajaModal';
import AreaFuncionalPickerModal from '@/Components/AreaFuncionalPickerModal/AreaFuncionalPickerModal';
import { AREAS_FUNCIONALES_CATALOGO } from '@/hooks/AreaFuncional/areaFuncional';
import {
  CONCEPTO_OPTIONS, CUENTA_OPTIONS, DEPENDENCIA_OPTIONS, SEDE_FORM_OPTIONS,
  TIPO_OPERACION_OPTIONS, aplicarPostfechado, aplicarTercero, aplicarTerceroContable, aplicarTipoOperacion, datosCuenta,
  usaApertura, usaCheque, usaDestino,
  formularioDesdeComprobante, formularioInicial, igualarTerceroContable, terceroContableDistinto, validarFormulario,
} from '@/hooks/ComprobantesEgreso/nuevoComprobante';
import { etiquetaTransaccion, transaccionDeApertura } from '@/hooks/ComprobantesEgreso/aperturasCaja';
import {
  CONCEPTO_ANTICIPO_OPTIONS, formularioAnticipo, formularioDesdeAnticipo, validarAnticipo,
} from '@/hooks/ComprobantesEgreso/anticipos';
import { TERCEROS_SELECTOR } from '@/hooks/DocumentosPorPagar/nuevoDocumento';
import { anticiposDeTercero } from '@/hooks/DocumentosPorPagar/anticipos';
import { useRegistrosAnticipos } from '@/hooks/DocumentosPorPagar/useRegistrosAnticipos';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import { cuentaDeTercero, cuentasDeTercero, etiquetaCuentaTercero } from '@/hooks/ComprobantesEgreso/cuentasTerceros';

// El tercero (a quién se le paga) es lo primero del paso 1, como el proveedor en Nueva factura de
// Documentos por pagar: es lo que se tiene en la mano, y el aviso de anticipos por aplicar sale
// antes de elegir cuenta y montos. Antes era el paso 3: no volver a moverlo al final. Fue un paso
// propio, pero con un solo campo obligatorio no lo justificaba: se fusionó con General.
const PASOS = [
  { value: 'general', label: 'General', sub: 'Tercero, sede, centro de costo y concepto', campos: ['idTercero', 'idTerceroContable', 'idSede', 'dependencia', 'cCosto', 'fecha', 'concepto'] },
  { value: 'pago', label: 'Pago', sub: 'Cuenta de desembolso y forma de pago', campos: ['ctaDesembolso', 'tipoOperacion', 'noCheque', 'fechaPago', 'cntDestino'] },
  // Revisión antes de guardar (y observaciones). Sin campos obligatorios propios.
  { value: 'resumen', label: 'Resumen', sub: 'Revisión y observaciones', campos: [] },
];


// Campo de formulario: etiqueta arriba, control y, si hay, mensaje de error.
function Campo({ id, label, span = 4, requerido = false, error, children }) {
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

function BotonBuscar({ label, onClick }) {
  return (
    <button type="button" className="cf-lookup" aria-label={label} title={label} onClick={onClick}>
      <LuSearch className="icon" aria-hidden="true" />
    </button>
  );
}

// Modal "Nuevo comprobante de egreso": wizard de 3 pasos (General con el tercero primero, Pago,
// Resumen con observaciones) con riel lateral, como el de Nuevo documento por pagar. Reproduce los campos
// del formulario legacy "Agregando CE". El padre lo monta solo mientras está abierto, así cada
// apertura arranca limpia. `onGuardar` recibe el formulario ya validado.
// Con `comprobante` el mismo formulario abre en modo edición, precargado.
// Con `tipo="anticipo"` es el formulario de "Nuevo anticipo" (pantalla Anticipos): mismos
// pasos y campos (solo el encabezado; su detalle se agrega después desde "Ver detalle", como en
// un comprobante). Con `comprobante` (el anticipo) abre en modo edición.
export default function NuevoComprobanteModal({ hoy, hora, numero, comprobante, tipo = 'comprobante', onClose, onGuardar, onAviso }) {
  const edicion = !!comprobante;
  const anticipo = tipo === 'anticipo';

  const [inicial] = useState(() => {
    if (anticipo) return comprobante ? formularioDesdeAnticipo(comprobante, hoy, hora) : formularioAnticipo(hoy, hora);
    return comprobante ? formularioDesdeComprobante(comprobante, hoy, hora) : formularioInicial(hoy, hora);
  });
  const [form, setForm] = useState(inicial);
  // Paso 1: el tercero contable casi siempre es el mismo tercero; sus campos solo se muestran
  // si el usuario indica que es otro (o si el comprobante editado ya trae uno distinto).
  const [contableOtro, setContableOtro] = useState(() => terceroContableDistinto(inicial));
  const [tab, setTab] = useState(PASOS[0].value);
  const [intentado, setIntentado] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  // Guardado en curso (onGuardar puede devolver una promesa: la llamada al servidor). Mientras
  // dura, el formulario no se cierra ni cambia de paso; si falla, se muestra `errorGuardar`.
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState(null);
  // Qué campo de tercero abrió el selector: 'tercero' | 'contable' | null.
  const [buscandoTercero, setBuscandoTercero] = useState(null);
  const [buscandoApertura, setBuscandoApertura] = useState(false);
  const [buscandoCCosto, setBuscandoCCosto] = useState(false);
  const formRef = useRef(null);

  const errores = anticipo ? validarAnticipo(form) : validarFormulario(form);
  const sucio = JSON.stringify(form) !== JSON.stringify(inicial);
  const cuenta = datosCuenta(form.ctaDesembolso);
  // Cuentas bancarias del tercero elegido: el destino de una transferencia o consignación.
  const cuentasDestino = cuentasDeTercero(form.idTercero);
  const centroCosto = AREAS_FUNCIONALES_CATALOGO.find((a) => a.id === form.cCosto.trim()) ?? null;
  // Saldo por aplicar de los anticipos del tercero (almacén compartido con Anticipos y Documentos por pagar).
  const registrosAnticipos = useRegistrosAnticipos();
  const saldoAnticipos = anticipo ? 0 : anticiposDeTercero(form.idTercero, registrosAnticipos).totales.saldo;
  const paso = PASOS.findIndex((x) => x.value === tab);
  const ultimo = paso === PASOS.length - 1;
  const claves = Object.keys(errores);
  const erroresDe = (i) => claves.filter((k) => PASOS[i].campos.includes(k));
  const erroresPaso = erroresDe(paso);
  const mostrarAviso = intentado && erroresPaso.length > 0;
  // Un paso se desbloquea cuando todos los anteriores están completos.
  const desbloqueado = (i) => i <= paso || PASOS.slice(0, i).every((_, j) => erroresDe(j).length === 0);
  const err = (k) => (intentado ? errores[k] : undefined);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  // Un concepto guardado que no está en el catálogo (p. ej. los anticipos de ejemplo) se
  // ofrece igual, para no perderlo al editar.
  // Un anticipo solo ofrece conceptos de anticipo.
  const catalogoConceptos = anticipo ? CONCEPTO_ANTICIPO_OPTIONS : CONCEPTO_OPTIONS;
  const conceptoOptions = anticipo && inicial.concepto && !catalogoConceptos.some((o) => o.value === inicial.concepto)
    ? [{ value: inicial.concepto, label: inicial.concepto }, ...catalogoConceptos]
    : catalogoConceptos;

  function pedirCerrar() {
    if (guardando) return;
    if (sucio) setSaliendo(true);
    else onClose();
  }

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key !== 'Escape' || saliendo || guardando) return;
      // Si hay un dropdown/calendario/catálogo abierto, Escape es suyo.
      if (document.querySelector('.form-select-dropdown, .dp-panel, .cam-overlay, .ac-overlay, .afp-overlay')) return;
      if (sucio) setSaliendo(true);
      else onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [sucio, saliendo, guardando, onClose]);

  // Espera al render con los mensajes, lleva la vista al primer error y le da el foco.
  const irAlPrimerError = () => requestAnimationFrame(() => {
    const msg = formRef.current?.querySelector('.cf-error');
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
      setErrorGuardar(`No se pudo guardar el ${anticipo ? 'anticipo' : 'comprobante'}. Revisa tu conexión e intenta de nuevo.`);
      setGuardando(false);
    }
  }

  // Paso 1 — General: a quién se le paga (con el aviso de anticipos por aplicar) y la
  // contabilización. Sin "Hora" (solo lectura, era la de apertura del formulario); la apertura
  // de caja está en el paso Pago, porque solo aplica al efectivo.
  const pasoGeneral = (
    <section className="cf-section" aria-label="Datos generales">
      <div className="cf-grid">
        <div className="cf-group-title">Tercero</div>

        <Campo id="cf-tercero" label="Tercero" span={12} requerido error={err('idTercero')}>
          {/* Un solo campo, como Centro de costo: se elige desde el selector y muestra
              "Id - Razón social"; guarda las dos partes por separado. */}
          <div className="cf-input-wrap">
            <input
              id="cf-tercero"
              className="cf-input cf-input-picker"
              value={form.razonSocial ? `${form.idTercero} - ${form.razonSocial}` : form.idTercero}
              placeholder="Selecciona un tercero"
              readOnly
              aria-haspopup="dialog"
              aria-invalid={!!err('idTercero')}
              onClick={() => setBuscandoTercero('tercero')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setBuscandoTercero('tercero');
                }
              }}
            />
            <BotonBuscar label="Buscar tercero" onClick={() => setBuscandoTercero('tercero')} />
          </div>
        </Campo>

        {/* Saldo de anticipos del tercero por aplicar (los creados en Anticipos incluidos):
            aviso informativo, solo si hay algo por cruzar. */}
        {!anticipo && saldoAnticipos > 0 && (
          <p className="cf-info cf-span-12" role="status">
            <LuInfo className="icon" aria-hidden="true" />
            <span>{form.razonSocial} tiene <strong>{formatMoneda(saldoAnticipos)}</strong> en anticipos por aplicar.</span>
          </p>
        )}

        <div className="cf-field cf-span-12">
          <label className="cf-check">
            <input
              type="checkbox"
              checked={contableOtro}
              onChange={(e) => {
                setContableOtro(e.target.checked);
                if (!e.target.checked) setForm(igualarTerceroContable);
              }}
            />
            <span>El tercero contable es otro</span>
          </label>
        </div>

        {contableOtro && (
          <Campo id="cf-tercero-cont" label="Tercero contable" span={12} error={err('idTerceroContable')}>
            {/* Igual que Tercero: un solo campo "Id - Razón social", elegido desde el selector. */}
            <div className="cf-input-wrap">
              <input
                id="cf-tercero-cont"
                className="cf-input cf-input-picker"
                value={form.razonSocialContable ? `${form.idTerceroContable} - ${form.razonSocialContable}` : form.idTerceroContable}
                placeholder="Selecciona un tercero contable"
                readOnly
                aria-haspopup="dialog"
                aria-invalid={!!err('idTerceroContable')}
                onClick={() => setBuscandoTercero('contable')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setBuscandoTercero('contable');
                  }
                }}
              />
              <BotonBuscar label="Buscar tercero contable" onClick={() => setBuscandoTercero('contable')} />
            </div>
          </Campo>
        )}

        <div className="cf-group-title">Contabilización</div>

        <Campo id="cf-sede" label="Sede" span={6} requerido error={err('idSede')}>
          <FormSelect id="cf-sede" value={form.idSede} onChange={(v) => set({ idSede: v })} options={SEDE_FORM_OPTIONS} required />
        </Campo>

        <Campo id="cf-dependencia" label="Dependencia" span={6} requerido error={err('dependencia')}>
          <FormSelect
            id="cf-dependencia"
            value={form.dependencia}
            onChange={(v) => set({ dependencia: v })}
            options={DEPENDENCIA_OPTIONS}
            placeholder="Selecciona una dependencia"
            required
          />
        </Campo>

        <Campo id="cf-ccosto" label="Centro de costo" span={6} requerido error={err('cCosto')}>
          {/* Se elige solo desde el selector (el mismo de Documentos por pagar): muestra
              "ID - Descripción", guarda el ID. */}
          <div className="cf-input-wrap">
            <input
              id="cf-ccosto"
              className="cf-input cf-input-picker"
              value={centroCosto ? `${centroCosto.id} - ${centroCosto.descripcion}` : form.cCosto}
              placeholder="Selecciona un centro de costo"
              readOnly
              aria-haspopup="dialog"
              aria-invalid={!!err('cCosto')}
              onClick={() => setBuscandoCCosto('general')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setBuscandoCCosto('general');
                }
              }}
            />
            <BotonBuscar label="Buscar centro de costo" onClick={() => setBuscandoCCosto('general')} />
          </div>
        </Campo>

        <Campo id="cf-concepto" label="Concepto" span={6} requerido error={err('concepto')}>
          <FormSelect
            id="cf-concepto"
            value={form.concepto}
            onChange={(v) => set({ concepto: v })}
            options={conceptoOptions}
            placeholder="Selecciona un concepto"
            required
          />
        </Campo>

        <Campo id="cf-fecha" label="Fecha" span={6} requerido error={err('fecha')}>
          <DatePicker id="cf-fecha" value={form.fecha} onChange={(v) => set({ fecha: v })} required invalid={!!err('fecha')} />
        </Campo>

        <Campo id="cf-referencia" label="Referencia" span={6}>
          <input id="cf-referencia" className="cf-input" value={form.referencia} onChange={(e) => set({ referencia: e.target.value })} />
        </Campo>
      </div>
    </section>
  );

  // Paso 2 — Pago: de dónde sale el dinero y cómo. El tipo de operación decide qué campos
  // se ven (aplicarTipoOperacion limpia los que dejan de aplicar): ya no se puede guardar una
  // transferencia con número de cheque. Sin interruptor "Pago electrónico": es la transferencia.
  const pasoPago = (
    <section className="cf-section" aria-label="Pago">
      <div className="cf-grid">
        <div className="cf-group-title">Origen</div>

        <Campo id="cf-cuenta" label="Cuenta de desembolso" span={8} requerido error={err('ctaDesembolso')}>
          <FormSelect
            id="cf-cuenta"
            value={form.ctaDesembolso}
            onChange={(v) => set({ ctaDesembolso: v })}
            options={CUENTA_OPTIONS}
            placeholder="Selecciona una cuenta"
            required
          />
        </Campo>

        {/* Pendiente: aún no se sabe qué es "Pro. Chq." (no se renombra ni se mueve). */}
        <Campo id="cf-pro-chq" label="Pro. Chq." span={4}>
          <input id="cf-pro-chq" className="cf-input" value={form.proChq} onChange={(e) => set({ proChq: e.target.value })} />
        </Campo>

        {/* Datos que salen de la cuenta elegida: franja de solo lectura. */}
        {form.ctaDesembolso && (
          <div className="cf-span-12">
            <ResumenDatos label="Datos de la cuenta de desembolso" datos={[['Tipo de cuenta', cuenta.tipoCuenta], ['Tipo de entidad', cuenta.tipoEntidad]]} />
          </div>
        )}

        <div className="cf-group-title">Forma de pago</div>

        <Campo id="cf-tipo-op" label="Tipo de operación" span={6} requerido error={err('tipoOperacion')}>
          <FormSelect
            id="cf-tipo-op"
            value={form.tipoOperacion}
            onChange={(v) => setForm((f) => aplicarTipoOperacion(f, v))}
            options={TIPO_OPERACION_OPTIONS}
            placeholder="Selecciona el tipo de operación"
            required
          />
        </Campo>

        {usaCheque(form.tipoOperacion) && (
          <>
            <Campo id="cf-no-cheque" label="N° cheque" span={6} requerido error={err('noCheque')}>
              <input
                id="cf-no-cheque"
                className="cf-input cf-num"
                value={form.noCheque}
                inputMode="numeric"
                aria-invalid={!!err('noCheque')}
                onChange={(e) => set({ noCheque: e.target.value })}
              />
            </Campo>

            <div className="cf-field cf-span-6 cf-check-field">
              <label className="cf-check">
                <input type="checkbox" checked={form.chequePostfechado} onChange={(e) => setForm((f) => aplicarPostfechado(f, e.target.checked))} />
                <span>Cheque postfechado</span>
              </label>
            </div>

            {form.chequePostfechado && (
              <Campo id="cf-fecha-pago" label="Fecha de pago" span={6} requerido error={err('fechaPago')}>
                <DatePicker
                  id="cf-fecha-pago"
                  value={form.fechaPago}
                  onChange={(v) => set({ fechaPago: v })}
                  min={form.fecha || undefined}
                  required
                  invalid={!!err('fechaPago')}
                />
              </Campo>
            )}
          </>
        )}

        {/* Destino = una cuenta bancaria del tercero (cuentasTerceros.js), no de la empresa. */}
        {usaDestino(form.tipoOperacion) && (
            <Campo id="cf-cnt-destino" label="Cuenta destino del tercero" span={12} requerido error={err('cntDestino')}>
              <FormSelect
                id="cf-cnt-destino"
                value={form.cntDestino}
                onChange={(v) => set({ cntDestino: v })}
                options={cuentasDestino.map((c) => ({ value: c.id, label: etiquetaCuentaTercero(c) + (c.principal ? ' (principal)' : '') }))}
                placeholder={cuentasDestino.length ? 'Selecciona una cuenta' : 'Sin cuentas registradas'}
                disabled={cuentasDestino.length === 0}
                required
              />
              {/* Sin esperar a "Continuar": un tercero sin cuentas no admite este tipo de operación. */}
              {form.idTercero && cuentasDestino.length === 0 && !err('cntDestino') && (
                <p className="cf-aviso" role="status">
                  <LuTriangleAlert className="icon" aria-hidden="true" />
                  {form.razonSocial || 'El tercero'} no tiene cuentas registradas. Elige otro tipo de operación.
                </p>
              )}
            </Campo>
        )}

        {usaApertura(form.tipoOperacion) && (
          <Campo id="cf-trans" label="Apertura de caja" span={12}>
            {/* Un solo campo: se elige desde "Elegir apertura de caja" y muestra
                "prefijo - id" (ACJ - 0100011214); guarda las dos partes por separado. */}
            <div className="cf-input-wrap">
              <input
                id="cf-trans"
                className="cf-input cf-input-picker"
                value={etiquetaTransaccion(form)}
                placeholder="Selecciona una apertura de caja"
                readOnly
                aria-haspopup="dialog"
                onClick={() => setBuscandoApertura(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setBuscandoApertura(true);
                  }
                }}
              />
              <BotonBuscar label="Buscar apertura de caja" onClick={() => setBuscandoApertura(true)} />
            </div>
          </Campo>
        )}
      </div>
    </section>
  );

  // Paso 3 — Resumen: todo lo cargado antes de guardar, más las observaciones (antes estaban
  // en el paso Tercero, con el que no tienen relación).
  const destinoElegido = cuentaDeTercero(form.idTercero, form.cntDestino);
  const datosPago = [
    ['Tipo de operación', form.tipoOperacion],
    ['Cuenta de desembolso', CUENTA_OPTIONS.find((o) => o.value === form.ctaDesembolso)?.label],
    ...(usaCheque(form.tipoOperacion) ? [
      ['N° cheque', form.noCheque],
      ['Cheque postfechado', form.chequePostfechado ? `Sí · paga el ${formatFecha(form.fechaPago)}` : 'No'],
    ] : []),
    ...(usaDestino(form.tipoOperacion) ? [['Cuenta destino', destinoElegido && etiquetaCuentaTercero(destinoElegido)]] : []),
    ...(usaApertura(form.tipoOperacion) ? [['Apertura de caja', etiquetaTransaccion(form)]] : []),
    ...(form.proChq.trim() ? [['Pro. Chq.', form.proChq]] : []),
  ];
  const pasoResumen = (
    <section className="cf-section" aria-label="Resumen">
      <div className="cf-grid">
        <div className="cf-group-title">Tercero</div>
        <div className="cf-span-12">
          <ResumenDatos
            label="Tercero"
            datos={[
              ['Tercero', form.razonSocial && `${form.idTercero} - ${form.razonSocial}`],
              ['Tercero contable', contableOtro ? `${form.idTerceroContable} - ${form.razonSocialContable}` : 'El mismo tercero'],
            ]}
          />
        </div>

        <div className="cf-group-title">Contabilización</div>
        <div className="cf-span-12">
          <ResumenDatos
            label="Contabilización"
            datos={[
              ['Sede', SEDE_FORM_OPTIONS.find((o) => o.value === form.idSede)?.label],
              ['Dependencia', form.dependencia],
              ['Centro de costo', centroCosto ? `${centroCosto.id} - ${centroCosto.descripcion}` : form.cCosto],
              ['Concepto', form.concepto],
              ['Fecha', form.fecha && formatFecha(form.fecha)],
              ['Referencia', form.referencia],
            ]}
          />
        </div>

        <div className="cf-group-title">Pago</div>
        <div className="cf-span-12">
          <ResumenDatos label="Pago" datos={datosPago} />
        </div>

        <Campo id="cf-observaciones" label="Observaciones (opcional)" span={12}>
          <textarea
            id="cf-observaciones"
            className="cf-input cf-textarea"
            rows={3}
            value={form.observaciones}
            onChange={(e) => set({ observaciones: e.target.value })}
          />
        </Campo>

        {!edicion && (
          <p className="cf-info cf-span-12" role="status">
            <LuInfo className="icon" aria-hidden="true" />
            <span>
              Al guardar se abre el {anticipo ? 'anticipo' : 'comprobante'} para agregarle
              {anticipo ? ' su detalle' : ' los documentos a pagar'}.
            </span>
          </p>
        )}
      </div>
    </section>
  );

  return (
    <div className="modal-overlay" role="presentation">
      <div className="modal-card cf-modal" role="dialog" aria-modal="true" aria-labelledby="cf-modal-title">
        <nav className="cf-rail" aria-label={anticipo ? 'Pasos del anticipo' : 'Pasos del comprobante'}>
          <div className="cf-rail-header">
            <div className="cf-eyebrow">{anticipo ? (edicion ? 'Editar anticipo' : 'Nuevo anticipo') : (edicion ? 'Editar comprobante' : 'Nuevo comprobante')}</div>
            <h3 className="cf-rail-title" id="cf-modal-title">{anticipo ? 'Anticipo a tercero' : 'Comprobante de egreso'}</h3>
            <div className="cf-rail-sub">
              <LuFileText className="icon" aria-hidden="true" />
              {/* Nuevo: el número puede cambiar si otro usuario guarda antes. */}
              <span>{edicion ? `N° ${numero}` : `N° provisional ${numero}`}</span>
            </div>
          </div>
          <ol className="cf-rail-nav">
            {PASOS.map((x, i) => {
              const locked = !desbloqueado(i);
              const cls = ['cf-rail-step', i === paso && 'active', i < paso && 'done', locked && 'locked'].filter(Boolean).join(' ');
              return (
                <li key={x.value}>
                  <button
                    type="button"
                    className={cls}
                    aria-current={i === paso ? 'step' : undefined}
                    aria-disabled={locked}
                    onClick={() => { if (!locked && i !== paso) ir(i); }}
                  >
                    <span className="cf-rail-circle">{i < paso ? <LuCheck aria-hidden="true" /> : i + 1}</span>
                    <span>
                      <span className="cf-rail-name">{x.label}</span>
                      <span className="cf-rail-hint">{x.sub}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <form ref={formRef} className="cf-main" onSubmit={handleSubmit} noValidate>
          <div className="cf-main-header">
            <div>
              <div className="cf-main-title">{PASOS[paso].label}</div>
              <div className="cf-main-sub">Paso {paso + 1} de {PASOS.length}</div>
            </div>
            <button type="button" className="cf-close" aria-label="Cerrar formulario" title="Cerrar" onClick={pedirCerrar} disabled={guardando}>
              <LuX className="icon" aria-hidden="true" />
            </button>
          </div>

          <div className="cf-body">
            {errorGuardar && (
              <div className="cf-alert" role="alert">
                <LuTriangleAlert className="icon" aria-hidden="true" />
                <span>{errorGuardar}</span>
              </div>
            )}
            {mostrarAviso && (
              <div className="cf-alert" role="alert">
                <LuTriangleAlert className="icon" aria-hidden="true" />
                <span>
                  Completa los campos obligatorios para continuar
                  {' '}({erroresPaso.length} {erroresPaso.length === 1 ? 'pendiente' : 'pendientes'}).
                </span>
              </div>
            )}
            {tab === 'general' && pasoGeneral}
            {tab === 'pago' && pasoPago}
            {tab === 'resumen' && pasoResumen}
          </div>

          <div className="cf-footer">
            {paso === 0
              ? <Button variant="secondary" onClick={pedirCerrar} disabled={guardando}>Cancelar</Button>
              : <Button variant="secondary" icon={LuChevronLeft} onClick={() => ir(paso - 1)} disabled={guardando}>Atrás</Button>}
            {ultimo
              ? <Button type="submit" loading={guardando}>{guardando ? 'Guardando…' : edicion ? 'Guardar cambios' : anticipo ? 'Guardar anticipo' : 'Guardar comprobante'}</Button>
              : <Button type="submit">Continuar<LuArrowRight className="icon" aria-hidden="true" /></Button>}
          </div>
        </form>

        {buscandoTercero && (
          <CatalogoAseguradorasModal
            catalogo={TERCEROS_SELECTOR}
            titulo={buscandoTercero === 'contable' ? 'Seleccionar tercero contable' : 'Seleccionar tercero'}
            onClose={() => setBuscandoTercero(null)}
            onSelect={(id) => setForm((f) => (buscandoTercero === 'contable' ? aplicarTerceroContable(f, id) : aplicarTercero(f, id)))}
          />
        )}

        {buscandoApertura && (
          <ElegirAperturaCajaModal
            onClose={() => setBuscandoApertura(false)}
            onSelect={(a) => { set(transaccionDeApertura(a)); setBuscandoApertura(false); }}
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

        {saliendo && (
          <DescartarDocumentoModal
            titulo={edicion ? '¿Descartar los cambios?' : anticipo ? '¿Descartar este anticipo?' : '¿Descartar este comprobante?'}
            onSeguir={() => setSaliendo(false)}
            onDescartar={onClose}
          />
        )}
      </div>
    </div>
  );
}
