'use client';

import { useMemo, useState } from 'react';
import './ConfigCatalogo.css';
import Button from '@/Components/Button/Button';
import DropdownMenu from '@/Components/DropdownMenu/DropdownMenu';
import FormSelect from '@/Components/FormSelect/FormSelect';
import SearchField from '@/Components/SearchField/SearchField';
import ConfigCatalogoFormModal from '../ConfigCatalogoFormModal/ConfigCatalogoFormModal';
import ConfigConfirmModal from '../ConfigConfirmModal/ConfigConfirmModal';
import { configContableService } from '@/hooks/ConfigContable/configContableService';
import { useCatalogo } from '@/hooks/ConfigContable/useCatalogo';
import {
  LuArrowDown, LuArrowUp, LuArrowUpDown, LuDownload, LuPencil, LuPlus, LuTrash2,
} from 'react-icons/lu';

// Quita tildes para que la búsqueda no distinga "Período" de "Periodo".
function normalizar(texto) {
  return Array.from(String(texto).normalize('NFD'))
    .filter((ch) => {
      const code = ch.codePointAt(0);
      return code < 0x300 || code > 0x36f;
    })
    .join('')
    .toLowerCase();
}

const celda = (col, fila) => (col.render ? col.render(fila) : fila[col.key] ?? '');

function exportarCsv(catalogo, columnas, filas) {
  const esc = (v) => `"${String(v).replaceAll('"', '""')}"`;
  const lineas = [
    columnas.map((c) => esc(c.grupo ? `${c.grupo} - ${c.label}` : c.label)).join(';'),
    ...filas.map((f) => columnas.map((c) => esc(celda(c, f))).join(';')),
  ];
  const blob = new Blob([`﻿${lineas.join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${catalogo.id}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// Encabezado de 1 o 2 niveles: las columnas con `grupo` contiguo comparten una
// celda superior (colSpan); el resto ocupa las dos filas (rowSpan).
function armarEncabezado(columnas) {
  if (!columnas.some((c) => c.grupo)) return { fila1: null };
  const fila1 = [];
  columnas.forEach((col) => {
    const ultimo = fila1[fila1.length - 1];
    if (col.grupo && ultimo?.grupo === col.grupo) ultimo.span += 1;
    else fila1.push({ grupo: col.grupo, col, span: 1 });
  });
  return { fila1 };
}

// Pantalla estándar de un catálogo de Configuración: buscador + filtros +
// Exportar/Nuevo, tabla ordenable con menú "⋯" por fila, y modales de
// formulario y confirmación. Todo lo propio del catálogo llega por `catalogo`
// (ver @/hooks/ConfigContable/catalogos.js).
export default function ConfigCatalogo({ catalogo }) {
  const {
    filas, cargando, crear, actualizar, borrar,
  } = useCatalogo(catalogo.id);
  const [busqueda, setBusqueda] = useState('');
  const [filtros, setFiltros] = useState({});
  const [orden, setOrden] = useState({ key: catalogo.ordenInicial, dir: 'asc' });
  const [formulario, setFormulario] = useState(null); // { modo, fila }
  const [borrando, setBorrando] = useState(null);
  const [confirmacion, setConfirmacion] = useState(null); // { mensaje, resolve }

  const { columnas } = catalogo;
  const { fila1 } = armarEncabezado(columnas);

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim());
    const lista = filas.filter((f) => {
      const coincideFiltros = Object.entries(filtros).every(([k, v]) => !v || String(f[k]) === v);
      if (!coincideFiltros) return false;
      return !q || columnas.some((c) => normalizar(celda(c, f)).includes(q));
    });
    const col = columnas.find((c) => c.key === orden.key);
    const signo = orden.dir === 'asc' ? 1 : -1;
    return [...lista].sort((a, b) => signo * String(celda(col, a)).localeCompare(String(celda(col, b)), 'es', { numeric: true }));
  }, [filas, busqueda, filtros, orden, columnas]);

  const hayFiltros = busqueda.trim() !== '' || Object.values(filtros).some(Boolean);

  function ordenarPor(key) {
    setOrden((o) => (o.key === key ? { key, dir: o.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));
  }

  function pedirConfirmacion(mensaje) {
    return new Promise((resolve) => setConfirmacion({ mensaje, resolve }));
  }

  async function guardar(valores) {
    const original = formulario.fila;
    const mensaje = catalogo.confirmarGuardado?.(original, valores);
    if (mensaje && !(await pedirConfirmacion(mensaje))) return false;
    if (formulario.modo === 'crear') await crear(valores);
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
    <div className="cfg-cat">
      <div className="cfg-cat-toolbar">
        <SearchField
          value={busqueda}
          onChange={setBusqueda}
          placeholder={`Buscar ${catalogo.singular}`}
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
        <Button variant="outline" icon={LuDownload} onClick={() => exportarCsv(catalogo, columnas, visibles)} disabled={visibles.length === 0}>
          Exportar
        </Button>
        <Button icon={LuPlus} onClick={() => setFormulario({ modo: 'crear', fila: null })}>Nuevo</Button>
      </div>

      <div className="cfg-cat-tablewrap">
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
                    {hayFiltros ? 'Ningún registro coincide con la búsqueda o los filtros.' : `Aún no hay registros. Usa "Nuevo" para crear un ${catalogo.singular}.`}
                  </p>
                </td>
              </tr>
            )}
            {visibles.map((fila) => (
              <tr key={configContableService.idDe(catalogo.id, fila)}>
                {columnas.map((c) => (
                  <td key={c.key} className={c.align === 'right' ? 'cfg-num' : ''}>{celda(c, fila)}</td>
                ))}
                <td className="cfg-col-accion">
                  <DropdownMenu
                    label={`Más acciones para ${catalogo.nombreDe(fila)}`}
                    items={[
                      { id: 'editar', label: 'Editar', icon: LuPencil, onSelect: () => setFormulario({ modo: 'editar', fila }) },
                      { id: 'borrar', label: 'Borrar', icon: LuTrash2, tone: 'danger', dividerBefore: true, onSelect: () => setBorrando(fila) },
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

      {formulario && (
        <ConfigCatalogoFormModal
          singular={catalogo.singular}
          campos={catalogo.campos}
          inicial={formulario.fila ?? catalogo.nuevo}
          modo={formulario.modo}
          onGuardar={guardar}
          onClose={() => setFormulario(null)}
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
