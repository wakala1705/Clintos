// Datos de ejemplo de Configuración → Contable. Copiados de las pantallas del
// sistema anterior (Tipos de Terceros, Períodos, Centros de Costos, Áreas
// Funcionales). Solo los lee configContableService.js.

export const REGIMENES = ['Otro', 'Contributivo', 'Subsidiado'];

export const CIUDADES = [{ codigo: '23001', nombre: 'MONTERÍA' }];

export const GRUPOS_AREA = [
  { codigo: '02', nombre: 'QUIMIOTERAPIA' },
  { codigo: '03', nombre: 'RADIOTERAPIA' },
  { codigo: '05', nombre: 'URGENCIAS' },
  { codigo: '10', nombre: 'CONSULTA EXTERNA' },
  { codigo: '15', nombre: 'HOSPITALIZACION' },
  { codigo: '16', nombre: 'UNIDAD DE CUIDADO INTENSIVO' },
  { codigo: '20', nombre: 'CIRUGIA' },
  { codigo: '25', nombre: 'APOYO DIAGNOSTICO' },
  { codigo: '35', nombre: 'FARMACIA' },
  { codigo: '80', nombre: 'ADMINISTRACION' },
];

export const TIPOS_TERCERO_SEED = [
  { tipo: 'AMB', descripcion: 'Ambulancias', regimen: 'Otro' },
  { tipo: 'ARL', descripcion: 'Administradora de Riesgos Laborales', regimen: 'Contributivo' },
  { tipo: 'ASEG', descripcion: 'Compañías Aseguradoras', regimen: 'Otro' },
  { tipo: 'EPS', descripcion: 'Empresa Promotora de Salud Contributiva', regimen: 'Contributivo' },
  { tipo: 'EPSS', descripcion: 'Empresa Promotora de Salud Subsidiada', regimen: 'Subsidiado' },
  { tipo: 'ESE', descripcion: 'Empresas Sociales del Estado', regimen: 'Contributivo' },
  { tipo: 'ESPREV', descripcion: 'Entidades Especiales de Previsión', regimen: 'Contributivo' },
  { tipo: 'ET', descripcion: 'Ente Territorial', regimen: 'Otro' },
  { tipo: 'FOSYGA', descripcion: 'Fondo de Solidaridad y Gtias. Acc.Trans', regimen: 'Contributivo' },
  { tipo: 'IPS', descripcion: 'Institución Prestadora de Servicios', regimen: 'Otro' },
  { tipo: 'PARTJ', descripcion: 'Particulares Personas Jurídicas', regimen: 'Contributivo' },
  { tipo: 'PARTN', descripcion: 'Particulares Personas Naturales', regimen: 'Contributivo' },
];

// Monedas con sus vigencias (tasa de cambio por fecha). Sin vigencias de
// ejemplo: así está la pantalla original.
export const MONEDAS_SEED = [
  { codigo: '01', descripcion: 'PESOS', simbolo: '$', vigencias: [] },
  { codigo: '02', descripcion: 'DOLAR', simbolo: 'USD $', vigencias: [] },
];

// Impuestos → clases → valores. Solo ANT trae clases (las de la pantalla
// original); la clase 01 trae su valor de ejemplo.
const CLASE = (clase, descripcion, valores = []) => ({ clase, descripcion, valores });
export const IMPUESTOS_SEED = [
  {
    codigo: 'ANT',
    descripcion: 'Anticipo de Impuestos (Retefuente)',
    clases: [
      CLASE('01', 'Retefuente por Servicios 6%', [{
        item: 1, valor: 6, fechaInicial: '2004-01-01', fechaFinal: '2005-12-31', vlrInicial: 0, vlrFinal: '',
      }]),
      CLASE('02', 'Retefuente por Servicios 4%'),
      CLASE('03', 'Retefuente por Compras 3.5%'),
      CLASE('04', 'Retefuente por Honorarios 10%'),
      CLASE('05', 'Retefuente por Honorarios 11%'),
    ],
  },
  { codigo: 'ICA', descripcion: 'Impuesto Industria y Comercio', clases: [] },
  { codigo: 'IVA', descripcion: 'IVA 19%', clases: [] },
  { codigo: 'RFE', descripcion: 'Retención en la Fuente', clases: [] },
  { codigo: 'TIMBRE', descripcion: 'Retencion al Timbre', clases: [] },
];

