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
