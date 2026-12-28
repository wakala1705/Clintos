'use client';

import { useEffect, useState } from 'react';
import { LuBookCheck, LuFileText, LuPencil, LuPlus, LuPrinter, LuSave } from 'react-icons/lu';
import './AnticipoDetalleModal.css';
// Mismo modal que "Ver detalle" de un comprobante de egreso: banda de datos, pestañas, grilla
// y franja de totales con las clases de esos componentes (.ce-detalle-*, .ce-totales).
import '../ComprobanteDetalle/ComprobanteDetalle.css';
import '../ComprobanteDetalleModal/ComprobanteDetalleModal.css';
import '../ComprobanteTotalesStrip/ComprobanteTotalesStrip.css';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import Tabs from '@/Components/Tabs/Tabs';
import DetalleGrid from '../DetalleGrid/DetalleGrid';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import { AREAS_FUNCIONALES_CATALOGO } from '@/hooks/AreaFuncional/areaFuncional';
import {
  ESTADO_LABEL, ESTADO_TONE, detalleAnticipo, motivoNoContabilizableAnticipo, motivoNoEditableAnticipo,
  motivoNoImprimibleAnticipo,
} from '@/hooks/ComprobantesEgreso/anticipos';

const COL_DETALLE = [
  { key: 'item', label: 'Ítem', tipo: 'num', angosto: true },
  {
    key: 'gasto',
    label: 'Gasto',
    render: (f) => (
      <div className="ce-cell-2">
        <span>{f.gasto || '—'}</span>
        <span className="ce-sub">{f.codGasto}</span>
      </div>
    ),
  },
  // La descripción dice más que el ID; si el ID no está en el catálogo, se muestra tal cual.
  {
    key: 'cCosto',
    label: 'Centro de costo',
    render: (f) => AREAS_FUNCIONALES_CATALOGO.find((a) => a.id === f.cCosto)?.descripcion || f.cCosto || '—',
  },
  { key: 'valorNeto', label: 'Valor neto', tipo: 'money' },
  { key: 'iva', label: 'IVA', tipo: 'money' },
  { key: 'retenciones', label: 'Retenciones', tipo: 'money' },
  { key: 'totalNeto', label: 'Total neto', tipo: 'money', fuerte: true },
];
const COL_APLICACIONES = [
  { key: 'item', label: 'Ítem', tipo: 'num', angosto: true },
  { key: 'numero', label: 'Doc. por pagar', fuerte: true, render: (f) => `DP ${f.numero}` },
  { key: 'fecha', label: 'Fecha', render: (f) => formatFecha(f.fecha) },
  { key: 'concepto', label: 'Concepto' },
  { key: 'aplicado', label: 'Valor aplicado', tipo: 'money', fuerte: true },
];
const TOTALES = [
  { key: 'anticipo', label: 'Valor del anticipo' },
  { key: 'aplicado', label: 'Total aplicado' },
  { key: 'pendiente', label: 'Pendiente por aplicar', destacado: true },
];

