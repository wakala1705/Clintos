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

// Contadores generales del sistema, los de la pantalla original (tabla de
// consecutivos por prefijo). Compañía/sede/bodega vacías = contador global.
// Serie '0' solo donde la pantalla original la mostraba; límite 0 = sin límite.
const CON = (sede, prefijo, consecutivo, serie = '') => ({
  compania: '02', sede, bodega: '', prefijo, consecutivo, serie, limite: 0,
});
export const CONTADORES_SEED = [
  CON('', '@CONSENT', 3),
  CON('', '@DOCTEMP', 3),
  CON('', '@HAD', 1),
  CON('', '@HC', 4),
  CON('', '@HPRE', 9),
  CON('', '@LOG', 9),
  CON('01', '@HADM', 4, '0'),
  CON('01', '@HC', 1),
  CON('01', '@ITRA', 1, '0'),
  CON('01', '@LOT', 1, '0'),
  CON('01', '@MOV', 1, '0'),
  CON('02', '@HPRE', 20, '0'),
];

// Variables del sistema, las visibles en la pantalla original (la lista seguía
// con scroll). Dato siempre es texto, como allí.
const VAR = (idVariable, descripcion, dato) => ({ idVariable, descripcion, dato });
export const VARIABLES_SISTEMA_SEED = [
  VAR('4345454RTRTR', 'Ruta al folder de facturas', 'E:\\SQLSERVER\\'),
  VAR('@AFUQUIMIOTERAPIA', 'Área Funcional de Quimioterapia', '02'),
  VAR('@cexterna_def', 'Causa Externa por defecto para registros de H. Clínica', '13'),
  VAR('@CEXTQUIMIO', 'Causa externa Quimioterapia', '13'),
  VAR('@CONSBDUA', 'Realizar automatica al portal de BDUA desde Clintos Web: Valores: 0->SI, 1->NO', '0'),
  VAR('@DESTQUIMIO', 'Destino para Quimioterapia', '4'),
  VAR('@especialidadQuimio', 'Especialidad Médico de Quimioterapia', '058'),
  VAR('@filtrarDxPYP', 'Indica si se deben filtrar los Dx de Programas Especiales PyP', '0'),
  VAR('@finalidad_def', 'Finalidad por defecto para registros de H. Clínica', '10'),
  VAR('@GenerarHcaTriage', 'Generar registro en hca de Triage', '1'),
  VAR('@idsededef', 'Sede predefinida', '02'),
  VAR('@idservicioQuimio', 'ID Servicio de Quimioterapia', '992509C'),
];

// Variables por tabla, las de la tabla SED (Sedes) de la pantalla original. Los
// ids/descripciones cortados a la derecha allí se completaron por lógica
// (…Terceros, …DEPOSITO, …DOCUMENTO). Solo se conoce la tabla SED.
export const TABLAS_VARIABLES = [{ codigo: 'SED', nombre: 'Sedes' }];
const VT = (idVariable, descripcion) => ({
  idTabla: 'SED', idVariable, descripcion, tipoVariable: 'Alfanumerica', indicadorVigencia: 0, observacion: '',
});
export const VARIABLES_TABLAS_SEED = [
  VT('IDCJDEPCLIATER', 'Concepto de Caja Depositos de Clientes a Terceros'),
  VT('IDCJFPACHEQUE', 'Forma de Pago Cheque'),
  VT('IDCJFPAEFECTIVO', 'Forma de Pago Efectivo'),
  VT('IDCJLEGDEPOSITO', 'Concepto de Caja Legalizacion Depositos'),
  VT('IDCJPAGOCXC', 'Concepto de Caja Recaudos de Facturas'),
  VT('IDCJPLANCREDITO', 'Plan para Creditos en Caja'),
  VT('IDCJRECAUDOS', 'Concepto de Caja Recaudos de Terceros'),
  VT('IDCJTECONSIGNACION', 'Egreso en Caja por Consignacion'),
  VT('IDCJTECXP', 'Egreso en Caja por CXP'),
  VT('IDCJTEDEVOLDEPOSITO', 'Egreso en Caja por Devolución de Deposito'),
  VT('IDCJTEDEVOLDOCUMENTO', 'Egreso en Caja por Devolucion de Documentos'),
  VT('IDCJTEDEVSALDOS', 'Egreso en Caja por Devolución de Saldos'),
];

