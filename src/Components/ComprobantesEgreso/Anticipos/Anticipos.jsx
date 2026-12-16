'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { LuFilterX, LuPlus } from 'react-icons/lu';
import './Anticipos.css';
import Button from '@/Components/Button/Button';
import SearchField from '@/Components/SearchField/SearchField';
import SegmentedFilterBar from '@/Components/SegmentedFilterBar/SegmentedFilterBar';
import TablePagination from '@/Components/TablePagination/TablePagination';
import AnticiposTable from '../AnticiposTable/AnticiposTable';
import ComprobantesMasFiltros from '../ComprobantesMasFiltros/ComprobantesMasFiltros';
import NuevoComprobanteModal from '../NuevoComprobanteModal/NuevoComprobanteModal';
import { crearAnticipo } from '@/hooks/ComprobantesEgreso/encabezadosService';
import AnularAnticipoModal from '../AnularAnticipoModal/AnularAnticipoModal';
import AnticipoDetalleModal from '../AnticipoDetalleModal/AnticipoDetalleModal';
import ItemAnticipoModal from '../ItemAnticipoModal/ItemAnticipoModal';
import ConfirmarEliminarDetalleModal from '../ConfirmarEliminarDetalleModal/ConfirmarEliminarDetalleModal';
import ConfirmarDescartarCambiosModal from '../ConfirmarDescartarCambiosModal/ConfirmarDescartarCambiosModal';
import ConfirmarContabilizarModal from '../ConfirmarContabilizarModal/ConfirmarContabilizarModal';
import {
  CAMPO_BUSQUEDA_OPTIONS, ESTADO_FILTER_OPTIONS, FILTROS_INICIALES, actualizarEncabezadoAnticipo, agregarItemAnticipo, anticipoAnulable, anticipoEditable,
  anularAnticipo, contabilizarAnticipo, contarPorEstado, eliminarItemAnticipo, filtrarAnticipos, formularioDesdeItemAnticipo,
  motivoNoContabilizableAnticipo,
  itemsAnticipo, listarAnticipos, nuevoItemAnticipo, reemplazarAnticipo, reemplazarItemAnticipo, siguienteNumeroAnticipo,
} from '@/hooks/ComprobantesEgreso/anticipos';
import { contarFiltrosAvanzados, hayFiltrosActivos } from '@/hooks/ComprobantesEgreso/filtros';
import { hoyISO } from '@/hooks/DocumentosPorPagar/formato';
import { actualizarRegistrosAnticipos, useRegistrosAnticipos } from '@/hooks/DocumentosPorPagar/useRegistrosAnticipos';