// Tipos de servicio (FCTSER). Los de la pantalla original; sin servicios de
// ejemplo (la tabla de abajo está vacía allí).
const TS = (codigo, descripcion) => ({ codigo, descripcion, servicios: [] });
export const TIPOS_SERVICIO_SEED = [
  TS('01', 'HONORARIOS PROFESIONALES'),
  TS('01-01', 'JUNTA DIRECTIVA'),
  TS('01-02', 'REVISORIA FISCAL'),
  TS('01-03', 'AUDITORIA EXTERNA'),
  TS('01-04', 'AVALUOS'),
  TS('01-05', 'ASESORIA JURIDICA'),
  TS('01-06', 'ASESORIA FINANCIERA'),
  TS('01-07', 'ASESORIA TECNICA'),
  TS('01-08', 'DIRECCION MEDICA'),
  TS('01-09', 'OTROS'),
  TS('02', 'GASTOS DE VIAJES'),
  TS('02-01', 'PASAJES AEREOS'),
  TS('02-02', 'PASAJES TERRESTRES'),
  TS('02-03', 'ALOJAMIENTO Y MANUTENCION'),
];

// Dependencias (FDEP), las de la pantalla original.
const DEP = (codigo, descripcion) => ({
  codigo, descripcion, centroCosto: '4001', ciudad: '23001',
});
export const DEPENDENCIAS_SEED = [
  DEP('01', 'RADICACION'),
  DEP('02', 'AUDITORIA'),
  DEP('03', 'FACTURACION'),
  DEP('04', 'ADMISIONES'),
];

// Tipos de bodega (ITBOD), los de la pantalla original.
export const TIPOS_BODEGA_SEED = [
  { tipo: '01', descripcion: 'Medicamentos y Materiales' },
  { tipo: '02', descripcion: 'Insumos Médicos - Consumos-' },
  { tipo: '03', descripcion: 'Suministros y útiles de oficina' },
  { tipo: '05', descripcion: 'Artículos de aseo / Desechables' },
  { tipo: '12', descripcion: 'Imagenologia' },
  { tipo: '88', descripcion: 'Activos fijos' },
  { tipo: 'NA', descripcion: 'NO APLICA' },
];

// Bodegas, las de la pantalla original (más BI y PR, que esas usan como
// "bodega para requisiciones"). Área funcional y centro de costo vacíos, como
// allí. Sin excepciones de ejemplo.
const BOD = (codigo, nombre, bodegaRequisicion = '', activa = 1) => ({
  codigo, nombre, areaFuncional: '', centroCosto: '', bodegaRequisicion, activa, excepciones: [],
});
export const BODEGAS_SEED = [
  BOD('01', 'FARMACIA PISO 3 T1'),
  BOD('02', 'Bodega 02', '01'),
  BOD('03', 'BODEGA DE CONSUMO', 'BI'),
  BOD('AF', 'ACTIVOS FIJOS', 'PR'),
  BOD('BC', 'BODEGA DE CIRUGIA ONCO', '01'),
  BOD('BD', 'BODEGA DE DEVOLUCION', '01'),
  BOD('BI', 'BODEGA PISO 11 TORRE 3'),
  BOD('PR', 'PRINCIPAL'),
];