// Tabla genérica, las filas ACRONIMO/ACRONIMO de la pantalla original. Las
// descripciones cortadas a la derecha allí se completaron por lógica
// (oxígeno, percutánea). Solo se conoce la tabla ACRONIMO.
const TG = (codigo, descripcion) => ({
  tabla: 'ACRONIMO', campo: 'ACRONIMO', codigo, descripcion, valor1: 0, dato1: '', dato2: '',
});
export const TABLA_GENERICA_SEED = [
  TG('%SAT-02', 'Porcentaje de saturación arterial de oxígeno'),
  TG('A.C.T.P.', 'Angioplastia coronaria transluminal percutánea'),
  TG('A.C.V.', 'Accidente cerebro vascular'),
  TG('A.M.O.', 'Aspirado de médula ósea'),
  TG('ABR', 'Abril'),
  TG('Ac', 'Avisar cambios'),
  TG('ACD', 'Arteria coronaria derecha'),
  TG('ACT', 'Tiempo activado de coagulacion'),
  TG('ACTP', 'Angioplastia coronaria tras luminal percutánea'),
  TG('Acv', 'Accidente cerebrovascular'),
  TG('ACX', 'Arteria circunfleja'),
  TG('AD', 'Administrativa'),
  TG('ADA', 'Arteria descendente anterior'),
];

// Noticias (NOTI), la única fila de la pantalla original. El texto de la noticia
// estaba cortado a la derecha allí: se dejó lo visible.
export const NOTICIAS_SEED = [
  {
    idNoticia: '00000001', fecha: '2008-01-08', activo: 0, noticia: 'RECUERDE:Bunos dias', sistema: 'AGILIS', modulo: '',
  },
];

// Catálogo de mensajes, el de la pantalla original. Allí el texto era RTF; acá
// es texto plano. Su primera fila no tenía id (dato huérfano): no se incluyó.
export const MENSAJES_SEED = [
  { idMensaje: 'hola', texto: 'hola' },
];

// Reportes AG (USRAG). La pantalla original estaba vacía: sin filas de ejemplo.
export const REPORTES_AG_SEED = [];

// Defaults por tabla/campo. La pantalla original estaba vacía: sin filas de ejemplo.
export const DEFAULTS_SEED = [];

// Ficha de datos del propietario (una sola, no es una lista), la de la pantalla
// original. Nit, razón social y ciudad son de solo lectura allí.
export const DATOS_PROPIETARIO_SEED = {
  nit: '812007194',
  razonSocial: 'Oncomedica S.A.S.',
  direccion: 'CR 6ª # 72-34 ED. IMAT',
  telefonos: '604786233',
  ciudad: 'Montería - Córdoba',
  idSgsss: '230010094901',
  ubicaLogo: 'C:\\Oncomedica8\\Logo.jpg',
  idTercero: '',
};

// Objetos SQL (catálogo de objetos de la base de datos): las 7 tablas visibles
// de la pantalla original y, de AAUT (la seleccionada allí), sus columnas.
// Descripciones vacías, como allí; de los demás objetos no se conocen columnas.
const OBJ = (objeto, columnas = []) => ({
  objeto, descripcion: '', tipo: 'TABLA', columnas: columnas.map((columna) => ({ columna, descripcion: '' })),
});
// Registro de licencia, el de la pantalla original: tres campos (1, 2 y 3) que
// allí tenían el mismo valor.
const CLAVE_LICENCIA = '9B2D7A061B61EE255CEEC5740DE1A5D2';
export const LICENCIA_SEED = { clave1: CLAVE_LICENCIA, clave2: CLAVE_LICENCIA, clave3: CLAVE_LICENCIA };

