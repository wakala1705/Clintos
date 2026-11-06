'use client';

import { useEffect, useId, useState } from 'react';
import './NuevoTicketModal.css';
import { LuCalendarCheck, LuCircleCheck, LuCirclePlus, LuClipboardList, LuSearch } from 'react-icons/lu';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import FormSelect from '@/Components/FormSelect/FormSelect';
import ChipFilter from '@/Components/ChipFilter/ChipFilter';
import Button from '@/Components/Button/Button';
import {
  CITAS_MOCK, EPS_OPTIONS, ORDENES_MOCK, SERVICIOS_CATALOGO, TIPO_AUTORIZACION_OPTIONS, TIPO_TEC_OPTIONS, buscarPaciente,
} from '@/hooks/GestionAutorizaciones/mockAutorizaciones';

const TABS = [
  { value: 'nueva', label: 'Nueva solicitud', icon: LuCirclePlus },
  { value: 'cita', label: 'Desde cita (AAUT)', icon: LuCalendarCheck },
  { value: 'orden', label: 'Desde orden médica', icon: LuClipboardList },
];

// Config de las pestañas que cargan los datos desde un consecutivo.
const ORIGEN_CFG = {
  cita: {
    label: 'Consecutivo cita (CNSAAUT)', placeholder: 'Ej: 0200000123', catalogo: CITAS_MOCK, origen: 'AAUT', sustantivo: 'cita médica',
    noEncontrado: 'No se encontró una cita con ese consecutivo. Prueba con 0200000123.',
  },
  orden: {
    label: 'ID orden médica (OMEAUTID)', placeholder: 'Ej: 45678', catalogo: ORDENES_MOCK, origen: 'OMEAUT', sustantivo: 'orden médica',
    noEncontrado: 'No se encontró una orden médica con ese ID. Prueba con 45678.',
  },
};

const FORM_VACIO = {
  paciente: '', pacienteSel: null, eps: '', tipoTec: '', servicio: '', tipoAut: '',
  consecutivo: '', cargado: null, cantidad: '1', motivo: '',
};

function Req() {
  return <span className="ga-nt-req" aria-hidden="true"> *</span>;
}