// Tipos de movimiento, los de la pantalla original (los visibles; la lista
// real sigue más abajo). Los códigos 25, 71 y 96 salen de la columna
// "Tránsito" de otros movimientos; sus nombres de 71 y 96 estaban cortados.
const TM = (codigo, nombre, tipo, activo = 1, transito = '') => ({
  codigo, nombre, tipo, alterno: codigo, transito, afectaCosto: 1, activo,
});
export const TIPOS_MOVIMIENTO_SEED = [
  TM('01', 'Entrada Por Inventario Inicial', 'Crédito', 0),
  TM('02', 'Salida Por Ajuste', 'Débito'),
  TM('03', 'Salida Por Venta Mostrador', 'Débito'),
  TM('04', 'Entrada Por Compra Proveedores', 'Crédito', 1, '96'),
  TM('05', 'Salida de suministros y papeleria', 'Débito', 0),
  TM('06', 'Salida Por Hurto', 'Débito'),
  TM('07', 'Salida Mercancia En Mal Estado', 'Débito'),
  TM('08', 'Salida de insumos de gastos asistenciales', 'Débito'),
  TM('09', 'Salida Mercancia por Averia', 'Débito'),
  TM('10', 'Entrada Por Ajuste Inventario', 'Crédito'),
  TM('11', 'Entrada De Mercancia Prestada', 'Crédito', 1, '71'),
  TM('12', 'Entrada Por Obsequio De Muestras', 'Crédito', 0),
  TM('13', 'Salida de elementos de aseo', 'Débito', 0),
  TM('14', 'Salida por Ensamble', 'Débito', 1, '25'),
  TM('15', 'Entrada por donacion', 'Crédito'),
  TM('16', 'Ajuste al costo', 'Crédito', 0),
  TM('17', 'Entrada Consignacion Mercancia Recibida de Terceros', 'Crédito', 0, '18'),
  TM('18', 'Salida Consignacion Mercancia Recibida de Terceros', 'Débito', 1, '17'),
  TM('19', 'Entrada por bonificacion de proveedores', 'Crédito'),
  TM('25', 'Entrada por Ensamble', 'Crédito'),
  TM('71', 'Salida Por Devolucion Mercancia Prestada', 'Débito'),
  TM('96', 'Salida Por Devolucion Proveedores', 'Débito'),
];

// Tipos de artículo (ITAR), los visibles en la pantalla original (la lista
// sigue más abajo). Ninguno pide vencimiento ahí.
const TA = (tipo, descripcion) => ({ tipo, descripcion, pideVencimiento: 0 });
export const TIPOS_ARTICULO_SEED = [
  TA('01', 'MEDICAMENTOS'),
  TA('02', 'MATERIALES E INSUMOS'),
  TA('03', 'INSTRUMETALQX'),
  TA('04', 'UTILES DE OFICINA'),
  TA('05', 'MUEBLES Y EQUIPOS DE OFICINA'),
  TA('06', 'ELEMENTOS DE ASEO Y CAFETERIA'),
  TA('07', 'ROPA HOSPITALARIA'),
  TA('08', 'REACTIVOS'),
  TA('09', 'REPUESTOS  Y ELEM. PARA MANTENIMIENTO'),
  TA('10', 'REPUESTOS MAQ Y EQUIPOS  MEDICO-CIENTIFICO'),
  TA('11', 'GASES MEDICINALES'),
  TA('12', 'MATERIAL DE IMAGENOLOGIA'),
  TA('13', 'ACTIVOS FIJOS'),
  // "St": el tipo de algunos artículos de la pantalla de Artículos; su
  // descripción estaba cortada ("…Para La Ve").
  TA('St', 'Artículo Standar Para La Venta'),
];

// Clases de artículo (ICLA), las visibles en la pantalla original (la lista
// sigue más abajo). Varias descripciones estaban cortadas ("…FORMADORES DE",
// "…HORMO"): se completaron con la clasificación ATC. "No aplica" no tiene tipo.
const CL = (idClase, descripcion, tipoArticulo = '01') => ({ idClase, descripcion, tipoArticulo });
export const CLASES_SEED = [
  CL('A', 'TRACTO ALIMENTARIO Y METABOLISMO'),
  CL('B', 'SANGRE Y ORGANOS FORMADORES DE SANGRE'),
  CL('C', 'SISTEMA CARDIOVASCULAR'),
  CL('D', 'DERMATOLOGICOS'),
  CL('G', 'SISTEMA GENITOURINARIO Y HORMONAS SEXUALES'),
  CL('H', 'PREPARACIONES HORMONALES SISTEMICAS'),
  CL('J', 'ANTIINFECCIOSOS DE USO SISTEMICO'),
  CL('L', 'ANTINEOPLASICOS Y AGENTES INMUNOMODULADORES'),
  CL('M', 'MUSCULO ESQUELETICO'),
  CL('N', 'SISTEMA NERVIOSO'),
  CL('NA', 'No aplica', ''),
  CL('O', 'MEDIO DE CONTRASTE'),
  CL('P', 'ANTIPARASITARIOS, INSECTICIDAS'),
  CL('R', 'SISTEMA RESPIRATORIO'),
  // Z / Z99 / Z999: los usan los genéricos de dispositivos; sus nombres reales
  // no se ven en las pantallas de referencia, "OTROS" es provisional.
  CL('Z', 'OTROS', ''),
];