// Autorizaciones del catálogo de "Correcciones y estados", las de la pantalla
// original (las visibles; seguía con scroll y más columnas a la derecha). Los
// nombres quedaron cortados allí al ancho de la columna y se dejaron así.
// `permiteMasImpresiones`: lo activa la corrección "Permitir imprimir más autorizaciones".
const AUT = (consecutivo, noAutorizacion, idAfiliado, nombreAfiliado, fecha) => ({
  consecutivo, noAutorizacion, idAfiliado, nombreAfiliado, fecha, valorTotal: 0, valorCopago: 0, permiteMasImpresiones: false,
});
export const AUTORIZACIONES_SEED = [
  AUT('0200000013', '0200000001', '', '', '2022-08-26'),
  AUT('0200000014', '0200000002', '', '', '2022-09-01'),
  AUT('0200000017', '0200000003', '34984530', 'BLACKWOOD ABERCROMBIE ISIDORE P', '2022-09-01'),
  AUT('0200000053', '0200000004', '4326749', 'DAVENPORT ABERCROMBIE JULIUS NE', '2022-09-06'),
  AUT('0200000075', '0200000005', '', '', '2022-09-06'),
  AUT('0200000092', '0200000006', '78294609', 'CHAMBERLAIN ABERCROMBIE THELONI', '2022-09-23'),
  AUT('0200000112', '0200000007', '1063167913', 'DUNSTAN ABERCROMBIE OTTILIE THAY', '2022-10-18'),
  AUT('0200000126', '0200000008', '1073811670', 'DUNSTAN ABERCROMBIE OPHELIA BLA', '2022-11-04'),
  AUT('0200000135', '0200000009', '1137977539', 'BEAUREGARD ABERCROMBIE KERENSA', '2022-11-10'),
  AUT('0200000136', '0200000010', '1137977539', 'BEAUREGARD ABERCROMBIE KERENSA', '2022-11-10'),
  AUT('0200000137', '0200000011', '1137977539', 'BEAUREGARD ABERCROMBIE KERENSA', '2022-11-10'),
  AUT('0200000148', '0200000012', '1102823337', 'DILLINGHAM ABERCROMBIE DORIAN ZE', '2022-11-20'),
];

// Grupos de usuarios (Seguridad), los visibles de la pantalla original, y los
// permisos del grupo seleccionado allí (ADAM). La lista de permisos seguía con
// scroll; de los demás grupos no se conocen. `item`: número de orden del permiso.
const PERM = (item, procedimiento, control) => ({
  item, procedimiento, control, permiso: 'Concedido',
});
export const GRUPOS_USUARIOS_SEED = [
  {
    grupo: 'ADAM',
    nombre: 'ADMISIONES AMBULATORIAS',
    permisos: [
      PERM(1, 'Admision', 'FacturacionMismoNro'),
      PERM(2, 'Afiliaciones', 'AfiliacionesGenCarnets'),
      PERM(3, 'Afiliaciones', 'HistoricoGenBDAfiliados'),
      PERM(4, 'AFI_CE:Ficha', 'AFI:CIUDAD'),
      PERM(5, 'AFI_CE:Ficha', 'AFI:CIUDADDOC'),
      PERM(6, 'AFI_CE:Ficha', 'AFI:EMAIL'),
      PERM(7, 'AFI_CE:Ficha', 'AFI:ESTADO_CIVIL'),
      PERM(8, 'AFI_CE:Ficha', 'AFI:FNACIMIENTO_DATE'),
    ],
  },
  { grupo: 'ADHO', nombre: 'ADMISIONES HOSPITALARIAS', permisos: [] },
  { grupo: 'AENF', nombre: 'AUXILIARES DE ENFERMERIA', permisos: [] },
  { grupo: 'AUDI', nombre: 'AUDITORIA', permisos: [] },
  { grupo: 'AUDIN', nombre: 'AUDITORIA INTERNA', permisos: [] },
  { grupo: 'AUDM', nombre: 'AUDITORES MEDICOS', permisos: [] },
  { grupo: 'CART', nombre: 'CARTERA', permisos: [] },
];

