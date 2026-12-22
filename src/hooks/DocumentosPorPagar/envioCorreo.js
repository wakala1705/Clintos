// @ts-check
// "Enviar por correo" de facturas contabilizadas: manda el registro contable a alguien
// interno (tesorería, auditoría), no al proveedor. Lógica pura (sin React ni Date) para el
// modal EnviarCorreoModal. El envío es simulado (simularLatencia) y no se registra en la
// factura: con backend, `enviarFacturasPorCorreo` pasa a ser el POST que genera el PDF en el
// servidor y manda el correo.

import { simularLatencia } from '../SimularLatencia/simularLatencia.js';

/** Contactos internos que se eligen con un clic (mock hasta que haya backend). */
export const CONTACTOS_INTERNOS = [
  { id: 'tesoreria', nombre: 'Tesorería', correo: 'tesoreria@clintos.co' },
  { id: 'auditoria', nombre: 'Auditoría', correo: 'auditoria@clintos.co' },
];

const RE_CORREO = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/;

/** @param {string} texto */
export function esCorreoValido(texto) {
  return RE_CORREO.test(String(texto ?? '').trim());
}

/**
 * Parte lo escrito en el campo "Otros correos" por coma, punto y coma o espacios.
 * @param {string} texto
 * @returns {string[]}
 */
export function separarCorreos(texto) {
  return String(texto ?? '').split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
}

/**
 * Une los contactos internos marcados y los correos escritos, sin repetir (sin distinguir
 * mayúsculas) y en ese orden.
 * @param {string[]} internosIds
 * @param {string[]} otros
 * @returns {string[]}
 */
export function destinatariosDe(internosIds, otros) {
  const internos = CONTACTOS_INTERNOS.filter((c) => internosIds.includes(c.id)).map((c) => c.correo);
  const vistos = new Set();
  /** @type {string[]} */
  const lista = [];
  for (const correo of [...internos, ...otros]) {
    const clave = correo.trim().toLowerCase();
    if (!clave || vistos.has(clave)) continue;
    vistos.add(clave);
    lista.push(correo.trim());
  }
  return lista;
}

/**
 * Asunto propuesto: "Factura FPP-0012 · RAZÓN SOCIAL" para una, "3 facturas por pagar" para varias.
 * @param {{ numero: string, razonSocial?: string }[]} documentos
 */
export function asuntoPropuesto(documentos) {
  if (documentos.length === 1) {
    const d = documentos[0];
    return d.razonSocial ? `Factura ${d.numero} · ${d.razonSocial}` : `Factura ${d.numero}`;
  }
  return `${documentos.length} facturas por pagar`;
}

/**
 * Nombre del adjunto que se muestra en el modal.
 * @param {{ numero: string }[]} documentos
 */
export function nombreAdjunto(documentos) {
  return documentos.length === 1 ? `Factura ${documentos[0].numero}.pdf` : `Facturas por pagar (${documentos.length}).pdf`;
}

/**
 * Errores del formulario: `destinatarios` si no hay ninguno, `otros` si algún correo escrito
 * no es válido, `asunto` si está vacío. Objeto vacío = se puede enviar.
 * @param {{ internosIds: string[], otros: string[], pendiente?: string, asunto: string }} f
 * @returns {{ destinatarios?: string, otros?: string, asunto?: string }}
 */
export function validarEnvio({ internosIds, otros, pendiente = '', asunto }) {
  /** @type {{ destinatarios?: string, otros?: string, asunto?: string }} */
  const errores = {};
  const escritos = [...otros, ...separarCorreos(pendiente)];
  const invalidos = escritos.filter((c) => !esCorreoValido(c));
  if (invalidos.length > 0) {
    errores.otros = invalidos.length === 1
      ? `"${invalidos[0]}" no es un correo válido.`
      : `Estos correos no son válidos: ${invalidos.join(', ')}.`;
  }
  if (destinatariosDe(internosIds, escritos).length === 0) errores.destinatarios = 'Elige al menos un destinatario.';
  if (!String(asunto ?? '').trim()) errores.asunto = 'Escribe el asunto.';
  return errores;
}

/**
 * Aviso tras enviar: "Factura FPP-0012 enviada a tesoreria@…" o "3 facturas enviadas a 2 destinatarios".
 * @param {{ numero: string }[]} documentos
 * @param {string[]} destinatarios
 */
export function mensajeEnviado(documentos, destinatarios) {
  const que = documentos.length === 1 ? `Factura ${documentos[0].numero} enviada` : `${documentos.length} facturas enviadas`;
  const quien = destinatarios.length === 1 ? destinatarios[0] : `${destinatarios.length} destinatarios`;
  return `${que} a ${quien}.`;
}

/**
 * Envío simulado. Resuelve con los destinatarios cuando "el servidor" responde.
 * @param {{ documentos: { numero: string }[], destinatarios: string[], asunto: string, mensaje?: string }} envio
 * @param {number} [ms]
 * @returns {Promise<{ destinatarios: string[] }>}
 */
export function enviarFacturasPorCorreo(envio, ms) {
  return simularLatencia(() => {
    if (envio.documentos.length === 0) throw new Error('No hay facturas para enviar.');
    if (envio.destinatarios.length === 0) throw new Error('No hay destinatarios.');
    return { destinatarios: envio.destinatarios };
  }, ms);
}
