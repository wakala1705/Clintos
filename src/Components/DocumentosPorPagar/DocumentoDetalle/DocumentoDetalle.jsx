'use client';

import { useState } from 'react';
import {
  LuBan, LuFileSearch, LuListCollapse, LuPanelRight, LuTriangleAlert,
} from 'react-icons/lu';
import './DocumentoDetalle.css';
import Badge from '@/Components/Badge/Badge';
import Tabs from '@/Components/Tabs/Tabs';
import VistaModoMenu from '@/Components/VistaModoMenu/VistaModoMenu';
import ItemsTable from '../ItemsTable/ItemsTable';
import PagosTable from '../PagosTable/PagosTable';
import TotalesStrip from '../TotalesStrip/TotalesStrip';
import { calcularTotales } from '@/hooks/DocumentosPorPagar/calculos';
import { estadoPago } from '@/hooks/DocumentosPorPagar/estadoPago';
import { estaVencido } from '@/hooks/DocumentosPorPagar/filtros';
import { formatFecha, venceRelativo } from '@/hooks/DocumentosPorPagar/formato';
import { setVistaItems, useVistaItems } from '@/hooks/DocumentosPorPagar/vistaPrefs';

// Cómo se ve el detalle de cada ítem (solo con `itemsConDesglose`): menú de configuración de
// vista a la derecha de las pestañas. La elección se recuerda entre visitas (vistaPrefs).
const VISTA_ITEMS_OPCIONES = [
  { value: 'filas', label: 'Filas desplegables', icon: LuListCollapse },
  { value: 'riel', label: 'Riel derecho', icon: LuPanelRight },
];

// Un borrador todavía no se paga: sus pestañas de pagos van deshabilitadas con el motivo.
const HINT_PAGOS_BORRADOR = 'Disponible al contabilizar: un borrador todavía no se paga.';