// Procedimientos y sus controles (Seguridad), los visibles de la pantalla
// original: 5 procedimientos y los controles de cada uno (de los dos últimos la
// lista seguía con scroll). El tipo de control es un código de 1 letra del sistema
// anterior (B, E, L, R, S, T): se dejó tal cual, sin significado inventado.
const CTRL = (control, tipo) => ({ control, tipo });
// Log de seguridad (SLOG): una fila por cambio; varias filas comparten
// `idTransaccion` cuando se grabaron juntas. La pantalla original no mostró
// datos, así que estos son de ejemplo.
const LOG = (idTransaccion, item, fecha, campo, tabla, operacion, usuario, nombreUsuario, valorAnterior, valorNuevo) => (
  { idTransaccion, item, fecha, campo, tabla, operacion, usuario, nombreUsuario, valorAnterior, valorNuevo }
);
export const LOG_SEGURIDAD_SEED = [
  LOG('000412', 1, '2026-11-03T08:12', 'Estado', 'Usuarios', 'Modificar', 'ADMIN', 'ADMINISTRADOR DEL SISTEMA', 'Activo', 'Inactivo'),
  LOG('000412', 2, '2026-11-03T08:12', 'Grupo', 'Usuarios', 'Modificar', 'ADMIN', 'ADMINISTRADOR DEL SISTEMA', 'MEDI', 'GEDO'),
  LOG('000413', 1, '2026-11-03T09:40', 'Usuario', 'Usuarios', 'Insertar', 'ADMIN', 'ADMINISTRADOR DEL SISTEMA', '', 'AAGAMEZL'),
  LOG('000413', 2, '2026-11-03T09:40', 'Nombre', 'Usuarios', 'Insertar', 'ADMIN', 'ADMINISTRADOR DEL SISTEMA', '', 'ADRIANA MARCELA AGAMEZ LOPEZ'),
  LOG('000413', 3, '2026-11-03T09:40', 'Grupo', 'Usuarios', 'Insertar', 'ADMIN', 'ADMINISTRADOR DEL SISTEMA', '', 'GEDO'),
  LOG('000427', 1, '2026-11-05T14:05', 'Permiso', 'Grupos', 'Insertar', 'JPEREZ', 'JUAN CARLOS PEREZ', '', 'Admision / FacturacionMismoNro'),
  LOG('000431', 1, '2026-11-06T10:22', 'Estado', 'Solicitudes de acceso', 'Modificar', 'MROJAS', 'MARIA FERNANDA ROJAS', 'Denegado', 'Concedido'),
  LOG('000438', 1, '2026-11-10T16:48', 'Descripción', 'Procedimientos', 'Modificar', 'ADMIN', 'ADMINISTRADOR DEL SISTEMA', 'Admisión de pacientes', 'Admisión'),
  LOG('000445', 1, '2026-11-12T07:55', 'Control', 'Procedimientos', 'Borrar', 'JPEREZ', 'JUAN CARLOS PEREZ', 'Cancel', ''),
  LOG('000451', 1, '2026-11-18T11:30', 'Estado', 'Usuarios', 'Modificar', 'MROJAS', 'MARIA FERNANDA ROJAS', 'Inactivo', 'Activo'),
  LOG('000451', 2, '2026-11-18T11:30', 'Sede', 'Usuarios', 'Modificar', 'MROJAS', 'MARIA FERNANDA ROJAS', 'SEDE NORTE', 'SEDE CENTRAL'),
  LOG('000460', 1, '2026-11-25T15:10', 'Tipo', 'Seguridad por tabla', 'Insertar', 'ADMIN', 'ADMINISTRADOR DEL SISTEMA', '', 'ITAR'),
];

// La pantalla original no tenía impresoras registradas.
export const IMPRESORAS_SEED = [];
export const ASIGNACION_IMPRESORAS_SEED = [];

// Ubicación de equipos: las filas visibles en la pantalla original (la lista
// seguía con scroll). Sub centro de costo y código de caja vacíos salvo ARIA8.
const UBI = (nombreComputador, idAreaFuncional, centroCosto, tipoManejoBodega, bodega, esCaja = 0, codCaja = '') => ({
  compania: '02', nombreComputador, idAreaFuncional, centroCosto, subCentroCosto: '',
  esCaja, codCaja, tipoManejoBodega, manejaBodega: 0, bodega,
});
export const UBICACIONES_FISICAS_SEED = [
  UBI('07f83cc52111', '07', '07', 'E', '01'),
  UBI('4CE95233FS', '05', '05', 'A', '01'),
  UBI('9dd3a5e2dac4', '', '', '', ''),
  UBI('ADMIN', '07', '07', 'E', '01'),
  UBI('ADMINIMAT-HP', '211207', '211207', 'E', '01'),
  UBI('ARIA2', '03', '03', 'E', '01'),
  UBI('ARIA4', '01', '03', 'E', '01'),
  UBI('ARIA7', '03', '03', 'E', '01'),
  UBI('ARIA8', '03', '03', 'E', '01', 1, 'NA'),
  UBI('ARIATREATWS', '03', '03', 'E', '01'),
  UBI('ASISTENCIALQA', '01', '01', 'E', '01'),
];