// Contenido de /contabilidad/comprobantes-de-egreso/anticipos: los anticipos entregados a
// terceros, lo aplicado y el saldo. Mismos datos que el modal "Anticipos a proveedores"
// de Documentos por pagar (ver hooks/ComprobantesEgreso/anticipos.js).
export default function Anticipos({ seccion }) {
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [aviso, setAviso] = useState(null);
  const avisoTimer = useRef(null);
  // "Hoy" se fija una vez al montar; la hora, al abrir el formulario.
  const [hoy] = useState(hoyISO);
  const [horaNuevo, setHoraNuevo] = useState('');
  const [nuevoAbierto, setNuevoAbierto] = useState(false);
  // Registros (anticipos y sus aplicaciones): arrancan con los de ejemplo; crear, guardar el
  // detalle, editar y anular los reemplazan (sin backend), nunca mutan los de ejemplo.
  const registros = useRegistrosAnticipos();
  const setRegistros = actualizarRegistrosAnticipos;
  // Anticipo abierto en el formulario en modo edición (null = ninguno).
  const [editando, setEditando] = useState(null);
  // Anticipo pendiente de confirmar su anulación (null = ninguno).
  const [anulando, setAnulando] = useState(null);
  // Borrador del anticipo abierto en "Ver detalle" (null = cerrado), como el de un comprobante
  // de egreso: agregar, editar o eliminar ítems y editar el encabezado cambian el borrador, y
  // pasan a los registros solo al pulsar Guardar; cerrar con cambios pide confirmación.
  const [borrador, setBorrador] = useState(null);
  const [confirmarCierre, setConfirmarCierre] = useState(false);
  // Formulario de ítem abierto: { item|null, numeroItem, inicial } | null.
  const [formItem, setFormItem] = useState(null);
  // Ítem pendiente de confirmar su eliminación (fila del detalle) | null.
  const [eliminarItem, setEliminarItem] = useState(null);
  // Número del anticipo pendiente de confirmar su contabilización (null = ninguno).
  const [contabilizarNum, setContabilizarNum] = useState(null);

  const todos = useMemo(() => listarAnticipos(registros), [registros]);
  const guardado = (numero) => registros.find((r) => r.trns === 'CE' && r.numero === numero) ?? null;
  const borradorSucio = borrador !== null && borrador !== guardado(borrador.numero);
  // Fila del modal: la del borrador (con aplicaciones y saldo calculados sobre él).
  const enDetalle = useMemo(
    () => (borrador ? listarAnticipos(reemplazarAnticipo(registros, borrador)).find((a) => a.numero === borrador.numero) ?? null : null),
    [borrador, registros],
  );
  const counts = useMemo(() => contarPorEstado(filtrarAnticipos(todos, filtros, hoy, 'estado')), [todos, filtros, hoy]);
  const anticipos = useMemo(() => filtrarAnticipos(todos, filtros, hoy), [todos, filtros, hoy]);

  const totalPages = Math.max(1, Math.ceil(anticipos.length / pageSize));
  const paginaActual = Math.min(page, totalPages);
  const visibles = anticipos.slice((paginaActual - 1) * pageSize, paginaActual * pageSize);

  // Aviso propio de la pantalla (mismo patrón que Pagos cuentas por pagar).
  function toast(msg) {
    setAviso(msg);
    window.clearTimeout(avisoTimer.current);
    avisoTimer.current = window.setTimeout(() => setAviso(null), 2600);
  }
  useEffect(() => () => window.clearTimeout(avisoTimer.current), []);

  function abrirNuevo() {
    setHoraNuevo(new Date().toTimeString().slice(0, 5));
    setNuevoAbierto(true);
  }

  function abrirDetalle(numero) {
    setBorrador(guardado(numero));
  }
  // Cerrar con cambios pide confirmación; sin cambios cierra directo.
  function cerrarDetalle() {
    if (borradorSucio) setConfirmarCierre(true);
    else setBorrador(null);
  }
  function descartarBorrador() {
    toast(`Cambios del anticipo ${borrador?.numero} descartados.`);
    setConfirmarCierre(false);
    setBorrador(null);
  }
  // Guardar no cierra el detalle: el borrador pasa a ser lo guardado (deja de estar "sucio"),
  // así se puede seguir agregando detalle o contabilizar sin volver a abrirlo.
  function guardarBorrador() {
    const b = borrador;
    if (!b) return;
    setRegistros((rs) => reemplazarAnticipo(rs, b));
    toast(`Anticipo ${b.numero} guardado.`);
  }
  // Contabilizar pide confirmación (el cambio de estado es definitivo) y, como en un
  // comprobante, contabiliza lo que se ve: si es el del detalle, con sus cambios sin guardar.
  // Se trabaja sobre el registro (borrador o guardado), no sobre la fila con sus aplicaciones.
  const porContabilizar = contabilizarNum
    ? (borrador?.numero === contabilizarNum ? borrador : guardado(contabilizarNum))
    : null;
  function confirmarContabilizar(r) {
    const contabilizado = contabilizarAnticipo(r);
    setRegistros((rs) => reemplazarAnticipo(rs, contabilizado));
    setContabilizarNum(null);
    if (borrador?.numero === r.numero) setBorrador(null);
    toast(`Anticipo ${r.numero} contabilizado.`);
  }
  // Aplica un cambio al borrador (detalle abierto en ese anticipo) o directo a los registros.
  function aplicar(numero, cambiar) {
    if (borrador?.numero === numero) setBorrador(cambiar(borrador));
    else setRegistros((rs) => rs.map((r) => (r.trns === 'CE' && r.numero === numero ? cambiar(r) : r)));
  }

  // Guarda el encabezado y abre su detalle para agregarle los ítems (nace sin detalle, valor 0),
  // primero en la lista (sin filtros, primera página). Es asíncrono como lo será con backend:
  // mientras espera, el formulario muestra "Guardando…"; si falla, el error lo muestra él.
  async function handleGuardarNuevo(form) {
    const nuevo = await crearAnticipo(form, registros);
    setRegistros((rs) => [...rs, nuevo]);
    setFiltros(FILTROS_INICIALES);
    setPage(1);
    setNuevoAbierto(false);
    setBorrador(nuevo);
    toast(`Anticipo ${nuevo.numero} guardado. Agrégale su detalle.`);
  }

  // Guarda el encabezado editado (mismo número, detalle y valor; filtros y página se conservan).
  // `editando?.`: con el React Compiler, leer una propiedad de un estado que puede ser null
  // sin optional chaining rompe el render (ver ComprobantesEgreso, mismo caso).
  function handleGuardarEdicion(form) {
    const numero = editando?.numero;
    if (!numero) return;
    aplicar(numero, (r) => actualizarEncabezadoAnticipo(r, form));
    setEditando(null);
    toast(`Anticipo ${numero} actualizado.`);
  }

  // Marca el anticipo como anulado: el registro queda (con su motivo) pero sale de la tabla.
  // Solo se anula desde el menú ⋯ de la fila, nunca desde el detalle. `anulando?.`: mismo caso
  // del React Compiler que handleGuardarEdicion.
  function handleAnular(motivo) {
    const numero = anulando?.numero;
    if (!numero) return;
    setRegistros((rs) => anularAnticipo(rs, numero, { motivo, fecha: hoy }));
    setAnulando(null);
    toast(`Anticipo ${numero} anulado.`);
  }

  // Guarda el ítem en el borrador (el valor del anticipo se recalcula solo).
  function guardarItem(form) {
    const it = formItem;
    if (!it || !borrador) return;
    setBorrador(it.item ? reemplazarItemAnticipo(borrador, it.item, form) : agregarItemAnticipo(borrador, form));
    setFormItem(null);
    toast(`Ítem ${it.item ?? it.numeroItem} ${it.item ? 'actualizado' : 'agregado'} en el anticipo ${borrador.numero}.`);
  }
  function confirmarEliminarItem() {
    const fila = eliminarItem;
    if (!fila || !borrador) return;
    setBorrador(eliminarItemAnticipo(borrador, fila.item));
    setEliminarItem(null);
    toast(`Ítem ${fila.item} eliminado del anticipo ${borrador.numero}.`);
  }

  // Imprimir aún no tiene pantalla: solo avisa (sin backend). `detalle` = { fila } en las
  // acciones por fila del detalle.
  function handleAccion(accion, a, detalle) {
    if (accion === 'ver') {
      abrirDetalle(a.numero);
      return;
    }
    if (accion === 'nuevoDetalle' || accion === 'editarDetalle' || accion === 'eliminarDetalle') {
      if (!borrador || !anticipoEditable(a)) return;
      const items = itemsAnticipo(borrador);
      if (accion === 'nuevoDetalle') {
        setFormItem({ item: null, numeroItem: items.length + 1, inicial: nuevoItemAnticipo(borrador) });
        return;
      }
      const it = items.find((x) => x.item === detalle?.fila?.item);
      if (!it) return;
      if (accion === 'editarDetalle') setFormItem({ item: it.item, numeroItem: it.item, inicial: formularioDesdeItemAnticipo(it) });
      else setEliminarItem(detalle.fila);
      return;
    }
    if (accion === 'anular') {
      if (anticipoAnulable(a)) setAnulando(a);
      return;
    }
    if (accion === 'contabilizar') {
      if (!motivoNoContabilizableAnticipo(a)) setContabilizarNum(a.numero);
      return;
    }
    if (accion === 'editar') {
      if (anticipoEditable(a)) {
        setHoraNuevo(new Date().toTimeString().slice(0, 5));
        setEditando(a);
      }
      return;
    }
    toast(`Imprimir el anticipo ${a.numero} está en desarrollo.`);
  }

  function cambiar(patch) {
    setFiltros((f) => ({ ...f, ...patch }));
    setPage(1);
  }

  return (
    <>
      <div className="ce-page-head">
        <div>
          <h1>{seccion.title}</h1>
          <p>{seccion.description}</p>
        </div>
        <div className="ce-page-head-actions">
          <Button icon={LuPlus} onClick={abrirNuevo}>
            Nuevo anticipo
          </Button>
        </div>
      </div>

      <div className="ce-card ce-card-lista">
        <div className="filter-bar ant-toolbar">
          <SearchField
            className="ant-search"
            value={filtros.query}
            onChange={(v) => cambiar({ query: v })}
            placeholder="Buscar…"
            ariaLabel="Buscar anticipos"
            fields={CAMPO_BUSQUEDA_OPTIONS}
            field={filtros.campoBusqueda}
            onChangeField={(v) => cambiar({ campoBusqueda: v })}
          />

          <div className="filter-spacer" />

          <SegmentedFilterBar
            options={ESTADO_FILTER_OPTIONS.map((o) => ({ ...o, count: counts[o.value] }))}
            value={filtros.estado}
            onChange={(v) => cambiar({ estado: v })}
            ariaLabel="Estado del anticipo"
          />

          <div className="filter-cluster">
            <ComprobantesMasFiltros
              filtros={filtros}
              filtrosIniciales={FILTROS_INICIALES}
              onChange={cambiar}
              activeCount={contarFiltrosAvanzados(filtros)}
              ariaLabel="Filtros de anticipos"
            />
          </div>

          {hayFiltrosActivos(filtros) && (
            <Button variant="secondary" icon={LuFilterX} onClick={() => { setFiltros(FILTROS_INICIALES); setPage(1); }}>
              Limpiar filtros
            </Button>
          )}
        </div>

        <AnticiposTable anticipos={visibles} onAccion={handleAccion} />

        <TablePagination
          page={paginaActual}
          pageSize={pageSize}
          total={anticipos.length}
          onChangePage={setPage}
          onChangePageSize={(n) => { setPageSize(n); setPage(1); }}
          itemLabel="anticipos"
        />
      </div>

      {enDetalle && (
        <AnticipoDetalleModal
          key={enDetalle.numero}
          anticipo={enDetalle}
          sucio={borradorSucio}
          onGuardar={guardarBorrador}
          onClose={cerrarDetalle}
          onAccion={handleAccion}
        />
      )}

      {formItem && borrador && (
        <ItemAnticipoModal
          key={`${borrador.numero}-${formItem.item ?? 'nuevo'}`}
          anticipo={borrador}
          item={formItem.item}
          numeroItem={formItem.numeroItem}
          inicial={formItem.inicial}
          onGuardar={guardarItem}
          onClose={() => setFormItem(null)}
        />
      )}

      <ConfirmarEliminarDetalleModal
        tipo="anticipo"
        comprobante={eliminarItem ? borrador : null}
        fila={eliminarItem}
        onConfirm={confirmarEliminarItem}
        onClose={() => setEliminarItem(null)}
      />

      <ConfirmarDescartarCambiosModal
        tipo="anticipo"
        comprobante={confirmarCierre ? borrador : null}
        onDescartar={descartarBorrador}
        onSeguir={() => setConfirmarCierre(false)}
      />

      <ConfirmarContabilizarModal
        tipo="anticipo"
        comprobante={porContabilizar}
        sucio={borradorSucio && borrador?.numero === contabilizarNum}
        onConfirm={confirmarContabilizar}
        onClose={() => setContabilizarNum(null)}
      />

      {nuevoAbierto && (
        <NuevoComprobanteModal
          tipo="anticipo"
          hoy={hoy}
          hora={horaNuevo}
          numero={siguienteNumeroAnticipo(registros)}
          onClose={() => setNuevoAbierto(false)}
          onGuardar={handleGuardarNuevo}
          onAviso={toast}
        />
      )}

      {editando && (
        <NuevoComprobanteModal
          tipo="anticipo"
          comprobante={editando}
          hoy={hoy}
          hora={horaNuevo}
          numero={editando?.numero}
          onClose={() => setEditando(null)}
          onGuardar={handleGuardarEdicion}
          onAviso={toast}
        />
      )}

      {anulando && (
        <AnularAnticipoModal anticipo={anulando} onConfirm={handleAnular} onClose={() => setAnulando(null)} />
      )}

      <div className={`ce-toast${aviso ? ' show' : ''}`} role="status" aria-live="polite">
        <span className="ce-toast-dot" aria-hidden="true"></span>
        <span>{aviso}</span>
      </div>
    </>
  );
}
