'use client';

import { useMemo, useState } from 'react';
import './ConfigCatalogo.css';
import Button from '@/Components/Button/Button';
import DropdownMenu from '@/Components/DropdownMenu/DropdownMenu';
import FormSelect from '@/Components/FormSelect/FormSelect';
import SearchField from '@/Components/SearchField/SearchField';
import ConfigCatalogoFormModal from '../ConfigCatalogoFormModal/ConfigCatalogoFormModal';
import ConfigConfirmModal from '../ConfigConfirmModal/ConfigConfirmModal';
import ConfigCatalogoDetalle from '../ConfigCatalogoDetalle/ConfigCatalogoDetalle';
import ConfigSubpantalla from '../ConfigSubpantalla/ConfigSubpantalla';
import ConfigServicioMultiplesPlanes from '../ConfigServicioMultiplesPlanes/ConfigServicioMultiplesPlanes';
import { configContableService } from '@/hooks/ConfigContable/configContableService';
import { useCatalogo, useCatalogosRelacionados } from '@/hooks/ConfigContable/useCatalogo';
import {
  armarEncabezado, celda, normalizar, resolverCampos,
} from '@/hooks/ConfigContable/tabla';
import {
  LuArrowDown, LuArrowUp, LuArrowUpDown, LuBuilding2, LuCopy, LuDownload, LuLayers, LuListChecks, LuShieldCheck, LuLock, LuLockOpen, LuPencil, LuPlus, LuTrash2,
} from 'react-icons/lu';

// Íconos de las `acciones` y `subpantallas` de un catálogo (se piden por nombre
// desde catalogos.js, que no importa componentes).
const ICONOS_ACCION = {
  conceder: LuLockOpen, denegar: LuLock, datos: LuListChecks, sedes: LuBuilding2, cobertura: LuShieldCheck, copiar: LuCopy,
};