// "Ver detalle" de un anticipo (clic en la fila, ojo o menú ⋯ de AnticiposTable): se comporta
// como el detalle de un comprobante de egreso (ComprobanteDetalleModal), con sus mismos dos
// estados (activo / contabilizado). `anticipo` es la fila del borrador abierto (con sus cambios
// sin guardar), así que agregar, editar o eliminar ítems, o editar el encabezado desde aquí se
// ve al instante. Los ítems se agregan con "Agregar detalle" y se editan/eliminan por fila;
// pasan al anticipo al pulsar Guardar (`sucio` = hay cambios), que no cierra el modal.
// Contabilizar (definitivo) pide confirmación al padre. Anular no se ofrece aquí (solo en el
// menú ⋯ de la fila).
// `onAccion(accion, anticipo, detalle?)`: imprimir | editar | contabilizar |
// nuevoDetalle | editarDetalle | eliminarDetalle (`detalle` = { fila }).
// El padre lo monta con `key={anticipo.numero}` para que la pestaña vuelva a la primera.
export default function AnticipoDetalleModal({ anticipo, onClose, onAccion, onGuardar, sucio = false }) {
  const [tab, setTab] = useState('detalle');

  useEffect(() => {
    function handleKeyDown(e) {
      // Con el formulario del encabezado o la anulación abiertos encima, Escape es de ellos.
      if (e.key === 'Escape' && !document.querySelector('.cf-modal, .aam-modal')) onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const { detalle, aplicaciones, totales } = detalleAnticipo(anticipo);
  const motivoNoEditable = motivoNoEditableAnticipo(anticipo);
  const editable = !motivoNoEditable;
  const motivoNoContabilizable = motivoNoContabilizableAnticipo(anticipo);
  const motivoNoImprimible = motivoNoImprimibleAnticipo(anticipo);
  const tabs = [
    { value: 'detalle', label: 'Detalle del anticipo', count: detalle.length },
    { value: 'aplicaciones', label: 'Aplicaciones', count: aplicaciones.length },
  ];
  // Contabilizado = solo lectura (como en Documentos por pagar): sin Editar / Agregar detalle,
  // sin acciones por fila y el pie solo con Imprimir.
  const contabilizado = anticipo.estado === 'contabilizado';
  // Editar / eliminar por fila, con el mismo criterio que editar el anticipo.
  const acciones = contabilizado ? undefined : {
    onEditar: (fila) => onAccion('editarDetalle', anticipo, { fila }),
    onEliminar: (fila) => onAccion('eliminarDetalle', anticipo, { fila }),
    disabled: !editable,
    disabledTitle: motivoNoEditable,
  };
  const datos = [
    ['Razón social', anticipo.razonSocial],
    ['Id. tercero', anticipo.idTercero],
    ['Fecha', formatFecha(anticipo.fecha)],
    ['Concepto', anticipo.concepto],
    ['Cuenta desembolso', anticipo.ctaDesembolso || '—'],
  ];

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card ce-detalle-modal adm-modal" role="dialog" aria-modal="true" aria-labelledby="ant-detalle-modal-title">
        <ModalHeader
          icon={LuFileText}
          tone="primary"
          title={`Anticipo ${anticipo.numero}`}
          titleId="ant-detalle-modal-title"
          titleAdornment={<Badge tone={ESTADO_TONE[anticipo.estado]}>{ESTADO_LABEL[anticipo.estado]}</Badge>}
          onClose={onClose}
          closeLabel="Cerrar detalle"
          autoFocusClose
        />
        <div className="ce-detalle-modal-body">
          <div className="ce-detalle-banda">
            {datos.map(([label, valor]) => (
              <div key={label} className="ce-detalle-dato">
                <span className="ce-detalle-label">{label}</span>
                <span className="ce-detalle-valor">{valor}</span>
              </div>
            ))}
            {/* Editar + Agregar detalle juntos en la banda, como en el detalle de un comprobante
                de egreso y de un documento por pagar: contabilizado, no se muestran. Activo pero
                no editable (ya aplicado) se ven deshabilitados, con el motivo en el title. */}
            {!contabilizado && (
            <div className="ce-detalle-banda-accion">
              <Button
                variant="secondary-accent"
                size="sm"
                icon={LuPencil}
                disabled={!editable}
                title={motivoNoEditable}
                onClick={() => onAccion('editar', anticipo)}
              >
                Editar
              </Button>
              <Button
                size="sm"
                icon={LuPlus}
                disabled={!editable}
                title={motivoNoEditable}
                onClick={() => onAccion('nuevoDetalle', anticipo)}
              >
                Agregar ítem
              </Button>
            </div>
            )}
          </div>

          <Tabs tabs={tabs} value={tab} onChange={setTab} ariaLabel="Detalle del anticipo" />

          <div className="ce-detalle-panel" role="tabpanel">
            {tab === 'detalle' && (
              <DetalleGrid titulo="Detalle del anticipo" columnas={COL_DETALLE} filas={detalle} acciones={acciones} vacio="Este anticipo aún no tiene detalle. Agrégalo con «Agregar ítem»." />
            )}
            {tab === 'aplicaciones' && (
              <DetalleGrid titulo="Aplicaciones" columnas={COL_APLICACIONES} filas={aplicaciones} vacio="Ningún documento por pagar ha aplicado este anticipo." />
            )}
          </div>

          <dl className="ce-totales" aria-label="Totales del anticipo">
            {TOTALES.map((c) => (
              <div key={c.key} className={`ce-total-cell${c.destacado ? ' destacado' : ''}`}>
                <dt>{c.label}</dt>
                <dd>{formatMoneda(totales[c.key])}</dd>
              </div>
            ))}
          </dl>
        </div>
        {/* Pie en el orden del flujo: Imprimir · Guardar · Contabilizar (Editar va en la banda,
            junto a Agregar detalle). Activo: Guardar (secundario) · Contabilizar (el principal; con
            cambios pendientes dice "Guardar y contabilizar"); Imprimir no se muestra hasta contabilizar. Contabilizado: solo Imprimir. Anular no se ofrece aquí; sigue en el
            menú ⋯ de la fila. */}
        <div className="modal-footer">
          {!motivoNoImprimible && (
            <Button variant="secondary-accent" icon={LuPrinter} onClick={() => onAccion('imprimir', anticipo)}>Imprimir</Button>
          )}
          {!contabilizado && (
            <>
              <Button variant="secondary-accent" icon={LuSave} disabled={!sucio} title={sucio ? undefined : 'No hay cambios por guardar'} onClick={() => onGuardar?.(anticipo)}>Guardar</Button>
              <Button icon={LuBookCheck} disabled={!!motivoNoContabilizable} title={motivoNoContabilizable} onClick={() => onAccion('contabilizar', anticipo)}>{sucio ? 'Guardar y contabilizar' : 'Contabilizar'}</Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
