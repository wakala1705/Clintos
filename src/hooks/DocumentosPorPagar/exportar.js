// Exportación del catálogo de documentos por pagar a CSV. Mismo formato que el resto
// del proyecto (ver filasACsv de Programación sala de cirugías): UTF-8 con BOM, coma
// como separador y todo entre comillas, para que Excel en español lo abra bien.
// Lleva todas las columnas (también las opcionales que la tabla oculta) y todos los
// documentos filtrados, no solo la página visible. Sin React ni `new Date()`.

import { calcularTotales } from './calculos.js';
import { estaVencido } from './filtros.js';
import { formatFecha, formatMoneda } from './formato.js';
import { ESTADO_LABEL } from './mockCatalogo.js';
import { PAGO_LABEL, estadoPago } from './estadoPago.js';

export const CABECERA_CSV = [
  'Número', 'Tipo de documento', 'N° documento', 'Cia', 'Sede', 'C. costo',
  'Id tercero', 'Tercero', 'Concepto', 'Fecha', 'Vence', 'Vencido', 'Estado', 'Pago', 'Saldo', 'Total',
];

const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

/** CSV (con BOM) de los documentos dados. `hoy` = 'YYYY-MM-DD', para la columna Vencido. */
export function documentosACsv(documentos, hoy) {
  const filas = documentos.map((d) => {
    const pago = estadoPago(d);
    return [
      d.numero, d.tipoDoc, d.noDocumento, d.cia, d.sede, d.cCosto,
      d.idTercero, d.razonSocial, d.concepto, formatFecha(d.fecha), formatFecha(d.vence),
      estaVencido(d, hoy) ? 'Sí' : 'No', ESTADO_LABEL[d.estado] ?? d.estado,
      PAGO_LABEL[pago.tipo], formatMoneda(pago.saldo),
      formatMoneda(calcularTotales(d.items).total),
    ];
  });
  return `﻿${[CABECERA_CSV, ...filas].map((f) => f.map(esc).join(',')).join('\r\n')}`;
}

/** Nombre del archivo: documentos-por-pagar-2026-12-14.csv */
export function nombreArchivoCsv(hoy) {
  return `documentos-por-pagar-${hoy}.csv`;
}