function exportarCsv(catalogo, columnas, filas, ctx) {
  const esc = (v) => `"${String(v).replaceAll('"', '""')}"`;
  const lineas = [
    columnas.map((c) => esc(c.grupo ? `${c.grupo} - ${c.label}` : c.label)).join(';'),
    ...filas.map((f) => columnas.map((c) => esc(celda(c, f, ctx))).join(';')),
  ];
  const blob = new Blob([`﻿${lineas.join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${catalogo.id}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}


// Pantalla estándar de un catálogo de Configuración: buscador + filtros +
// Exportar/Nuevo, tabla ordenable con menú "⋯" por fila, y modales de
// formulario y confirmación. Todo lo propio del catálogo llega por `catalogo`
// (ver @/hooks/ConfigContable/catalogos.js).
export default function ConfigCatalogo({ catalogo }) {
  const {
    filas, cargando, crear, actualizar, borrar,
  } = useCatalogo(catalogo.id);
  const relacionados = useCatalogosRelacionados(catalogo.relacionados);
  const [busqueda, setBusqueda] = useState('');
  // Un filtro con `inicial` arranca aplicado (ej. Solicitudes de acceso: Denegadas).
  const [filtros, setFiltros] = useState(() => Object.fromEntries(
    (catalogo.filtros ?? []).filter((f) => f.inicial).map((f) => [f.key, f.inicial]),
  ));
  const [orden, setOrden] = useState({ key: catalogo.ordenInicial, dir: 'asc' });
  const [formulario, setFormulario] = useState(null); // { modo, fila }
  const [borrando, setBorrando] = useState(null);
  const [confirmacion, setConfirmacion] = useState(null); // { mensaje, resolve }

  const [seleccionId, setSeleccionId] = useState(null); // maestro-detalle
  const [sub, setSub] = useState(null); // subpantalla abierta: { id, filaId }
  const [formAccion, setFormAccion] = useState(null); // `formularios` abierto: { id, fila }
  const [herramienta, setHerramienta] = useState(null); // id de la `herramienta` abierta
  const formDef = formAccion ? catalogo.formularios?.find((f) => f.id === formAccion.id) : null;
  const { columnas, detalle } = catalogo;
  const { fila1 } = armarEncabezado(columnas);
  const idDe = (fila) => configContableService.idDe(catalogo.id, fila);
  // La fila de la subpantalla se relee de `filas` para ver los cambios al instante.
  const subDef = sub ? catalogo.subpantallas?.find((s) => s.id === sub.id) : null;
  const subFila = sub ? filas.find((f) => idDe(f) === sub.filaId) : null;

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim());
    const lista = filas.filter((f) => {
      // `valor(fila)` en un filtro: se filtra por un dato derivado, no por un campo de la fila.
      const coincideFiltros = Object.entries(filtros).every(([k, v]) => {
        if (!v) return true;
        const def = catalogo.filtros?.find((x) => x.key === k);
        return String(def?.valor ? def.valor(f) : f[k]) === v;
      });
      if (!coincideFiltros) return false;
      return !q || columnas.some((c) => normalizar(celda(c, f, { filas, relacionados })).includes(q));
    });
    const col = columnas.find((c) => c.key === orden.key);
    const signo = orden.dir === 'asc' ? 1 : -1;
    return [...lista].sort((a, b) => signo * String(celda(col, a, { filas, relacionados })).localeCompare(String(celda(col, b, { filas, relacionados })), 'es', { numeric: true }));
  }, [filas, relacionados, busqueda, filtros, orden, columnas, catalogo.filtros]);

  const hayFiltros = busqueda.trim() !== '' || Object.values(filtros).some(Boolean);
  // Maestro-detalle: el registro seleccionado (o el primero visible, como en
  // el sistema anterior) es el que muestra su detalle debajo.
  const seleccionada = detalle ? (visibles.find((f) => idDe(f) === seleccionId) ?? visibles[0] ?? null) : null;

  function ordenarPor(key) {
    setOrden((o) => (o.key === key ? { key, dir: o.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));
  }

  function pedirConfirmacion(mensaje) {
    return new Promise((resolve) => setConfirmacion({ mensaje, resolve }));
  }

  async function guardar(valoresForm) {
    const original = formulario?.fila;
    // `completar`: campos que se derivan de los otros y no se piden en el
    // formulario (ej. la clase de un grupo sale de su subclase).
    const valores = catalogo.completar?.(valoresForm, { filas, relacionados }) ?? valoresForm;
    const mensaje = catalogo.confirmarGuardado?.(original, valores);
    if (mensaje && !(await pedirConfirmacion(mensaje))) return false;
    if (formulario?.modo === 'crear') await crear(valores);
    else await actualizar(original, valores);
    return true;
  }

  async function confirmarBorrado() {
    const fila = borrando;
    setBorrando(null);
    await borrar(fila);
  }

  function resolverConfirmacion(ok) {
    confirmacion.resolve(ok);
    setConfirmacion(null);
  }

  function iconoOrden(key) {
    if (orden.key !== key) return LuArrowUpDown;
    return orden.dir === 'asc' ? LuArrowUp : LuArrowDown;
  }

  function ariaSort(key) {
    if (orden.key !== key) return 'none';
    return orden.dir === 'asc' ? 'ascending' : 'descending';
  }

  function th(col, extra = {}) {
    const Icon = iconoOrden(col.key);
    return (
      <th
        key={col.key}
        scope="col"
        aria-sort={ariaSort(col.key)}
        className={`${col.align === 'right' ? 'cfg-num' : ''}${col.grupo ? ' cfg-th-sub' : ''}`}
        {...extra}
      >
        <button type="button" className="cfg-th-btn" onClick={() => ordenarPor(col.key)}>
          {col.label}
          <Icon className="cfg-th-icon" aria-hidden="true" />
        </button>
      </th>
    );
  }

  return (
    <div className={`cfg-cat${detalle && catalogo.disposicion === 'lateral' ? ' lateral' : ''}`}>
      <div className="cfg-cat-principal">
      <div className="cfg-cat-toolbar">
        <SearchField
          value={busqueda}
          onChange={setBusqueda}
          placeholder={detalle && catalogo.disposicion === 'lateral' ? 'Buscar' : `Buscar ${catalogo.singular}`}
          ariaLabel={`Buscar ${catalogo.singular}`}
          className="cfg-cat-search"
        />
        <span className="cfg-cat-spacer" />
        {catalogo.filtros?.map((f) => (
          <div key={f.key} className="cfg-cat-filtro">
            <FormSelect
              value={filtros[f.key] ?? ''}
              onChange={(v) => setFiltros((prev) => ({ ...prev, [f.key]: v }))}
              options={[{ value: '', label: f.placeholder }, ...f.options(filas)]}
              ariaLabel={f.placeholder}
            />
          </div>
        ))}
        {catalogo.herramientas?.map((h) => (
          <Button key={h.id} variant="outline" icon={LuLayers} onClick={() => setHerramienta(h.id)}>{h.label}</Button>
        ))}
        <Button variant="outline" icon={LuDownload} onClick={() => exportarCsv(catalogo, columnas, visibles, { filas, relacionados })} disabled={visibles.length === 0}>
          Exportar
        </Button>
        {!catalogo.soloEditar && <Button icon={LuPlus} onClick={() => setFormulario({ modo: 'crear', fila: null })}>Nuevo</Button>}
      </div>

      <div className="cfg-cat-maestro">
      <div className={`cfg-cat-tablewrap${catalogo.densa ? ' densa' : ''}`}>
        <table className="cfg-cat-table">
          <thead>
            {fila1 ? (
              <>
                <tr>
                  {fila1.map(({ grupo, col, span }) => (grupo
                    ? <th key={grupo} scope="colgroup" colSpan={span} className="cfg-th-group">{grupo}</th>
                    : th(col, { rowSpan: 2 })))}
                  <th scope="col" rowSpan={2} className="cfg-col-accion"><span className="cfg-sr">Acciones</span></th>
                </tr>
                <tr>{columnas.filter((c) => c.grupo).map((c) => th(c))}</tr>
              </>
            ) : (
              <tr>
                {columnas.map((c) => th(c))}
                <th scope="col" className="cfg-col-accion"><span className="cfg-sr">Acciones</span></th>
              </tr>
            )}
          </thead>
          <tbody>
            {!cargando && visibles.length === 0 && (
              <tr>
                <td colSpan={columnas.length + 1}>
                  <p className="cfg-cat-vacio">
                    {hayFiltros ? 'Ningún registro coincide con la búsqueda o los filtros.' : (catalogo.soloEditar ? 'Aún no hay registros.' : 'Aún no hay registros. Usa "Nuevo" para agregar el primero.')}
                  </p>
                </td>
              </tr>
            )}
            {visibles.map((fila) => (
              <tr
                key={idDe(fila)}
                className={detalle && seleccionada && idDe(fila) === idDe(seleccionada) ? 'cfg-fila-sel' : undefined}
                aria-current={detalle && seleccionada && idDe(fila) === idDe(seleccionada) ? 'true' : undefined}
                tabIndex={detalle ? 0 : undefined}
                onClick={detalle ? () => setSeleccionId(idDe(fila)) : undefined}
                onKeyDown={detalle ? (e) => {
                  if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    setSeleccionId(idDe(fila));
                  }
                } : undefined}
              >
                {columnas.map((c) => (
                  <td
                    key={c.key}
                    className={[c.align === 'right' && 'cfg-num', c.recortar && 'cfg-cell-recorte', c.claseCelda?.(fila)].filter(Boolean).join(' ') || undefined}
                    style={c.minAncho ? { minWidth: c.minAncho } : undefined}
                    title={c.recortar ? String(celda(c, fila, { filas, relacionados })) : undefined}
                  >
                    {celda(c, fila, { filas, relacionados })}
                  </td>
                ))}
                <td className="cfg-col-accion">
                  <DropdownMenu
                    label={`Más acciones para ${catalogo.nombreDe(fila)}`}
                    items={[
                      // `acciones`: cambian la fila sin formulario (`aplicar(fila)` devuelve la fila nueva).
                      ...(catalogo.acciones ?? []).filter((a) => a.visible?.(fila) ?? true).map((a) => ({
                        id: a.id, label: a.label, icon: ICONOS_ACCION[a.icono], tone: a.tone, onSelect: () => actualizar(fila, a.aplicar(fila)),
                      })),
                      // `subpantallas`: listas hijas del registro (sus sedes, sus accesos...) en un modal.
                      ...(catalogo.subpantallas ?? []).map((s) => ({
                        id: s.id, label: s.label, icon: ICONOS_ACCION[s.icono], onSelect: () => setSub({ id: s.id, filaId: idDe(fila) }),
                      })),
                      // `formularios`: piden datos y crean un registro nuevo a partir de la fila (ej. Copiar contrato).
                      ...(catalogo.formularios ?? []).map((f) => ({
                        id: f.id, label: f.label, icon: ICONOS_ACCION[f.icono], onSelect: () => setFormAccion({ id: f.id, fila }),
                      })),
                      {
                        id: 'editar',
                        label: 'Editar',
                        icon: LuPencil,
                        dividerBefore: Boolean(catalogo.subpantallas?.length || catalogo.formularios?.length || catalogo.acciones?.some((a) => a.visible?.(fila) ?? true)),
                        onSelect: () => setFormulario({ modo: 'editar', fila }),
                      },
                      ...(catalogo.soloEditar ? [] : [{ id: 'borrar', label: 'Borrar', icon: LuTrash2, tone: 'danger', dividerBefore: true, onSelect: () => setBorrando(fila) }]),
                    ]}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="cfg-cat-footer" aria-live="polite">
        {visibles.length} {visibles.length === 1 ? 'registro' : 'registros'}
        {hayFiltros && filas.length !== visibles.length && ` de ${filas.length}`}
      </div>
      </div>
      </div>

      {detalle && seleccionada && (
        <ConfigCatalogoDetalle
          key={idDe(seleccionada)}
          detalle={detalle}
          filas={seleccionada[detalle.campo] ?? []}
          nombreMaestro={catalogo.nombreDe(seleccionada)}
          contexto={{ filas, relacionados }}
          maestro={seleccionada}
          onGuardarLista={(lista) => actualizar(seleccionada, { ...seleccionada, [detalle.campo]: lista })}
        />
      )}

      {subDef && subFila && (
        <ConfigSubpantalla titulo={subDef.titulo} onClose={() => setSub(null)}>
          <ConfigCatalogoDetalle
            key={`${subDef.id}-${sub.filaId}`}
            detalle={subDef.detalle}
            filas={subFila[subDef.detalle.campo] ?? []}
            nombreMaestro={catalogo.nombreDe(subFila)}
            contexto={{ filas, relacionados }}
            maestro={subFila}
            onGuardarLista={(lista) => actualizar(subFila, { ...subFila, [subDef.detalle.campo]: lista })}
          />
        </ConfigSubpantalla>
      )}

      {formulario && (
        <ConfigCatalogoFormModal
          singular={catalogo.singular}
          campos={resolverCampos(catalogo.campos, { filas, relacionados })}
          inicial={formulario.fila ?? catalogo.nuevo}
          modo={formulario.modo}
          onGuardar={guardar}
          onClose={() => setFormulario(null)}
        />
      )}
      {herramienta === 'servicio-multiples-planes' && (
        <ConfigServicioMultiplesPlanes planes={filas} onActualizar={actualizar} onClose={() => setHerramienta(null)} />
      )}
      {formDef && (
        <ConfigCatalogoFormModal
          singular={catalogo.singular}
          titulo={`${formDef.titulo}: ${catalogo.nombreDe(formAccion.fila)}`}
          etiquetaGuardar={formDef.etiquetaGuardar}
          campos={formDef.campos}
          inicial={typeof formDef.nuevo === 'function' ? formDef.nuevo(formAccion.fila) : formDef.nuevo}
          modo="crear"
          onGuardar={async (valores) => {
            await crear(formDef.aplicar(formAccion.fila, valores));
            return true;
          }}
          onClose={() => setFormAccion(null)}
        />
      )}
      {borrando && (
        <ConfigConfirmModal
          tone="danger"
          title={`Borrar ${catalogo.singular}`}
          message={`¿Seguro que quieres borrar "${catalogo.nombreDe(borrando)}"? Esta acción no se puede deshacer.`}
          confirmLabel="Borrar"
          onConfirm={confirmarBorrado}
          onClose={() => setBorrando(null)}
        />
      )}
      {confirmacion && (
        <ConfigConfirmModal
          title="Confirmar cambio"
          message={confirmacion.mensaje}
          confirmLabel="Confirmar"
          onConfirm={() => resolverConfirmacion(true)}
          onClose={() => resolverConfirmacion(false)}
        />
      )}
    </div>
  );
}
