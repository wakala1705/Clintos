// Lógica pura de "Conf. servicio en varios planes" (sin React): para cada plan
// elegido agrega la cobertura del servicio en cada área funcional elegida, salvo
// que ese plan ya la tenga (misma área + mismo servicio).

/**
 * @param {{ planes: any[], idsPlanes: string[], idsAreas: string[], idServicio: string, descripcion?: string }} p
 * @returns {{ cambios: { original: any, nuevo: any }[], creadas: number, existentes: number }}
 */
export function generarCoberturas({
  planes, idsPlanes, idsAreas, idServicio, descripcion = '',
}) {
  let creadas = 0;
  let existentes = 0;
  const cambios = [];
  planes.filter((p) => idsPlanes.includes(p.idPlan)).forEach((plan) => {
    const coberturas = [...(plan.coberturas ?? [])];
    let item = coberturas.reduce((max, c) => Math.max(max, c.item), 0);
    idsAreas.forEach((idAreaFuncional) => {
      if (coberturas.some((c) => c.idAreaFuncional === idAreaFuncional && c.idServicio === idServicio)) {
        existentes += 1;
        return;
      }
      item += 1;
      creadas += 1;
      coberturas.push({
        item, idAreaFuncional, idServicio, descripcion: descripcion || `Servicio ${idServicio}`, idTerceroCa: '', reqAutor: 'No',
      });
    });
    if (coberturas.length !== (plan.coberturas ?? []).length) cambios.push({ original: plan, nuevo: { ...plan, coberturas } });
  });
  return { cambios, creadas, existentes };
}
