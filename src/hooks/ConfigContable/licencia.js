// Lógica pura de "Registro de licencia" (Configuración → Sistemas). Sin React.

export const CAMPOS_LICENCIA = ['clave1', 'clave2', 'clave3'];

const vacio = (v) => v === undefined || v === null || String(v).trim() === '';

// { campo: mensaje } con los errores de `datos` ({} si todo está bien).
export function validarLicencia(datos) {
  const errores = {};
  CAMPOS_LICENCIA.forEach((k) => {
    if (vacio(datos[k])) errores[k] = 'Campo obligatorio';
  });
  return errores;
}

// true si algún campo difiere (ignora espacios en los extremos).
export function hayCambiosLicencia(a, b) {
  return CAMPOS_LICENCIA.some((k) => String(a[k] ?? '').trim() !== String(b[k] ?? '').trim());
}
