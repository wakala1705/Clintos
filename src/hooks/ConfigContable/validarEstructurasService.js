// Única puerta de la UI a la verificación de estructuras. Hoy es simulada (no hay
// backend): cada tabla se da por correcta tras una pausa corta. Para conectar el
// servidor basta reimplementar `verificarTabla` y devolver { ok:false, mensaje }
// cuando haya diferencias.
export const RETARDO_MS = 60;

/** @returns {Promise<{ ok: boolean, mensaje?: string }>} */
export async function verificarTabla(nombre, modo) {
  await new Promise((resolve) => { setTimeout(resolve, RETARDO_MS); });
  return { ok: true };
}