// Detalle del documento seleccionado: banda con tercero y concepto, pestañas
// (ítems / comprobantes de egreso / egreso de caja menor) y franja de totales.
// El padre lo monta con `key={documento.numero}` para que la pestaña vuelva a
// "Ítems" al cambiar de documento.
// `itemsConDesglose`: los ítems se muestran con filas desplegables (desglose y datos contables)
// (modal); sin él, en una tabla ancha de una fila por ítem (modo Dividida).
// `conDatosDocumento`: agrega a la banda el tipo, número y fecha del documento
// (el modal los muestra ahí en vez de como subtítulo del encabezado).
// `bandaAccion`: acción opcional al final de la banda, alineada a la derecha
// (el modal pone ahí "Editar encabezado" y "Agregar ítem" si es borrador).
// `hoy` ('YYYY-MM-DD'): agrega a la banda "Vence", con el aviso de vencida y el
// vencimiento relativo, igual que la lista. `onAgregarItem` (borradores): "Agregar ítem"
// debajo de la tabla de ítems.
export default function DocumentoDetalle({
  documento, itemsConDesglose = false, conDatosDocumento = false, bandaAccion, hoy,
  onEditarItem, onEliminarItem, onAgregarItem,
}) {
  const [tab, setTab] = useState('items');
  const vistaItems = useVistaItems();

  if (!documento) {
    return (
      <div className="dpp-empty" role="status">
        <LuFileSearch className="icon" aria-hidden="true" />
        <p>Selecciona una factura para ver su detalle.</p>
      </div>
    );
  }

  const esBorrador = documento.estado === 'borrador';
  const pago = documento.estado === 'anulado' ? null : estadoPago(documento);
  // Las pestañas de pagos deshabilitadas (borrador) van sin conteo: siempre sería (0) y un
  // número las hace parecer usables.
  const tabs = [
    { value: 'items', label: 'Ítems', count: documento.items.length },
    {
      value: 'comprobantes', label: 'Comprobantes de egreso',
      count: esBorrador ? undefined : documento.comprobantes.length,
      disabled: esBorrador, hint: HINT_PAGOS_BORRADOR,
    },
    {
      value: 'cajaMenor', label: 'Egreso de caja menor',
      count: esBorrador ? undefined : documento.cajaMenor.length,
      disabled: esBorrador, hint: HINT_PAGOS_BORRADOR,
    },
  ];
  // Vencida: misma regla y mismo aviso que la columna Vence de la lista. Una anulada o pagada
  // ya no se debe: sin vencimiento relativo.
  const vencida = hoy ? estaVencido(documento, hoy) : false;
  const conRelativo = hoy && documento.estado !== 'anulado' && pago?.tipo !== 'pagado';

  return (
    <>
      {/* Anulada: motivo y fecha arriba de todo, en los dos modos (lista y dividida). */}
      {documento.anulacion && (
        <div className="dpp-detalle-anulada" role="note">
          <LuBan className="icon" aria-hidden="true" />
          <span>
            <strong>Anulada el {formatFecha(documento.anulacion.fecha)}.</strong> Motivo: {documento.anulacion.motivo}
          </span>
        </div>
      )}

      <div className="dpp-detalle-banda">
        {/* Datos a la izquierda (envuelven entre sí) y acciones fijas arriba a la derecha:
            un texto largo nunca empuja las acciones a otra línea. */}
        <div className="dpp-detalle-banda-fila">
          <div className="dpp-detalle-datos">
            {conDatosDocumento && (
              <div className="dpp-detalle-dato">
                <span className="dpp-detalle-label">Documento</span>
                <span className="dpp-detalle-valor">
                  {`${documento.tipoDoc} N° ${documento.noDocumento} · ${formatFecha(documento.fecha)}`}
                </span>
              </div>
            )}
            <div className="dpp-detalle-dato dpp-detalle-dato-largo">
              <span className="dpp-detalle-label">Tercero</span>
              <span className="dpp-detalle-valor" title={`${documento.razonSocial} · Id: ${documento.idTercero}`}>
                <span className="dpp-detalle-corte">{documento.razonSocial}</span>
                <span className="dpp-detalle-sub dpp-detalle-fijo">&nbsp;· Id: {documento.idTercero}</span>
              </span>
            </div>
            <div className="dpp-detalle-dato dpp-detalle-dato-largo">
              <span className="dpp-detalle-label">Concepto</span>
              <span className="dpp-detalle-valor" title={documento.concepto}>
                <span className="dpp-detalle-corte">{documento.concepto}</span>
              </span>
            </div>
            {hoy && documento.vence && (
              <div className="dpp-detalle-dato">
                <span className="dpp-detalle-label">Vence</span>
                <span className={`dpp-detalle-valor${vencida ? ' dpp-detalle-vencida' : ''}`}>
                  {vencida && <LuTriangleAlert className="icon" aria-label="Factura vencida" role="img" />}
                  {formatFecha(documento.vence)}
                  {conRelativo && <span className="dpp-detalle-sub"> · {venceRelativo(documento.vence, hoy)}</span>}
                </span>
              </div>
            )}
            {/* Observaciones del wizard (opcional, paso 2): un dato más, solo si se escribió algo.
                Ocupa el espacio que quede en su línea, en una sola línea con "…" (completa en el title). */}
            {documento.observaciones && (
              <div className="dpp-detalle-dato dpp-detalle-dato-largo dpp-detalle-observaciones">
                <span className="dpp-detalle-label">Observaciones</span>
                <span className="dpp-detalle-valor" title={documento.observaciones}>
                  <span className="dpp-detalle-corte">{documento.observaciones}</span>
                </span>
              </div>
            )}
            {documento.conDocEquivalente && (
              <Badge tone="info" dot>Con documento equivalente de factura</Badge>
            )}
          </div>
          {bandaAccion && <div className="dpp-detalle-banda-accion">{bandaAccion}</div>}
        </div>
      </div>

      <Tabs
        tabs={tabs}
        value={tab}
        onChange={setTab}
        ariaLabel="Detalle de la factura"
        trailing={itemsConDesglose && tab === 'items' && documento.items.length > 0 && (
          <VistaModoMenu
            modo={vistaItems}
            onChange={setVistaItems}
            opciones={VISTA_ITEMS_OPCIONES}
            titulo="Detalle del ítem"
          />
        )}
      />

      <div className="dpp-detalle-panel" role="tabpanel">
        {tab === 'items' && (
          <ItemsTable
            items={documento.items}
            sedeDocumento={documento.sede}
            tercero={documento.razonSocial}
            conDesglose={itemsConDesglose}
            vista={vistaItems}
            onEditar={onEditarItem}
            onEliminar={onEliminarItem}
            onAgregar={onAgregarItem}
          />
        )}
        {tab === 'comprobantes' && <PagosTable variante="comprobantes" filas={documento.comprobantes} />}
        {tab === 'cajaMenor' && <PagosTable variante="cajaMenor" filas={documento.cajaMenor} />}
      </div>

      {/* Sin ítems todo sería 0,00: la franja aparece con el primer ítem. */}
      {documento.items.length > 0 && <TotalesStrip totales={calcularTotales(documento.items)} pago={pago} />}
    </>
  );
}
