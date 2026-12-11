// @ts-check
// El buscador único de pacientes del proyecto (.ps-modal, ver NuevaCitaFlow)
// entrega registros con la forma de Lista de Pacientes (`eps`, `telefono`, sin
// `id`). El Multiagendamiento trabaja con otra (`id`, `tipoDoc`, `aseguradora`,
// `celular`): este adaptador es el único punto de traducción.

/**
 * @param {{ nombre?: string, documento?: string, sexo?: string, edad?: number|string, ciudad?: string,
 *   telefono?: string, eps?: string, estado?: string }} p Paciente tal como lo entrega el buscador.
 */
export function pacienteDeBuscador(p) {
  const documento = String(p.documento ?? '');
  return {
    // El buscador no trae id: el documento es único, así que sirve de clave estable.
    id: `doc-${documento.replace(/[.\s-]/g, '')}`,
    tipoDoc: 'CC',
    documento,
    nombre: p.nombre ?? '',
    sexo: p.sexo ?? '',
    edad: typeof p.edad === 'number' ? p.edad : Number(p.edad) || 0,
    aseguradora: p.eps ?? '',
    ciudad: p.ciudad ?? '',
    celular: p.telefono && p.telefono !== '—' ? p.telefono : '',
    estado: p.estado ?? 'activo',
  };
}
