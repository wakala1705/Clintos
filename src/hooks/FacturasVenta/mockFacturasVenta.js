// Datos de ejemplo de Facturas de venta: facturas y notas, la más reciente primero. Las
// fechas son relativas a hoy (no escribirlas a mano: con el tiempo quedan viejas). Varias
// facturas siguen el visor anterior; radicaciones, pagos y notas son inventados para poder
// ver cada caso. Con backend, reemplazar este archivo.
import { sumarDias } from '../DocumentosPorPagar/formato.js';

const CLIENTES = {
  nueva: { idTercero: '900156264', razonSocial: 'NUEVA EPS', direccion: 'CL 30 CR 3 15', telefono: '01800095440' },
  sanitas: { idTercero: '800251440', razonSocial: 'ENTIDAD PROMOTORA DE SALUD SANITAS', direccion: 'AUT NORTE 109 20', telefono: '6466060' },
};

// CUFE/CUDE ficticio: 96 caracteres hexadecimales (SHA-384), estable para cada número.
function codigoFicticio(numero) {
  let h = 7;
  for (const c of numero) h = (h * 31 + c.charCodeAt(0)) % 2147483647;
  let out = '';
  while (out.length < 96) {
    h = (h * 48271) % 2147483647;
    out += (h % 16).toString(16);
  }
  return out;
}

const item = (servicio, descripcion, precio, cantidad = 1, iva = 0) => ({
  remision: '4000000001', servicio, descripcion, cantidad, precio, iva,
});

const CONSULTA = item('890251C', 'CONSULTA DE PRIMERA VEZ POR ESPECIALISTA', 134024);
const HEMOGRAMA = item('902210C', 'HEMOGRAMA IV (HEMOGLOBINA HEMATOCRITO)', 159000);

export function crearFacturasVenta(hoy) {
  const dia = (n) => sumarDias(hoy, -n);
  const doc = (numero, cliente, hace, items, extra = {}) => ({
    numero, tipo: 'factura', facturaRef: null, motivo: null, ...CLIENTES[cliente], fecha: dia(hace),
    cajero: 'ONC8', vendedor: 'V01', grupo: 'G01', estado: 'Impreso',
    cufe: codigoFicticio(numero), radicacion: null, retefuente: 0, reteica: 0, reteiva: 0,
    items, pagos: [], ...extra,
  });
  const pago = (hace, comprobante, valor) => ({ fecha: dia(hace), comprobante, medio: 'Transferencia', valor });

  return [
    doc('SETT9000457', 'sanitas', 0, [HEMOGRAMA], { cufe: null }),
    doc('SETT9000456', 'nueva', 1, [CONSULTA, HEMOGRAMA]),
    doc('NC0000013', 'nueva', 2, [item('S55201', 'CATETER O CANULA NASAL', 17, 3000)], {
      tipo: 'notaCredito', facturaRef: 'SETT9000451', motivo: 'Corrección de la cantidad facturada', cufe: null,
    }),
    doc('SETT9000455', 'nueva', 4, [CONSULTA]),
    doc('ND0000004', 'sanitas', 5, [item('902210C', 'AJUSTE DE TARIFA HEMOGRAMA IV', 12000)], {
      tipo: 'notaDebito', facturaRef: 'SETT9000447', motivo: 'Ajuste de tarifa',
    }),
    doc('SETT9000454', 'sanitas', 7, [CONSULTA], { radicacion: dia(5) }),
    doc('NC0000012', 'nueva', 8, [CONSULTA], {
      tipo: 'notaCredito', facturaRef: 'SETT9000446', motivo: 'Anulación de la factura',
    }),
    doc('SETT9000452', 'nueva', 12, [item('894102C', 'PRUEBA DE ESFUERZO CARDIOVASCULAR', 102492)]),
    doc('SETT9000451', 'nueva', 13, [
      item('881210C', 'ECOCARDIOGRAMA DE STRESS CON PRUEBA', 515609),
      item('894102C', 'PRUEBA DE ESFUERZO CARDIOVASCULAR', 127989),
      item('MX0000005P', 'ACETAMINOFEN 500 MG TABLETA', 125, 5),
      item('MX0000211P', 'DIPIRONA 1 G SOLUCION INYECTABLE', 1554, 5),
      item('MX0000371P', 'LOSARTAN POTASICO 50 MG TABLETA', 826, 5),
      item('S55201', 'CATETER O CANULA NASAL', 17, 3240),
    ], { radicacion: dia(10) }),
    doc('SETT9000449', 'nueva', 13, [item('881210C', 'ECOCARDIOGRAMA DE STRESS CON PRUEBA', 551060)], {
      radicacion: dia(10), pagos: [pago(3, 'RC0000211', 300000)],
    }),
    doc('SETT9000448', 'sanitas', 14, [HEMOGRAMA, item('890251C', 'CONSULTA DE PRIMERA VEZ POR ESPECIALISTA', 185000)], { radicacion: dia(11) }),
    doc('SETT9000447', 'sanitas', 14, [HEMOGRAMA], { radicacion: dia(11) }),
    doc('SETT9000446', 'nueva', 18, [CONSULTA]),
    doc('SETT9000445', 'nueva', 25, [CONSULTA], { cufe: null }),
    doc('SETT9000444', 'nueva', 26, [CONSULTA], { radicacion: dia(22), pagos: [pago(6, 'RC0000208', 134024)] }),
  ];
}