// Modal "Crear ticket de autorización": 3 formas de originar el ticket (solicitud
// manual, desde una cita AAUT o desde una orden médica OMEAUT). Los catálogos y
// las búsquedas son datos de ejemplo; `onCrear` recibe el ticket ya armado con la
// forma de la bandeja y la pantalla lo agrega al listado.
export default function NuevoTicketModal({ onClose, onCrear }) {
  const uid = useId();
  const [tab, setTab] = useState('nueva');
  const [f, setF] = useState(FORM_VACIO);
  const [errorBusqueda, setErrorBusqueda] = useState('');
  const [intentoEnvio, setIntentoEnvio] = useState(false);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const set = (patch) => setF((prev) => ({ ...prev, ...patch }));
  const cfg = ORIGEN_CFG[tab];

  function cambiarTab(next) {
    setTab(next);
    setErrorBusqueda('');
    setIntentoEnvio(false);
  }

  // Buscar al paciente (Nueva solicitud) o cargar cita/orden por consecutivo.
  function buscar() {
    setErrorBusqueda('');
    if (tab === 'nueva') {
      const p = buscarPaciente(f.paciente);
      if (!p) {
        set({ pacienteSel: null });
        setErrorBusqueda('No se encontró ningún afiliado con ese documento o nombre.');
        return;
      }
      const eps = EPS_OPTIONS.find((o) => o.value === p.codEps);
      set({ pacienteSel: p, paciente: `${p.nombre} · ${p.documento}`, eps: eps ? eps.value : f.eps });
      return;
    }
    const hallado = cfg.catalogo[f.consecutivo.trim()];
    if (!hallado) {
      set({ cargado: null });
      setErrorBusqueda(cfg.noEncontrado);
      return;
    }
    set({ cargado: hallado });
  }

  function onEnterBuscar(e) {
    if (e.key === 'Enter') { e.preventDefault(); buscar(); }
  }

  const epsSeleccionada = EPS_OPTIONS.find((o) => o.value === f.eps);
  const serviciosOpts = SERVICIOS_CATALOGO
    .filter((s) => !f.tipoTec || s.tipoTec === f.tipoTec)
    .map((s) => ({ value: s.value, label: s.label }));
  const cantidadOk = Number(f.cantidad) >= 1;

  const completo = tab === 'nueva'
    ? Boolean(f.pacienteSel && f.eps && f.servicio && cantidadOk)
    : Boolean(f.cargado && cantidadOk);

  function handleSubmit(e) {
    e.preventDefault();
    setIntentoEnvio(true);
    if (!completo) return;

    let datos;
    if (tab === 'nueva') {
      const s = SERVICIOS_CATALOGO.find((x) => x.value === f.servicio);
      datos = {
        origen: 'MANUAL',
        paciente: f.pacienteSel.nombre, documento: f.pacienteSel.documento,
        eps: epsSeleccionada.label, codEps: epsSeleccionada.value,
        servicio: s.label, codServicio: s.value,
      };
    } else {
      datos = { origen: cfg.origen, ...f.cargado };
    }
    onCrear({
      ...datos,
      estado: 'sin-asignar', causa: 'requiere-autorizacion',
      gestor: null, dias: 0, vencido: false, slaTexto: null,
      cantidad: Number(f.cantidad), motivo: f.motivo.trim(),
    });
  }

  const faltaPaciente = intentoEnvio && tab === 'nueva' && !f.pacienteSel;
  const faltaCarga = intentoEnvio && tab !== 'nueva' && !f.cargado;
  const idCons = `${uid}-cons`;

  return (
    <div className="modal-overlay" role="presentation" onClick={onClose}>
      <form
        className="modal-card ga-nt-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-title`}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        noValidate
      >
        <ModalHeader
          icon={LuCirclePlus}
          tone="primary"
          title="Crear ticket de autorización"
          titleId={`${uid}-title`}
          onClose={onClose}
          closeLabel="Cerrar formulario"
          autoFocusClose
        />

        <div className="modal-body ga-nt-body">
          <div className="chip-group segmented ga-nt-tabs" role="tablist" aria-label="Origen del ticket">
            {TABS.map((t) => (
              <ChipFilter
                key={t.value}
                variant="segmented"
                role="tab"
                aria-selected={tab === t.value}
                active={tab === t.value}
                className="ga-nt-tab"
                onClick={() => cambiarTab(t.value)}
              >
                <t.icon className="icon" aria-hidden="true" />
                {t.label}
              </ChipFilter>
            ))}
          </div>

          {tab === 'nueva' ? (
            <div className="ga-nt-grid">
              <div className="form-field">
                <label htmlFor={`${uid}-pac`}>Afiliado / paciente<Req /></label>
                <div className="ga-nt-input-wrap">
                  <input
                    id={`${uid}-pac`}
                    type="text"
                    value={f.paciente}
                    placeholder="Documento o búsqueda…"
                    aria-invalid={faltaPaciente}
                    onChange={(e) => set({ paciente: e.target.value, pacienteSel: null })}
                    onKeyDown={onEnterBuscar}
                  />
                  <button type="button" className="ga-nt-search-btn" onClick={buscar} aria-label="Buscar afiliado">
                    <LuSearch className="icon" />
                  </button>
                </div>
                {faltaPaciente && !errorBusqueda && <span className="ga-nt-error">Busca y selecciona un afiliado.</span>}
              </div>

              <div className="form-field">
                <label htmlFor={`${uid}-eps`}>EPS responsable (tercero)<Req /></label>
                <FormSelect
                  id={`${uid}-eps`}
                  value={f.eps}
                  onChange={(v) => set({ eps: v, tipoTec: '', servicio: '' })}
                  options={EPS_OPTIONS}
                  placeholder="Seleccionar EPS…"
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor={`${uid}-tec`}>Tipo tec</label>
                <FormSelect
                  id={`${uid}-tec`}
                  value={f.tipoTec}
                  onChange={(v) => set({ tipoTec: v, servicio: '' })}
                  options={TIPO_TEC_OPTIONS}
                  placeholder={f.eps ? 'Todos los tipos' : 'Seleccione EPS primero…'}
                  disabled={!f.eps}
                />
              </div>

              <div className="form-field">
                <label htmlFor={`${uid}-srv`}>Servicio contratado<Req /></label>
                <FormSelect
                  id={`${uid}-srv`}
                  value={f.servicio}
                  onChange={(v) => set({ servicio: v })}
                  options={serviciosOpts}
                  placeholder={f.eps ? 'Seleccionar servicio…' : 'Seleccione EPS primero…'}
                  disabled={!f.eps}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor={`${uid}-aut`}>Tipo de autorización</label>
                <FormSelect
                  id={`${uid}-aut`}
                  value={f.tipoAut}
                  onChange={(v) => set({ tipoAut: v })}
                  options={TIPO_AUTORIZACION_OPTIONS}
                  placeholder="Seleccionar…"
                />
              </div>

              <div className="form-field">
                <label htmlFor={`${uid}-cant`}>Cantidad<Req /></label>
                <input
                  id={`${uid}-cant`}
                  type="number"
                  min="1"
                  value={f.cantidad}
                  aria-invalid={intentoEnvio && !cantidadOk}
                  onChange={(e) => set({ cantidad: e.target.value })}
                />
              </div>
            </div>
          ) : (
            <>
              <div className="ga-nt-grid ga-nt-grid-origen">
                <div className="form-field">
                  <label htmlFor={idCons}>{cfg.label}<Req /></label>
                  <div className="ga-nt-input-wrap">
                    <input
                      id={idCons}
                      type="text"
                      inputMode="numeric"
                      value={f.consecutivo}
                      placeholder={cfg.placeholder}
                      aria-invalid={faltaCarga}
                      onChange={(e) => set({ consecutivo: e.target.value, cargado: null })}
                      onKeyDown={onEnterBuscar}
                    />
                    <button type="button" className="ga-nt-search-btn" onClick={buscar} aria-label={`Buscar ${cfg.sustantivo}`}>
                      <LuSearch className="icon" />
                    </button>
                  </div>
                </div>
                <div className="form-field">
                  <label htmlFor={`${uid}-cant2`}>Cantidad<Req /></label>
                  <input
                    id={`${uid}-cant2`}
                    type="number"
                    min="1"
                    value={f.cantidad}
                    aria-invalid={intentoEnvio && !cantidadOk}
                    onChange={(e) => set({ cantidad: e.target.value })}
                  />
                </div>
              </div>

              {f.cargado ? (
                <div className="ga-nt-cargado" role="status">
                  <LuCircleCheck className="icon" aria-hidden="true" />
                  <dl>
                    <div><dt>Paciente</dt><dd>{f.cargado.paciente} · {f.cargado.documento}</dd></div>
                    <div><dt>Aseguradora</dt><dd>{f.cargado.eps}</dd></div>
                    <div><dt>Servicio</dt><dd>{f.cargado.servicio}</dd></div>
                  </dl>
                </div>
              ) : (
                <div className="ga-nt-vacio">
                  <LuSearch className="icon" aria-hidden="true" />
                  <p>
                    <span>Ingrese el consecutivo de la {cfg.sustantivo} y presione Enter o el ícono de búsqueda.</span>
                    <small>Se cargarán automáticamente los datos del paciente, la aseguradora y el servicio a autorizar.</small>
                  </p>
                </div>
              )}
            </>
          )}

          {errorBusqueda && <p className="ga-nt-error" role="alert">{errorBusqueda}</p>}

          <div className="form-field">
            <label htmlFor={`${uid}-motivo`}>Motivo / justificación</label>
            <textarea
              id={`${uid}-motivo`}
              rows={3}
              value={f.motivo}
              onChange={(e) => set({ motivo: e.target.value })}
            />
          </div>

          {intentoEnvio && !completo && (
            <p className="ga-nt-error" role="alert">Completa los campos obligatorios (*) para crear el ticket.</p>
          )}
        </div>

        <div className="modal-footer">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit">Crear ticket</Button>
        </div>
      </form>
    </div>
  );
}