// Subclases (clase A), las visibles en la pantalla original (la lista sigue
// más abajo). A02 y A03 estaban cortadas ("…Y AN", "…ANTICOLINERG") y se
// completaron.
const SC = (idSubclase, descripcion, idClase = 'A') => ({ idClase, idSubclase, descripcion });
export const SUBCLASES_SEED = [
  SC('A01', 'Preparaciones Estomatologicas'),
  SC('A02', 'Antiácidos, Antiulcerosos y antiflatulentos'),
  SC('A03', 'Antiespasmodicos, Anticolinergicos'),
  SC('A04', 'Antimeticos y Antinauseantes'),
  SC('A05', 'Terapia Biliar y Hepatica'),
  SC('A06', 'Laxantes'),
  SC('A07', 'Antidiarreicos,Antiinfecciosos'),
  SC('A08', 'Preparaciones para la Obesidad'),
  SC('A09', 'Digestivos incl. enzimas'),
  SC('A10', 'Fármacos para la Diabetes'),
  SC('A11', 'Vitaminas'),
  SC('A12', 'Suplementos Minerales'),
  SC('A13', 'Tonicos'),
  SC('A14', 'Anabolicos de uso Sistemico'),
  SC('NA', 'No Aplica', 'NA'),
  SC('Z99', 'OTROS', 'Z'),
];

// Grupos (IGRU): el único que trae la pantalla original.
export const GRUPOS_SEED = [
  { idClase: 'NA', idSubclase: 'NA', idGrupo: 'NA', descripcion: 'No Aplica' },
  { idClase: 'Z', idSubclase: 'Z99', idGrupo: 'Z999', descripcion: 'OTROS' },
];

// Tipos de genérico (ITGEN).
export const TIPOS_GENERICO_SEED = [
  { tipo: 'MAT', descripcion: 'MATERIALES' },
  { tipo: 'MED', descripcion: 'MEDICAMENTOS' },
];

// Artículos (IART), los visibles en la pantalla original (la lista real es
// larga). Sus descripciones están cortadas ahí por el ancho de la columna y se
// copiaron tal cual. Tipo "St" = "Artículo Standar Para La Venta". Ninguno trae
// No. Invima ni código CUM a la vista; el ATC es "NA". Sin artículos
// transformables de ejemplo.
const AR = (idArticulo, descripcion, tipoArticulo, idGenerico) => ({
  idArticulo, descripcion, tipoArticulo, idGenerico, invima: '', cum: '', atc: 'NA', transformables: [],
});
export const ARTICULOS_SEED = [
  AR('HM001067-1', 'STENT GRAFT VAMF3636C200TE VALCAP PRE', '02', 'HM001067'),
  AR('CT001703', 'PLACA BLOQUEADA DE L.C.P DE 3.5 X 10H REF', '02', 'CT001703'),
  AR('CT002689-1', 'ERROR', '02', 'CT002689'),
  AR('DM001143-3', 'JERINGA 3ML 21GX 11/2 - NIPRO', '02', 'NA'),
  AR('GEN0000249-04', 'CLOTRIMAZOL 1% CREMA TOPICA - LAFRANCOL', '01', 'NA'),
  AR('GEN0000290-01', 'DEXMEDETOMIDINA 400MCG/4ML SOLUCION IN', '01', 'NA'),
  AR('GEN0000535-01', 'LEVOSIMENDAN 2.5MG/ML SOLUCION INYECTA', 'St', 'NA'),
  AR('GEN000317-02', 'DIPIRONA 1GR/2ML AMPOLLA - FRESENIUS', '01', 'NA'),
  AR('HM000088', 'FG COMET II UE/IC', '02', 'HM000088'),
  AR('HM000954-1', 'CATETER LAZO RESCATADOR EN SNARE DE 3', '02', 'HM000954'),
  AR('HM001056', 'BALON DE MEDICION 35MM', '02', 'HM001056'),
  AR('HM001056-1', 'BALON DE MEDICION 35MM', '02', 'HM001056'),
  AR('HM001057-1', 'TORNILLO OSTEOTITE  6MM 150/40', 'St', 'NA'),
  AR('HM001107-1', 'CATETER NEUROBRIDGE 52mm*115cm', '02', 'HM001107'),
  AR('LB000039-2', 'ARC CEA 2 CAL - DIAGNOSTILAB', '02', 'LB000039'),
  AR('LB000174-1', 'MICRO BLOOD COLLCETIO RED - DIAGNOSTILAB', '02', 'LB000174'),
];