export const TIPOS_SEGURIDAD_SEED = [
  { tipo: 'ITAR', descripcion: '' },
];

export const PROCEDIMIENTOS_SEED = [
  { idProcedimiento: 'Acercade', descripcion: 'ASISTENCIAL', controles: [CTRL('Close', 'B'), CTRL('Ok', 'B')] },
  { idProcedimiento: 'Admision', descripcion: 'Ingreso de admisiones', controles: [CTRL('Facturacion', 'R'), CTRL('FacturacionMismoNro', 'R')] },
  {
    idProcedimiento: 'AEC:Elegir',
    descripcion: 'CONFIGURACION',
    controles: [
      CTRL('AEC:DESCRIPCION', 'E'), CTRL('AEC:IDACTIVIDAD', 'E'), CTRL('Browse:1', 'L'), CTRL('Close', 'B'),
      CTRL('CurrentTab', 'S'), CTRL('Select', 'B'), CTRL('Tab:2', 'T'), CTRL('Tab:3', 'T'),
    ],
  },
  {
    idProcedimiento: 'Afi:Elegir',
    descripcion: 'ASISTENCIAL',
    controles: [
      CTRL('2:Elegir', 'B'), CTRL('AFI:IDAFILIADO', 'E'), CTRL('ApellidosNombres', 'T'), CTRL('Browse:1', 'L'),
      CTRL('BuscaNombre', 'B'), CTRL('Close', 'B'), CTRL('CurrentTab', 'S'), CTRL('Loc:PApellido', 'E'), CTRL('Loc:PNombre', 'E'),
    ],
  },
  {
    idProcedimiento: 'AFIES:Form',
    descripcion: 'Consulta Externa',
    controles: [
      CTRL('AFIES:CURSO', 'E'), CTRL('AFIES:FECHACERT_DATE', 'S'), CTRL('AFIES:FECHAVENCE_DATE', 'S'), CTRL('AFIES:IDAFILIADO', 'E'),
      CTRL('AFIES:INSTITUCION', 'E'), CTRL('CalFCertificado', 'B'), CTRL('CalFVencimiento', 'B'), CTRL('Cancel', 'B'), CTRL('CurrentTab', 'S'),
    ],
  },
];

// Usuarios (Seguridad), los visibles de la pantalla original (la lista seguía con
// scroll). Todos creados el 1.01.2025 y sin último acceso, como allí. `sedes`:
// sedes asignadas (solo se conocen las del usuario AAGAMEZL); `accesosDatos`:
// "Acceso x datos" (vacío allí). El usuario de AALTAMIRANDA estaba cortado.
const USU = (usuario, nombre, grupo, tipo, idMedico) => ({
  compania: '02', usuario, nombre, grupo, tipo, idMedico, fechaCreacion: '2025-01-01', ultimoAccesoFecha: '', ultimoAccesoHora: '', estado: 'Activo', sedes: [], accesosDatos: [],
});
export const USUARIOS_SEED = [
  USU('AACEVEDOL', 'ANDRES ALFONSO ACEVEDO LOPEZ', 'MEDI', 'M', '1067962563'),
  { ...USU('AAGAMEZL', 'ADRIANA MARCELA AGAMEZ LOPEZ', 'GEDO', 'I', '1003403660'), sedes: [{ idSede: '02', nombreSede: 'SEDE NORTE', estado: 'Activo' }] },
  USU('AALCALAH', 'ALBEIRO ALBERTO ALCALA HERNANDEZ', 'RADI', 'I', '10772397'),
  USU('AALTAMIRANDA', 'ANNY MARCELA ALTAMIRANDA PEREZ', 'QUIM', 'M', '1049621975'),
  USU('AALVARADOP', 'ADRIANA ALVARADO PEREZ', 'AENF', 'I', '1067883877'),
  USU('AALVAREZ', 'AURA MARIA ALVAREZ ALEMAN', 'AUDM', 'M', '50929563'),
  USU('AALVAREZA', 'ALBA AMELIA ALVAREZ ARROYO', 'ENFE', 'I', '30583506'),
  USU('AALVAREZG', 'ADRIAN ALVAREZ GUERRA', 'ENFE', 'I', '1233342138'),
  USU('AALVAREZM', 'ALVARO ALVAREZ MUÑOZ', 'RADI', 'I', '1067861580'),
  USU('AALVAREZMA', 'ANGIE PAOLA ALVAREZ MANTILLA', 'AENF', 'I', '1067949802'),
  USU('AALVAREZT', 'ADRIANA DEL CARMEN ALVAREZ TOSCANO', 'RADI', 'I', '1067847753'),
  USU('AALVAREZZ', 'ANA MARIA ALVAREZ ALVAREZ', 'AENF', 'I', '1100307217'),
  USU('AANAYAD', 'ANGIE LORENA ANAYA DEAN', 'ADHO', 'I', '1067944611'),
  USU('AANGELC', 'ANDRES ESTEBAN ANGEL CASTAÑO', 'AUDI', 'I', '4514486'),
  USU('AANGULOA', 'ANGIE AZUCENA ANGULO ACOSTA', 'MEDI', 'M', '1104417691'),
];

