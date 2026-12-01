// Lógica pura de la ficha "Datos propietario" (Configuración → Sistemas). Sin React.

// Campos que el usuario puede cambiar; nit, razón social y ciudad son de solo lectura.
export const CAMPOS_EDITABLES = ['direccion', 'telefonos', 'idSgsss', 'ubicaLogo', 'idTercero'];
const REQUERIDOS = ['direccion', 'telefonos', 'idSgsss'];

const vacio = (v) => v === undefined || v === null || String(v).trim() === '';

// { campo: mensaje } con los errores de `datos` ({} si todo está bien).
export function validarDatosPropietario(datos) {
  const errores = {};
  REQUERIDOS.forEach((k) => {
    if (vacio(datos[k])) errores[k] = 'Campo obligatorio';
  });
  if (!errores.telefonos && !/^[0-9+()\-\s]{7,}$/.test(datos.telefonos.trim())) {
    errores.telefonos = 'Solo números, espacios, + ( ) y guion (mín. 7 caracteres)';
  }
  if (!errores.idSgsss && !/^[0-9]+$/.test(datos.idSgsss.trim())) {
    errores.idSgsss = 'Solo números';
  }
  return errores;
}

// true si algún campo editable difiere (ignora espacios en los extremos).
export function hayCambios(a, b) {
  return CAMPOS_EDITABLES.some((k) => String(a[k] ?? '').trim() !== String(b[k] ?? '').trim());
}