// Genéricos (IGEN), los visibles en la pantalla original (la lista real es
// larga). Las descripciones están cortadas ahí por el ancho de la columna y se
// copiaron tal cual. Tipo de genérico y principio activo no se veían.
const GE = (idGenerico, descripcion, idClase, idSubclase, idGrupo) => ({
  idGenerico, descripcion, idClase, idSubclase, idGrupo, tipoGenerico: '', principioActivo: '',
});
export const GENERICOS_SEED = [
  GE('HM001056', 'BALON DE MEDICION 35MM', 'Z', 'Z99', 'Z999'),
  GE('2134000LA', 'NIRAPARIB O PLACEBO DE 100MG POR 30', 'NA', 'NA', 'NA'),
  GE('600072546', '407436 1 EA TRNS INTRO 8F 63CM CRV W', 'Z', 'Z99', 'Z999'),
  GE('7684A007PLA', 'PEMBROLIZUMAB 200 MG / MK7684A 200 M', 'NA', 'NA', 'NA'),
  GE('CAPITELLOCA', 'CAPIVASERTIB O PLACEBO DE 200MG POR 3', 'NA', 'NA', 'NA'),
  GE('CLEE011AR', 'RIBOCICLIB FRASCO POR 35 CAPSULAS PO', 'NA', 'NA', 'NA'),
  GE('CT000001', 'CCH-1405 CANCELLOUS CHIPS 1-4MM DE 5', 'Z', 'Z99', 'Z999'),
  GE('CT000002', 'ICW-20 CRESTAL ILIACA EN CUNA DE 20M', 'Z', 'Z99', 'Z999'),
  GE('CT000003', 'ICW-16 CUNA DE CRESTA ILIACA TRICORT', 'Z', 'Z99', 'Z999'),
  GE('CT000004', 'BSSS-6 SISTEMA DE CERCLAJE EN BAN', 'Z', 'Z99', 'Z999'),
  GE('CT000005', 'HQCCC146 COPA QUATTRO CEMENTADA 7', 'Z', 'Z99', 'Z999'),
  GE('CT000006', 'HQNIL246 NUCLEO T46 CABEZA ACERO IN', 'Z', 'Z99', 'Z999'),
  // Los siguientes los usan los artículos de la pantalla de Artículos ("NA" y
  // los de dispositivos); su descripción es provisional (la del artículo).
  GE('NA', 'No aplica', 'NA', 'NA', 'NA'),
  GE('HM001067', 'STENT GRAFT VAMF3636C200TE VALCAP PRE', 'Z', 'Z99', 'Z999'),
  GE('CT001703', 'PLACA BLOQUEADA DE L.C.P DE 3.5 X 10H REF', 'Z', 'Z99', 'Z999'),
  GE('CT002689', 'ERROR', 'Z', 'Z99', 'Z999'),
  GE('HM000088', 'FG COMET II UE/IC', 'Z', 'Z99', 'Z999'),
  GE('HM000954', 'CATETER LAZO RESCATADOR EN SNARE DE 3', 'Z', 'Z99', 'Z999'),
  GE('HM001107', 'CATETER NEUROBRIDGE 52mm*115cm', 'Z', 'Z99', 'Z999'),
  GE('LB000039', 'ARC CEA 2 CAL - DIAGNOSTILAB', 'Z', 'Z99', 'Z999'),
  GE('LB000174', 'MICRO BLOOD COLLCETIO RED - DIAGNOSTILAB', 'Z', 'Z99', 'Z999'),
];