// Solicitudes de acceso (SSAC, Seguridad), las filas visibles de la pantalla
// original. Las fechas allí venían como "D.MM.AAAA" y las horas en 12 h (3:43PM);
// acá van en ISO y HH:mm. La "Última solicitud" tenía también una hora, cortada
// a la derecha: no se incluyó. Los nombres cortados allí se dejaron así.
const iso = (dmy) => (dmy ? dmy.split('.').reverse().map((p, i) => (i === 0 ? p : p.padStart(2, '0'))).join('-') : '');
const SOL = (procedimiento, control, descripcion, visualizacion, grupo, usuario, nombreUsuario, solicitudes, primeraFecha, primeraHora, ultimaFecha) => ({
  procedimiento, control, descripcion, visualizacion, grupo, usuario, nombreUsuario, solicitudes,
  primeraFecha: iso(primeraFecha), primeraHora, ultimaFecha: iso(ultimaFecha),
});
const AUTH = 'AUTHC:Ficha';
const DATE = 'AUT:FECHA_DATE';
const TIME = 'AUT:FECHA_TIME';
export const SOLICITUDES_ACCESO_SEED = [
  SOL(AUTH, DATE, 'd6.', 'Disable', 'CITASTEL', 'GALDANAH', '', 1, '18.12.2018', '15:43', '18.12.2018'),
  SOL(AUTH, TIME, 't1', 'Enable', 'CITASTEL', 'GALDANAH', '', 1, '18.12.2018', '15:43', '18.12.2018'),
  SOL(AUTH, DATE, 'd6.', 'Disable', 'CITASTEL', 'JGUZMAN', '', 5, '26.06.2018', '07:09', '28.08.2018'),
  SOL(AUTH, TIME, 't1', 'Enable', 'CITASTEL', 'JGUZMAN', '', 6, '28.06.2018', '14:28', '6.02.2019'),
  SOL(AUTH, DATE, 'd6.', 'Disable', 'CITASTEL', 'LDURANGO', '', 1, '9.03.2019', '10:56', '9.03.2019'),
  SOL(AUTH, TIME, 't1', 'Enable', 'CITASTEL', 'LDURANGO', '', 1, '9.03.2019', '10:56', '9.03.2019'),
  SOL(AUTH, TIME, 't1', 'Enable', 'CITASTEL', 'VBERROCAL', '', 1, '29.04.2019', '11:15', '29.04.2019'),
  ...['BrwCitas', 'BrwCitas_AA', 'BrwCitas_FI', 'BrwCitas_OK'].map((p) => SOL(p, 'Insert:2', '&Nuevo', 'Enable', 'CITASTEL', 'NPADILLA', '', 0, '', '', '11.12.2017')),
  ...['BrwCitas', 'BrwCitas_AA', 'BrwCitas_FI', 'BrwCitas_OK'].map((p) => SOL(p, 'Insert:2', '&Nuevo', 'Hide', 'CITASTEL', 'SLEON', '', 0, '', '', '4.04.2017')),
  SOL('Brw:Afi_Hos_Elegir', 'Change:2', '&Editar', 'Enable', 'COIN', 'INVESTIGA', 'RONALD DAVID SOTO FLOREZ', 0, '', '', '4.02.2025'),
  SOL('MenuKCentral', 'AyudasDx', 'Ayudas Dx', 'Enable', 'COIN', 'RSOTOF', '', 0, '', '', '23.01.2025'),
  SOL('MenuPpal', 'HistoriaClinica', '', 'Enable', 'CONS', 'KSOLANOR', 'KATTY LORENA SOLANO RAMIREZ', 0, '', '', '8.08.2023'),
  SOL('MenuKCentral', 'BConsultaExterna', 'Consulta Externa', 'Enable', 'CONS', 'MCAVADIAG', 'MARIA EUNICES CAVADIA GARCIA', 0, '', '', '6.02.2023'),
  SOL('MenuPpal', 'HistoriaClinica', '', 'Enable', 'CONS', 'MCAVADIAG', 'MARIA EUNICES CAVADIA GARCIA', 0, '', '', '6.02.2023'),
  // Denegadas por el grupo FACTQX (todas piden el mismo control, AUT:FECHA_TIME).
  ...[
    ['AANAYA', '', 51, '22.03.2018', '16:42', '24.04.2019'],
    ['AARANA', '', 2, '15.05.2019', '14:43', '15.05.2019'],
    ['ACANO', '', 3, '30.06.2018', '09:29', '3.09.2018'],
    ['AGALVAN', '', 2, '17.07.2018', '12:08', '3.08.2018'],
    ['AGARCIA', '', 4, '5.02.2019', '09:03', '3.04.2019'],
    ['ALOPEZZU', '', 1, '17.05.2018', '13:40', '17.05.2018'],
    ['AMEZAF', '', 2, '6.02.2019', '15:29', '7.02.2019'],
    ['ANOVOAT', '', 1, '9.02.2019', '08:18', '9.02.2019'],
    ['ASALCEDOMF', '', 1, '27.04.2019', '13:10', '27.04.2019'],
    ['AVASQUEZ', '', 12, '15.05.2018', '09:52', '8.04.2019'],
    ['BESCOBARR', 'BRAYAN ANDRES ESCOBAR RADA', 1, '15.05.2019', '15:57', '15.05.2019'],
    ['CVEGAP', '', 1, '16.03.2018', '16:38', '16.03.2019'],
    ['DMONTES', '', 8, '9.03.2018', '18:27', '24.04.2019'],
    ['DPEREZ', 'DOMINGO GUZMAN PEREZ MAZZE', 2, '3.09.2018', '16:10', '11.09.2018'],
    ['DRIVERO', '', 2, '24.09.2018', '12:30', '28.02.2019'],
    ['EORTEGAL', '', 1, '3.05.2019', '04:58', '3.05.2019'],
    ['EPEREZC', 'EVA LUZ PEREZ CONDE', 6, '4.04.2018', '15:56', '2.04.2019'],
    ['ESANCHEZ', '', 26, '26.03.2018', '14:41', '21.11.2018'],
  ].map(([usuario, nombre, n, f1, h1, f2]) => SOL(AUTH, TIME, 't1', 'Disable', 'FACTQX', usuario, nombre, n, f1, h1, f2)),
];

