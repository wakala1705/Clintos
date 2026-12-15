'use client';

import { useEffect, useState } from 'react';
import { LuBan, LuFileText, LuPencil, LuPrinter } from 'react-icons/lu';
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
import {
  ESTADO_LABEL, ESTADO_TONE, anticipoAnulable, anticipoEditable, detalleAnticipo,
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
  { key: 'cCosto', label: 'Centro de costo' },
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

const motivoNoEditable = (a) => (a.estado === 'anulado' ? 'El anticipo está anulado' : 'El anticipo ya tiene aplicaciones');

// "Ver detalle" de un anticipo (clic en la fila, ojo o menú ⋯ de AnticiposTable): se comporta
// como el detalle de un comprobante de egreso (ComprobanteDetalleModal). `anticipo` es la fila
// vigente de la lista, así que tras editar o anular desde aquí el modal muestra el cambio.
// El padre lo monta con `key={anticipo.numero}` para que la pestaña vuelva a la primera.
export default function AnticipoDetalleModal({ anticipo, onClose, onAccion }) {
  const [tab, setTab] = useState('detalle');

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const { detalle, aplicaciones, totales } = detalleAnticipo(anticipo);
  const anulado = anticipo.estado === 'anulado';
  const editable = anticipoEditable(anticipo);
  const anulable = anticipoAnulable(anticipo);
  const tabs = [
    { value: 'detalle', label: 'Detalle del anticipo', count: detalle.length },
    { value: 'aplicaciones', label: 'Aplicaciones', count: aplicaciones.length },
  ];
  const datos = [
    ['Razón social', anticipo.razonSocial],
    ['Id. tercero', anticipo.idTercero],
    ['Fecha', formatFecha(anticipo.fecha)],
    ['Concepto', anticipo.concepto],
    ['Cuenta desembolso', anticipo.ctaDesembolso || '—'],
    ...(anulado ? [['Anulado', `${formatFecha(anticipo.fechaAnulacion)} · ${anticipo.motivoAnulacion}`]] : []),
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
              <div key={label} className={`ce-detalle-dato${label === 'Anulado' ? ' adm-dato-anulado' : ''}`}>
                <span className="ce-detalle-label">{label}</span>
                <span className="ce-detalle-valor">{valor}</span>
              </div>
            ))}
          </div>

          <Tabs tabs={tabs} value={tab} onChange={setTab} ariaLabel="Detalle del anticipo" />

          <div className="ce-detalle-panel" role="tabpanel">
            {tab === 'detalle' && (
              <DetalleGrid titulo="Detalle del anticipo" columnas={COL_DETALLE} filas={detalle} vacio="Este anticipo no tiene detalle." />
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
        {/* Imprimir a la izquierda, separado de las acciones que cambian el anticipo. */}
        <div className="modal-footer ce-detalle-modal-footer">
          <Button variant="secondary-accent" icon={LuPrinter} onClick={() => onAccion('imprimir', anticipo)}>Imprimir</Button>
          <div className="ce-detalle-modal-acciones">
            <Button variant="secondary-accent" icon={LuPencil} disabled={!editable} title={editable ? undefined : motivoNoEditable(anticipo)} onClick={() => onAccion('editar', anticipo)}>Editar</Button>
            <Button variant="danger-outline" icon={LuBan} disabled={!anulable} title={anulable ? undefined : motivoNoEditable(anticipo)} onClick={() => onAccion('anular', anticipo)}>Anular</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