// Formas farmacéuticas (IFFA), las visibles en la pantalla original (la lista
// sigue más abajo). "00 AEROSOLES" y "1 N APLICA" no tienen tipo de artículo ahí.
const FF = (idForma, descripcion, tipoArticulo = '01') => ({ idForma, descripcion, tipoArticulo });
export const FORMAS_FARMACEUTICAS_SEED = [
  FF('00', 'AEROSOLES', ''),
  FF('01', 'CAPSULA BLANDA'),
  FF('02', 'CAPSULA CON CUBIERTA ENTERICA'),
  FF('03', 'CAPSULA DE LIBERACION PROLONGADA'),
  FF('04', 'CAPSULA DURA'),
  FF('05', 'CAPSULA VAGINAL'),
  FF('06', 'CAPSULAS DURAS Y BLANDAS'),
  FF('07', 'COMPRIMIDO'),
  FF('08', 'CREMA TOPICA'),
  FF('09', 'CREMA VAGINAL'),
  FF('1', 'N APLICA', ''),
  FF('10', 'CREMAS, GELES, UNGUENTOS Y PASTAS'),
  FF('11', 'CÁPSULA BLANDA DE GELATINA CON CUBIERTA ENTÉRICA'),
];

// Concentraciones (ICCN), las visibles en la pantalla original (la lista sigue
// más abajo). Solo la "00" muestra tipo de artículo ahí; en las demás la
// columna quedaba cortada.
const CN = (idConcentracion, descripcion, tipoArticulo = '') => ({ idConcentracion, descripcion, tipoArticulo });
export const CONCENTRACIONES_SEED = [
  CN('00', '40 g 00', '01'),
  CN('0001', '10.00  LfU'),
  CN('0002', '0,05 g'),
  CN('0003', '0.01 mg'),
  CN('0004', '0.02 g'),
  CN('0005', '0.02 g + 0.40 g'),
  CN('0006', '0.02 mg'),
  CN('0007', '0.03 g'),
  CN('0008', '0.03 mg'),
  CN('0009', '0.04 g'),
  CN('0010', '0.05 g'),
  CN('0011', '0.06 g'),
];

// Principios activos (IPAC), los visibles en la pantalla original (la lista
// sigue mucho más abajo, ordenada alfabéticamente).
const PA = (idPrincipio, descripcion) => ({ idPrincipio, descripcion });
export const PRINCIPIOS_ACTIVOS_SEED = [
  PA('0001', 'ABATACEPT'),
  PA('0002', 'ABCIXIMAB'),
  PA('0003', 'ABIRATERONA'),
  PA('0004', 'ACETATO DE ALUMINIO'),
  PA('0005', 'ACETAZOLAMIDA'),
  PA('0006', 'ACETILCISTEINA'),
  PA('0007', 'ACETILSALICILICO ACIDO'),
  PA('0008', 'ACICLOVIR'),
  PA('0009', 'ACIDO ASCORBICO (VIT C)'),
  PA('0010', 'ACIDO TIOCTICO'),
  PA('0011', 'ADALIMUMAB'),
  PA('0012', 'ADENOSINA'),
  PA('0013', 'AGUA ESTERIL'),
  PA('0014', 'ALBENDAZOL'),
];

