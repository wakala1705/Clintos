'use client';

import { useState } from 'react';
import './ConfigCatalogoDetalle.css';
import Button from '@/Components/Button/Button';
import DropdownMenu from '@/Components/DropdownMenu/DropdownMenu';
import ConfigCatalogoFormModal from '../ConfigCatalogoFormModal/ConfigCatalogoFormModal';
import ConfigConfirmModal from '../ConfigConfirmModal/ConfigConfirmModal';
import { armarEncabezado, celda, resolverCampos } from '@/hooks/ConfigContable/tabla';
import { LuPencil, LuPlus, LuTrash2 } from 'react-icons/lu';

// Tabla de detalle de un catálogo maestro-detalle (Monedas → Vigencias;
// Impuestos → Clases → Valores): las filas del registro seleccionado del nivel
// anterior, con Nuevo y menú "⋯" (Editar/Borrar). Es recursiva: si `detalle`
// trae su propio `detalle`, sus filas son seleccionables y debajo se dibuja el
// siguiente nivel. Usa las clases de tabla de ConfigCatalogo.css.
//
// Config de `detalle` (ver @/hooks/ConfigContable/catalogos.js): `campo` (dónde
// vive la lista dentro de la fila padre), `clave` (default 'item'; si no es un
// campo del formulario se autonumera), `columnas`, `campos`, `nuevo`,
// `nombreDe`, `unicaPor?` (campo o lista de campos), `validar?(valores)`,
// `detalle?`, `claseCelda?` por columna, `soloEditar?` (sin
// Nuevo ni Borrar: las filas vienen de otra fuente y solo se edita su texto).
// `onGuardarLista(lista)` persiste la lista completa de este nivel.
// `seleccion`/`onSeleccionar(clave)` (opcionales): selección controlada por quien lo
// monta, para pantallas con varias tablas hermanas (Planes PAB) donde la fila elegida
// manda sobre otras tablas que no son su `detalle`. Sin `nombreMaestro` (lista de
// primer nivel) el título y el formulario no llevan el "de ...".
export default function ConfigCatalogoDetalle({
  detalle, filas, nombreMaestro, onGuardarLista, contexto, maestro, seleccion, onSeleccionar,
}) {
  const [formulario, setFormulario] = useState(null); // { modo, fila }
  const [borrando, setBorrando] = useState(null);
  const [seleccionClave, setSeleccionClave] = useState(null);

  const clave = detalle.clave ?? 'item';
  const campos = resolverCampos(detalle.campos, { ...contexto, maestro });
  const autoClave = !campos.some((c) => c.key === clave);
  const ordenadas = [...filas].sort((a, b) => String(a[clave]).localeCompare(String(b[clave]), 'es', { numeric: true }));
  const { columnas, detalle: hijo } = detalle;
  const { fila1 } = armarEncabezado(columnas);
  const seleccionada = hijo ? (ordenadas.find((f) => f[clave] === seleccionClave) ?? ordenadas[0] ?? null) : null;

  const etiqueta = (key) => campos.find((c) => c.key === key)?.label.toLowerCase();

  async function guardar(valores) {
    const original = formulario?.fila;
    const crear = formulario?.modo === 'crear';
    const otras = filas.filter((f) => f[clave] !== original?.[clave]);
    if (!autoClave && crear && filas.some((f) => f[clave] === valores[clave])) {
      throw new Error('Ya existe un registro con ese identificador.');
    }
    // `unicaPor`: un campo, o varios (la combinación no se puede repetir).
    const unicos = detalle.unicaPor ? [].concat(detalle.unicaPor) : [];
    if (unicos.length > 0 && otras.some((f) => unicos.every((k) => f[k] === valores[k]))) {
      throw new Error(`Ya existe un registro con ese valor de ${unicos.map(etiqueta).join(' y ')}.`);
    }
    const error = detalle.validar?.(valores);
    if (error) throw new Error(error);

    if (crear) {
      const nueva = autoClave
        ? { ...valores, [clave]: filas.reduce((max, f) => Math.max(max, f[clave]), 0) + 1 }
        : valores;
      await onGuardarLista([...filas, nueva]);
    } else {
      await onGuardarLista(filas.map((f) => (f[clave] === original?.[clave] ? { ...original, ...valores } : f)));
    }
    return true;
  }

  async function confirmarBorrado() {
    const fila = borrando;
    setBorrando(null);
    await onGuardarLista(filas.filter((f) => f[clave] !== fila?.[clave]));
  }

  function th(c, extra = {}) {
    return (
      <th key={c.key} scope="col" className={`${c.align === 'right' ? 'cfg-num' : ''}${c.grupo ? ' cfg-th-sub' : ''}`} {...extra}>{c.label}</th>
    );
  }

  return (
    <section className="cfg-det" aria-label={nombreMaestro ? `${detalle.titulo} de ${nombreMaestro}` : detalle.titulo}>
      <div className="cfg-det-head">
        <h4 className="cfg-det-title">
          {detalle.titulo}
          {nombreMaestro && <span className="cfg-det-sub"> · {nombreMaestro}</span>}
        </h4>
        {!detalle.soloEditar && <Button size="sm" icon={LuPlus} onClick={() => setFormulario({ modo: 'crear', fila: null })}>Nuevo</Button>}
      </div>

      <div className="cfg-det-tablewrap cfg-cat-tablewrap">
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
            {ordenadas.length === 0 && (
              <tr>
                <td colSpan={columnas.length + 1}>
                  <p className="cfg-cat-vacio">{detalle.soloEditar ? `Sin ${detalle.titulo.toLowerCase()} registradas.` : `Sin ${detalle.titulo.toLowerCase()}. Usa "Nuevo" para agregar una.`}</p>
                </td>
              </tr>
            )}
            {ordenadas.map((fila) => {
              const esSel = onSeleccionar ? seleccion === fila[clave] : hijo && seleccionada?.[clave] === fila[clave];
              const elegir = onSeleccionar ? () => onSeleccionar(fila[clave]) : () => setSeleccionClave(fila[clave]);
              return (
                <tr
                  key={fila[clave]}
                  className={esSel ? 'cfg-fila-sel' : undefined}
                  aria-current={esSel ? 'true' : undefined}
                  tabIndex={hijo || onSeleccionar ? 0 : undefined}
                  onClick={hijo || onSeleccionar ? elegir : undefined}
                  onKeyDown={hijo || onSeleccionar ? (e) => {
                    if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      elegir();
                    }
                  } : undefined}
                >
                  {columnas.map((c) => (
                    <td key={c.key} className={[c.align === 'right' && 'cfg-num', c.claseCelda?.(fila)].filter(Boolean).join(' ') || undefined}>{celda(c, fila, contexto)}</td>
                  ))}
                  <td className="cfg-col-accion">
                    <DropdownMenu
                      label={`Más acciones para ${detalle.singular} ${detalle.nombreDe(fila)}`}
                      items={[
                        { id: 'editar', label: 'Editar', icon: LuPencil, onSelect: () => setFormulario({ modo: 'editar', fila }) },
                        ...(detalle.soloEditar ? [] : [{ id: 'borrar', label: 'Borrar', icon: LuTrash2, tone: 'danger', dividerBefore: true, onSelect: () => setBorrando(fila) }]),
                      ]}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {hijo && seleccionada && (
        <ConfigCatalogoDetalle
          key={seleccionada[clave]}
          detalle={hijo}
          filas={seleccionada[hijo.campo] ?? []}
          nombreMaestro={detalle.nombreDe(seleccionada)}
          contexto={contexto}
          maestro={seleccionada}
          onGuardarLista={(lista) => onGuardarLista(
            filas.map((f) => (f[clave] === seleccionada[clave] ? { ...f, [hijo.campo]: lista } : f)),
          )}
        />
      )}

      {formulario && (
        <ConfigCatalogoFormModal
          singular={nombreMaestro ? `${detalle.singular} de ${nombreMaestro}` : detalle.singular}
          campos={campos}
          inicial={formulario.fila ?? detalle.nuevo}
          modo={formulario.modo}
          onGuardar={guardar}
          onClose={() => setFormulario(null)}
        />
      )}
      {borrando && (
        <ConfigConfirmModal
          tone="danger"
          title={`Borrar ${detalle.singular}`}
          message={`¿Seguro que quieres borrar "${detalle.nombreDe(borrando)}" (${detalle.singular})? Esta acción no se puede deshacer.`}
          confirmLabel="Borrar"
          onConfirm={confirmarBorrado}
          onClose={() => setBorrando(null)}
        />
      )}
    </section>
  );
}