export const OBJETOS_SISTEMA_SEED = [
  OBJ('AAUT', [
    'FECHAVENCE', 'IDAFILIADO', 'IDCONTRATANTE', 'IDPLAN', 'NOMBRE_FUN',
    'OBSERVACIONES', 'SYS_COMPUTERNAME', 'TIPO', 'USADA', 'USUARIO',
  ]),
  OBJ('AAUTS'),
  OBJ('ACCS'),
  OBJ('ACF'),
  OBJ('ACFEBD'),
  OBJ('ACFI'),
  OBJ('ACFT'),
];

// Planes de atención (Generales → Planes). `coberturas`: servicios cubiertos por
// área funcional (ventana "Cobertura por contrato"). `tercerosCa`: terceros a
// cobrar del plan.
let cobItem = 0;
const COB = (idAreaFuncional, idServicio, descripcion, idTerceroCa, reqAutor = 'No') => {
  cobItem += 1;
  return { item: cobItem, idAreaFuncional, idServicio, descripcion, idTerceroCa, reqAutor };
};
export const PLANES_SEED = [
  {
    idPlan: 'PLN001', nombre: 'PLAN CONTRIBUTIVO GENERAL', estado: 'Activo', tipoSistema: 'Contributivo', idModeloPc: 'MD01',
    descripcion: 'Plan de beneficios para afiliados del régimen contributivo.',
    coberturas: [
      COB('01', '890201', 'CONSULTA DE PRIMERA VEZ POR MEDICINA GENERAL', '800123456', 'No'),
      COB('01', '890301', 'CONSULTA DE CONTROL POR MEDICINA GENERAL', '800123456', 'No'),
      COB('02', '992201', 'ADMINISTRACION DE QUIMIOTERAPIA', '800123456', 'Sí'),
    ],
  },
  {
    idPlan: 'PLN002', nombre: 'PLAN SUBSIDIADO', estado: 'Activo', tipoSistema: 'Subsidiado', idModeloPc: 'MD01',
    descripcion: 'Plan de beneficios para afiliados del régimen subsidiado.',
    coberturas: [COB('01', '890201', 'CONSULTA DE PRIMERA VEZ POR MEDICINA GENERAL', '900654321', 'Sí')],
  },
  {
    idPlan: 'PLN003', nombre: 'PARTICULAR', estado: 'Activo', tipoSistema: 'Particular', idModeloPc: '', descripcion: 'Pacientes que pagan directamente.', coberturas: [],
  },
  {
    idPlan: 'PLN004', nombre: 'SOAT', estado: 'Inactivo', tipoSistema: 'SOAT', idModeloPc: 'MD02', descripcion: 'Accidentes de tránsito.', coberturas: [],
  },
];