// Unidades de medida (IUNI), las visibles en la pantalla original (la lista
// sigue más abajo). Su columna de tipo de artículo quedaba cortada y vacía.
const UN = (unidad, descripcion, tipoArticulo = '') => ({ unidad, descripcion, tipoArticulo });
export const UNIDADES_MEDIDA_SEED = [
  UN('00001', '%'),
  UN('00002', '% (V/V)'),
  UN('00003', '% (W/V)'),
  UN('00004', '% (W/W)'),
  UN('00005', '%P/P'),
  UN('00006', 'AgU'),
  UN('00007', 'b'),
  UN('00008', 'billion CFU'),
  UN('00009', 'billion organisms'),
  UN('00010', 'CCID10'),
  UN('00011', 'CCID50/dose'),
  UN('00012', 'ELISA unit'),
  UN('00013', 'ELISA unit/dose'),
  UN('00014', 'g'),
];

// Sin períodos de ejemplo: así está la pantalla original.
export const PERIODOS_SEED = [];

const CC = (codigo, nombre) => ({
  codigo, nombre, tipo: 'Detalle', ciudad: '23001',
});
export const CENTROS_COSTO_SEED = [
  CC('01', 'CONSULTA EXTERNA T1'),
  CC('02', 'QUIMIOTERAPIA'),
  CC('03', 'RADIOTERAPIA'),
  CC('04', 'BRAQUITERAPIA'),
  CC('05', 'LABORATORIO CLINICO'),
  CC('06', 'SERVICIO FARMACEUTICO T1'),
  CC('07', 'URGENCIAS'),
  CC('08', 'IMAGENOLOGIA'),
  CC('09', 'HOSPITALIZACION PISO 2 T1'),
  CC('10', 'INVESTIGACION'),
  CC('112403', 'SALUD OCUPACIONAL'),
  CC('12', 'CARDIOLOGIA'),
  CC('131600', 'SALA DORADA'),
  CC('14', 'HEMODINAMIA'),
  CC('15', 'UCI ADULTO INTENSIVO PISO 4 T1'),
  CC('16', 'CIRUGIA'),
];

// contable / prestacion / bodegaDia: 1 o 0, como en el sistema anterior.
const AF = (id, nombre, grupo, contable, prestacion, bodegaDia = 0) => ({
  id, nombre, grupo, contable, prestacion, bodegaDia,
});
export const AREAS_FUNCIONALES_SEED = [
  AF('01', 'CONSULTA EXTERNA', '10', 1, 1),
  AF('02', 'QUIMIOTERAPIA', '02', 1, 0),
  AF('03', 'RADIOTERAPIA', '03', 1, 0),
  AF('04', 'BRAQUITERAPIA', '25', 1, 1),
  AF('05', 'LABORATORIO CLINICO', '25', 1, 1),
  AF('06', 'SERVICIO FARMACEUTICO T1', '35', 1, 0),
  AF('07', 'URGENCIAS', '05', 1, 0),
  AF('08', 'IMÁGENES DIAGNÓSTICAS', '25', 1, 1),
  AF('09', 'HOSPITALIZACION PISO 2 T1', '15', 1, 0),
  AF('10', 'INVESTIGACION', '25', 1, 0),
  AF('11', 'GESTIÓN DE ENSEÑANZA', '25', 1, 0),
  AF('12', 'CARDIOLOGIA', '25', 1, 1),
  AF('14', 'HEMODINAMIA', '25', 1, 0),
  AF('15', 'UCI ADULTO INTENSIVO PISO 4 T1', '16', 1, 0),
  AF('16', 'CIRUGIA', '20', 1, 1),
  AF('18', 'AMBULANCIA', '25', 1, 0),
  AF('210101', 'GERENCIA', '80', 1, 0),
  AF('210201', 'SUB GERENCIA', '80', 1, 0),
  AF('210301', 'JUNTA DIRECTIVA', '80', 1, 0),
  AF('210302', 'REVISORÍA FISCAL', '80', 1, 0),
  AF('210303', 'GESTION CONTABLE -CONTABILIDAD', '80', 1, 0),
  AF('210304', 'JURÍDICA', '80', 1, 0),
];