// Planes de Atención Básica (PAB): cada uno con sus tarifas y sus servicios; cada
// servicio con sus condiciones (por estado o por edad).
export const PAB_SEED = [
  {
    idPab: '01',
    descripcion: 'NO APLICA',
    estado: 'Activo',
    tarifas: [{ idTarifa: '006', descripcion: 'CUPS SOAT SMLV (ACCIDENTE DE TRANSITO)' }],
    servicios: [
      {
        idServicio: 'CT002242',
        descripcion: 'AGUJA SIN OLIVA DE 2.0 X 400MM',
        adora: 1,
        enteGu: 0,
        estado: 0,
        edad: 0,
        condiciones: [{ item: 1, tipo: 'Estado', grupoEnf: '006', edadInicial: 0, edadFinal: 0 }],
      },
    ],
  },
  {
    idPab: '02',
    descripcion: 'PROMOCION Y PREVENCION',
    estado: 'Activo',
    tarifas: [],
    servicios: [],
  },
];

// Catálogo de tarifas (Generales → Tarifas): lo consultan los selectores "Id. tarifa"
// (Planes PAB). Solo lectura por ahora.
export const TARIFAS_CATALOGO = [
  { idTarifa: '001', descripcion: 'SOAT' },
  { idTarifa: '002', descripcion: 'CUPS SOAT' },
  { idTarifa: '002F', descripcion: 'SOAT FURIPS' },
  { idTarifa: '003', descripcion: 'CUPS SOAT 2021' },
  { idTarifa: '004', descripcion: 'ISS 2001' },
  { idTarifa: '005', descripcion: 'CUPS ISS' },
  { idTarifa: '006', descripcion: 'CUPS SOAT SMLV (ACCIDENTE DE TRANSITO)' },
  { idTarifa: '007', descripcion: 'CUPS SOAT 2022' },
  { idTarifa: '008', descripcion: 'CUPS SOAT 2023' },
  { idTarifa: '009', descripcion: 'CUPS SOAT 2024' },
  { idTarifa: '010', descripcion: 'TARIFA GRUPO VIVIR SUCRE' },
];
