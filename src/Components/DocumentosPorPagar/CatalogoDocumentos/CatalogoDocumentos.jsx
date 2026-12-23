'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { LuFileText, LuPlus, LuUpload } from 'react-icons/lu';
import './CatalogoDocumentos.css';
import Button from '@/Components/Button/Button';
import SplitPane from '@/Components/SplitPane/SplitPane';
import TablePagination from '@/Components/TablePagination/TablePagination';
import DocumentosToolbar from '../DocumentosToolbar/DocumentosToolbar';
import DocumentosTable from '../DocumentosTable/DocumentosTable';
import DocumentoDetalle from '../DocumentoDetalle/DocumentoDetalle';
import DocumentoDetalleModal from '../DocumentoDetalleModal/DocumentoDetalleModal';
import NuevoDocumentoModal from '../NuevoDocumentoModal/NuevoDocumentoModal';
import ItemDocumentoModal from '../ItemDocumentoModal/ItemDocumentoModal';
import DescartarDocumentoModal from '../DescartarDocumentoModal/DescartarDocumentoModal';
import ConfirmarEliminarItemModal from '../ConfirmarEliminarItemModal/ConfirmarEliminarItemModal';
import ContabilizarDocumentoModal from '../ContabilizarDocumentoModal/ContabilizarDocumentoModal';
import ImportarDocumentosModal from '../ImportarDocumentosModal/ImportarDocumentosModal';
import EliminarDocumentoModal from '../EliminarDocumentoModal/EliminarDocumentoModal';
import AnularDocumentoModal from '../AnularDocumentoModal/AnularDocumentoModal';
import EnviarCorreoModal from '../EnviarCorreoModal/EnviarCorreoModal';
import { mensajeEnviado } from '@/hooks/DocumentosPorPagar/envioCorreo';
import HojaDocumentos from '../HojaDocumentos/HojaDocumentos';
import { contabilizarDocumento, esImprimible } from '@/hooks/DocumentosPorPagar/impresion';
import { alternar, alternarTodos, fueraDeVista, resumenSeleccion } from '@/hooks/DocumentosPorPagar/seleccion';
import { anularDocumento } from '@/hooks/DocumentosPorPagar/estados';
import { quitarItem, reemplazarItem } from '@/hooks/DocumentosPorPagar/itemDocumento';
import { crearDocumentos } from '@/hooks/DocumentosPorPagar/mockCatalogo';
import {
  ESTADO_FILTER_OPTIONS, FILTROS_INICIALES, estaVencido, filtrarDocumentos, ordenarDocumentos, siguienteOrden,
} from '@/hooks/DocumentosPorPagar/filtros';
import { hoyISO } from '@/hooks/DocumentosPorPagar/formato';
import { sincronizarAplicacionesDocumentos } from '@/hooks/DocumentosPorPagar/anticipos';
import { actualizarRegistrosAnticipos } from '@/hooks/DocumentosPorPagar/useRegistrosAnticipos';
import { actualizarDocumento } from '@/hooks/DocumentosPorPagar/nuevoDocumento';
import { crearDocumento } from '@/hooks/DocumentosPorPagar/documentosService';
import {
  SPLIT_RATIO_DEFAULT, setColumnasVisibles, setSplitRatio, setVistaModo,
  useColumnasVisibles, useSplitRatio, useVistaModo,
} from '@/hooks/DocumentosPorPagar/vistaPrefs';
import { COLUMNAS_DEFAULT, COLUMNAS_OPCIONALES, toggleColumna } from '@/hooks/DocumentosPorPagar/columnas';


// Contenido de /contabilidad/documentos-por-pagar/catalogo. Dos modos de vista
// (recordados, como en Facturación): "lista" (la tabla ocupa todo y "Ver detalle"
// abre un modal) y "dividida" (lista arriba y detalle del seleccionado abajo, con
// divisor arrastrable, 50/50 por defecto). En ambos la página no scrollea: cada
// panel maneja su propio scroll. Solo lectura; el modal Nuevo/Editar llega después.
// `vacio`: arranca sin las facturas de ejemplo (ruta Implementación, misma tabla en estado vacío).
export default function CatalogoDocumentos({ seccion, vacio = false }) {
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [aviso, setAviso] = useState(null);
  const avisoTimer = useRef(null);
  const [seleccionadoId, setSeleccionadoId] = useState(null);
  // Borrador del documento abierto en el modal de detalle (null = cerrado) y la versión con la que
  // se abrió (para saber si hay cambios): sus cambios (ítems, edición) solo pasan a los datos al
  // pulsar Guardar; cerrar con cambios pide confirmación y los descarta.
  const [borrador, setBorrador] = useState(null);
  const [borradorBase, setBorradorBase] = useState(null);
  const [confirmarCierre, setConfirmarCierre] = useState(false);
  // Números de los documentos pendientes de confirmar su contabilización (cambio de estado
  // definitivo): uno desde el modal de detalle o el menú de la fila, varios desde la selección
  // múltiple (`contabilizarOmitidos`: los marcados que no se pueden contabilizar).
  const [contabilizarNumeros, setContabilizarNumeros] = useState(null);
  const [contabilizarOmitidos, setContabilizarOmitidos] = useState(0);
  // Selección múltiple de la lista (Set de números): se conserva al paginar y filtrar.
  const [marcados, setMarcados] = useState(() => new Set());
  // Documentos que se están imprimiendo (null = nada): hoja imprimible + diálogo del sistema.
  // Una factura ("Imprimir" del menú o del detalle) o las marcadas ("Imprimir (n)").
  const [imprimiendo, setImprimiendo] = useState(null);
  // Facturas del correo en curso (null = cerrado): una (menú o detalle) o las marcadas.
  const [enviarCorreo, setEnviarCorreo] = useState(null);
  // Lista de ítems de los borradores que se modificaron en esta sesión (agregar, editar o
  // eliminar), por número de documento; sin backend, en memoria. Reemplaza la del mock.
  const [itemsPorDoc, setItemsPorDoc] = useState({});
  const [itemDocNumero, setItemDocNumero] = useState(null);
  // Ítem que se edita en ItemDocumentoModal (null = agregar uno nuevo).
  const [itemEditando, setItemEditando] = useState(null);
  // "Agregar y crear otro": formulario del ítem recién agregado (para arrastrar sede, centro de
  // costo, importación y tercero al siguiente) y una clave que vuelve a montar el modal vacío.
  const [itemAnterior, setItemAnterior] = useState(null);
  const [itemModalKey, setItemModalKey] = useState(0);
  // Ítem pendiente de confirmar su eliminación: { numero, item }.
  const [eliminar, setEliminar] = useState(null);
  // Borradores creados en esta sesión (sin backend: viven solo en memoria).
  const [creados, setCreados] = useState([]);
  const [nuevoAbierto, setNuevoAbierto] = useState(false);
  const [importarAbierto, setImportarAbierto] = useState(false);
  // Borradores editados en esta sesión, por número (reemplazan al original).
  const [editados, setEditados] = useState({});
  // Borradores eliminados en esta sesión (números): salen del catálogo.
  const [eliminados, setEliminados] = useState(() => new Set());
  // Factura pendiente de confirmar su eliminación (borrador) o su anulación (contabilizada).
  const [eliminarDocNumero, setEliminarDocNumero] = useState(null);
  const [anularNumero, setAnularNumero] = useState(null);
  // Orden de la lista ({ campo, dir } o null = orden del catálogo), ver siguienteOrden.
  const [orden, setOrden] = useState(null);
  const [editarNumero, setEditarNumero] = useState(null);
  const modo = useVistaModo();
  const splitRatio = useSplitRatio();
  const columnas = useColumnasVisibles();
  const opcionesColumnas = COLUMNAS_OPCIONALES.map((o) => ({ ...o, visible: columnas[o.id] }));
  const dividida = modo === 'dividida';
  // "Hoy" se fija una vez al montar (para "Del día" y los vencimientos).
  const [hoy] = useState(hoyISO);
  // Facturas de ejemplo con fechas relativas a ese mismo "hoy" (siempre hay vencidas y por vencer).
  const ejemplo = useMemo(() => (vacio ? [] : crearDocumentos(hoy)), [hoy, vacio]);

  const todos = useMemo(
    () => [...creados, ...ejemplo]
      .filter((d) => !eliminados.has(d.numero))
      .map((d) => editados[d.numero] ?? d)
      .map((d) => (itemsPorDoc[d.numero] ? { ...d, items: itemsPorDoc[d.numero] } : d)),
    [creados, ejemplo, editados, itemsPorDoc, eliminados],
  );
  // Los anticipos que aplica cada documento guardado pasan al almacén compartido como DP: así
  // Anticipos (aplicado/pendiente) y el saldo del tercero en Comprobantes de egreso los ven.
  // Lo que está sin guardar en el modal de detalle aún no cuenta.
  useEffect(() => {
    actualizarRegistrosAnticipos((rs) => sincronizarAplicacionesDocumentos(rs, todos));
  }, [todos]);
  // Versión vigente de un documento: el borrador si es el del modal de detalle, si no el guardado.
  const docDe = (numero) => (borrador?.numero === numero ? borrador : todos.find((d) => d.numero === numero) ?? null);
  const editarDoc = docDe(editarNumero);
  const detalleDoc = borrador;
  const itemDoc = docDe(itemDocNumero);
  const eliminarDoc = docDe(eliminar?.numero);
  const eliminarDocumento = docDe(eliminarDocNumero);
  const anularDoc = docDe(anularNumero);
  const borradorSucio = borrador !== null && borrador !== borradorBase;
  // Un cambio hecho dentro del modal de detalle queda pendiente hasta "Guardar": el aviso lo dice.
  const pendiente = (numero) => (borrador?.numero === numero ? ' Guarda la factura para conservarlo.' : '');
  // Los ítems de un documento van al borrador (modal abierto en él) o directo a `itemsPorDoc`.
  function setItems(numero, items) {
    if (borrador?.numero === numero) setBorrador({ ...borrador, items });
    else setItemsPorDoc((m) => ({ ...m, [numero]: items }));
  }
  function abrirDetalle(numero) {
    const d = todos.find((x) => x.numero === numero) ?? null;
    setBorrador(d);
    setBorradorBase(d);
  }
  function cerrarDetalle() {
    if (borradorSucio) setConfirmarCierre(true);
    else setBorrador(null);
  }
  function descartarBorrador() {
    toast(`Cambios de la factura ${borrador.numero} descartados.`);
    setConfirmarCierre(false);
    setBorrador(null);
  }
  // Guardar no cierra el modal: lo guardado pasa a ser la nueva base (sin cambios pendientes),
  // así se puede seguir agregando detalle, imprimir o contabilizar sin volver a abrirlo.
  function guardarBorrador() {
    const { numero, items } = borrador;
    setEditados((m) => ({ ...m, [numero]: borrador }));
    setItemsPorDoc((m) => ({ ...m, [numero]: items }));
    toast(`Factura ${numero} guardada como borrador.`);
    setBorradorBase(borrador);
  }
  // Contabilizar pide confirmación primero: el cambio de estado es definitivo.
  function pedirContabilizar(d) {
    if (!esImprimible(d)) toast('Agrega al menos un ítem para contabilizar.');
    else {
      setContabilizarOmitidos(0);
      setContabilizarNumeros([d.numero]);
    }
  }
  // Contabiliza los documentos con lo que se ve (si uno es el del modal de detalle, incluye sus
  // cambios sin guardar): pasan a "contabilizado" y ya no se pueden modificar.
  function contabilizar(docs) {
    setContabilizarNumeros(null);
    setEditados((m) => ({ ...m, ...Object.fromEntries(docs.map((d) => [d.numero, contabilizarDocumento(d)])) }));
    setItemsPorDoc((m) => ({ ...m, ...Object.fromEntries(docs.map((d) => [d.numero, d.items])) }));
    toast(docs.length === 1 ? `Factura ${docs[0].numero} contabilizada.` : `Se contabilizaron ${docs.length} facturas.`);
    if (docs.some((d) => d.numero === borrador?.numero)) setBorrador(null);
    // Lo contabilizado en lote sale de la selección (ya no admite esa acción).
    if (docs.length > 1) setMarcados(new Set());
  }

  // Eliminar un borrador: sale del catálogo, de la selección y, si estaba abierto, del detalle.
  function eliminarDocumentoConfirmado(d) {
    setEliminarDocNumero(null);
    setEliminados((s) => new Set(s).add(d.numero));
    setMarcados((m) => {
      if (!m.has(d.numero)) return m;
      const n = new Set(m);
      n.delete(d.numero);
      return n;
    });
    if (borrador?.numero === d.numero) setBorrador(null);
    toast(`Borrador ${d.numero} eliminado.`);
  }

  // Anular una contabilizada: queda en el catálogo como anulada, con su motivo. Sus anticipos
  // vuelven a estar disponibles (sincronizarAplicacionesDocumentos ignora las anuladas).
  function anularConfirmado(d, motivo) {
    setAnularNumero(null);
    const anulada = anularDocumento(d, motivo, hoy);
    setEditados((m) => ({ ...m, [d.numero]: anulada }));
    if (borrador?.numero === d.numero) {
      setBorrador(anulada);
      setBorradorBase(anulada);
    }
    toast(`Factura ${d.numero} anulada.`);
  }

  // ---------- Selección múltiple ----------
  const resumen = useMemo(() => resumenSeleccion(todos, marcados), [todos, marcados]);
  function contabilizarSeleccion() {
    setContabilizarOmitidos(resumen.cantidad - resumen.contabilizables.length);
    setContabilizarNumeros(resumen.contabilizables.map((d) => d.numero));
  }
  // Se cerró el diálogo de impresión del sistema. Imprimir no cambia el estado (eso lo hace
  // Contabilizar) ni guarda el borrador: el detalle sigue abierto.
  function handleImpreso(hojas) {
    setImprimiendo(null);
    toast(`${hojas.length === 1 ? `Factura ${hojas[0].numero} enviada` : `${hojas.length} facturas enviadas`} a impresión.`);
  }

  // Imprimir monta la hoja imprimible y abre directo el diálogo del sistema (sin ventana
  // propia: no hay rango por número; el lote sale de la selección múltiple). No cambia el
  // estado de los documentos. Último callback sin reiniciar el efecto en cada render.
  const finImpresionRef = useRef(null);
  useEffect(() => {
    finImpresionRef.current = () => handleImpreso(imprimiendo);
  });
  useEffect(() => {
    if (!imprimiendo) return undefined;
    const alTerminar = () => finImpresionRef.current?.();
    window.addEventListener('afterprint', alTerminar, { once: true });
    const timer = window.setTimeout(() => window.print(), 50);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('afterprint', alTerminar);
    };
  }, [imprimiendo]);

  // Conteos de los chips de estado y de "Vencidas": cada uno respeta el resto de filtros activos.
  const counts = useMemo(() => {
    const base = filtrarDocumentos(todos, filtros, hoy, 'estado');
    return {
      ...Object.fromEntries(ESTADO_FILTER_OPTIONS.map((o) => [
        o.value, o.value === 'todos' ? base.length : base.filter((d) => d.estado === o.value).length,
      ])),
      vencidos: filtrarDocumentos(todos, filtros, hoy, 'vencidos').filter((d) => estaVencido(d, hoy)).length,
    };
  }, [todos, filtros, hoy]);

  const documentos = useMemo(
    () => ordenarDocumentos(filtrarDocumentos(todos, filtros, hoy), orden),
    [todos, filtros, hoy, orden],
  );

  // Ordenar vuelve a la primera página (como cambiar un filtro).
  function handleOrdenar(campo) {
    setOrden((o) => siguienteOrden(o, campo));
    setPage(1);
  }

  // Cualquier cambio de filtro vuelve a la primera página.
  function handleFiltroChange(patch) {
    setFiltros((f) => ({ ...f, ...patch }));
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(documentos.length / pageSize));
  const paginaActual = Math.min(page, totalPages);
  const visibles = documentos.slice((paginaActual - 1) * pageSize, paginaActual * pageSize);
  // Si el seleccionado ya no está en la página visible, se muestra el primero.
  const seleccionado = visibles.find((d) => d.numero === seleccionadoId) ?? visibles[0] ?? null;
  const nFueraDeVista = fueraDeVista(marcados, visibles);

  // En lista, seleccionar = abrir el detalle en un modal; en dividida, mostrarlo abajo.
  function handleSeleccionar(numero) {
    if (dividida) setSeleccionadoId(numero);
    else abrirDetalle(numero);
  }

  // Aviso propio de la pantalla (window.ncToast es de otro módulo y aquí no existe).
  function toast(msg) {
    setAviso(msg);
    window.clearTimeout(avisoTimer.current);
    avisoTimer.current = window.setTimeout(() => setAviso(null), 2600);
  }
  useEffect(() => () => window.clearTimeout(avisoTimer.current), []);

  // Guarda el borrador, lo deja primero en la lista y lo selecciona. Como en Anticipos, abre
  // de inmediato el modal de detalle para agregarle los ítems, en los dos modos (el detalle
  // de abajo, en Dividida, es solo lectura). Es asíncrono como lo será con backend: mientras
  // espera, el formulario muestra "Guardando…"; si falla, el error lo muestra él.
  async function handleGuardarNuevo(form) {
    const nuevo = await crearDocumento(form, todos);
    setCreados((c) => [nuevo, ...c]);
    setFiltros(FILTROS_INICIALES);
    setPage(1);
    setSeleccionadoId(nuevo.numero);
    setNuevoAbierto(false);
    setBorrador(nuevo);
    setBorradorBase(nuevo);
    toast(`Factura ${nuevo.numero} guardada como borrador. Agrégale sus ítems.`);
  }

  // Borradores importados (plantilla o reporte DIAN): quedan primero en la lista, sin filtros.
  function handleImportar(nuevos, { tercerosCreados = 0 } = {}) {
    setCreados((c) => [...nuevos, ...c]);
    setFiltros(FILTROS_INICIALES);
    setPage(1);
    setSeleccionadoId(nuevos[0]?.numero ?? null);
    setImportarAbierto(false);
    const facturas = nuevos.length === 1 ? 'Se importó 1 factura como borrador' : `Se importaron ${nuevos.length} facturas como borrador`;
    const terceros = tercerosCreados === 0 ? '' : (tercerosCreados === 1 ? ' y se creó 1 tercero' : ` y se crearon ${tercerosCreados} terceros`);
    toast(`${facturas}${terceros}.`);
  }

  function handleGuardarEdicion(form) {
    if (borrador?.numero === editarDoc.numero) setBorrador(actualizarDocumento(borrador, form));
    else setEditados((m) => ({ ...m, [editarDoc.numero]: actualizarDocumento(editarDoc, form) }));
    setEditarNumero(null);
    toast(`Factura ${editarDoc.numero} actualizada.${pendiente(editarDoc.numero)}`);
  }

  function cerrarItemModal() {
    setItemDocNumero(null);
    setItemEditando(null);
    setItemAnterior(null);
  }

  // Agrega el ítem nuevo al final, o reemplaza el que se estaba editando.
  // `anterior` (solo al agregar): "Agregar y crear otro" — el modal sigue abierto con el ítem siguiente.
  function handleGuardarItem(item, anterior) {
    const editando = Boolean(itemEditando);
    setItems(itemDocNumero, editando ? reemplazarItem(itemDoc.items, item) : [...itemDoc.items, item]);
    if (anterior && !editando) {
      setItemAnterior(anterior);
      setItemModalKey((k) => k + 1);
    } else {
      cerrarItemModal();
    }
    toast(`Ítem ${item.item} ${editando ? 'actualizado en' : 'agregado a'} la factura ${itemDocNumero}.${pendiente(itemDocNumero)}`);
  }

  function handleEliminarItem(documento, item) {
    setItems(documento.numero, quitarItem(documento.items, item.item));
    setEliminar(null);
    toast(`Ítem ${item.item} eliminado de la factura ${documento.numero}.${pendiente(documento.numero)}`);
  }

  // Acciones del modal de detalle que abren otro diálogo; el resto son avisos "en desarrollo".
  function handleAccionDetalle(accion, d, item) {
    if (accion === 'agregarItems') {
      setItemEditando(null);
      setItemDocNumero(d.numero);
    } else if (accion === 'editar') {
      setEditarNumero(d.numero);
    } else if (accion === 'editarItem') {
      setItemEditando(item);
      setItemDocNumero(d.numero);
    } else if (accion === 'eliminarItem') {
      setEliminar({ numero: d.numero, item });
    } else if (accion === 'imprimir') {
      // Directo al diálogo del sistema (no cambia el estado del documento).
      if (!esImprimible(d)) toast('Agrega al menos un ítem para imprimir.');
      else setImprimiendo([d]);
    } else if (accion === 'enviarCorreo') {
      if (!esImprimible(d)) toast('Agrega al menos un ítem para enviarla.');
      else setEnviarCorreo([d]);
    } else if (accion === 'guardar') {
      guardarBorrador();
    } else if (accion === 'contabilizar') {
      pedirContabilizar(d);
    } else if (accion === 'eliminar') {
      setEliminarDocNumero(d.numero);
    } else if (accion === 'anular') {
      setAnularNumero(d.numero);
    }
  }

  const lista = (
    <>
      <DocumentosTable
        documentos={visibles}
        seleccionadoId={dividida ? seleccionado?.numero ?? null : null}
        hoy={hoy}
        columnas={columnas}
        onSeleccionar={handleSeleccionar}
        onVerDetalle={abrirDetalle}
        onAccion={(accion, d) => handleAccionDetalle(accion, d)}
        marcados={marcados}
        onMarcar={(numero) => setMarcados((m) => alternar(m, numero))}
        onMarcarTodos={() => setMarcados((m) => alternarTodos(m, visibles))}
        resumen={resumen}
        fueraDeVista={nFueraDeVista}
        orden={orden}
        onOrdenar={handleOrdenar}
        onContabilizarSeleccion={contabilizarSeleccion}
        onImprimirSeleccion={() => setImprimiendo(resumen.imprimibles)}
        onEnviarCorreoSeleccion={() => setEnviarCorreo(resumen.imprimibles)}
        onQuitarSeleccion={() => setMarcados(new Set())}
        estadoVacio={todos.length === 0 ? (
          <div className="dpp-empty" role="status">
            <LuFileText className="icon" aria-hidden="true" />
            <p className="dpp-empty-titulo">Aún no hay facturas por pagar</p>
            <p>Crea la primera factura o impórtalas desde la plantilla de Excel.</p>
            <div className="dpp-empty-acciones">
              <Button variant="secondary" icon={LuUpload} onClick={() => setImportarAbierto(true)}>Importar</Button>
              <Button icon={LuPlus} onClick={() => setNuevoAbierto(true)}>Nueva factura</Button>
            </div>
          </div>
        ) : null}
      />

      <TablePagination
        page={paginaActual}
        pageSize={pageSize}
        total={documentos.length}
        onChangePage={setPage}
        onChangePageSize={(n) => { setPageSize(n); setPage(1); }}
        itemLabel="facturas"
      />
    </>
  );

  return (
    <>
      <div className="dpp-page-head">
        <div>
          <h1>{seccion.title}</h1>
          <p>{seccion.description}</p>
        </div>
        <div className="dpp-page-head-actions">
          <Button variant="secondary" icon={LuUpload} onClick={() => setImportarAbierto(true)}>
            Importar
          </Button>
          <Button icon={LuPlus} onClick={() => setNuevoAbierto(true)}>
            Nueva factura
          </Button>
        </div>
      </div>

      <div className="dpp-card dpp-card-lista">
        <DocumentosToolbar
          filtros={filtros}
          filtrosIniciales={FILTROS_INICIALES}
          onChange={handleFiltroChange}
          onLimpiar={() => { setFiltros(FILTROS_INICIALES); setPage(1); }}
          counts={counts}
          modo={modo}
          onChangeModo={setVistaModo}
          columnas={opcionesColumnas}
          onToggleColumna={(id) => setColumnasVisibles(toggleColumna(columnas, id))}
          onRestablecerColumnas={() => setColumnasVisibles(COLUMNAS_DEFAULT)}
        />

        {dividida ? (
          <SplitPane
            ratio={splitRatio}
            onRatioChange={setSplitRatio}
            defaultRatio={SPLIT_RATIO_DEFAULT}
            label="Redimensionar lista de facturas y detalle"
            top={lista}
            bottom={<DocumentoDetalle key={seleccionado?.numero ?? 'vacio'} documento={seleccionado} hoy={hoy} />}
          />
        ) : lista}
      </div>

      {nuevoAbierto && (
        <NuevoDocumentoModal hoy={hoy} documentos={todos} onClose={() => setNuevoAbierto(false)} onGuardar={handleGuardarNuevo} onAviso={toast} />
      )}

      <DocumentoDetalleModal
        documento={detalleDoc}
        onClose={cerrarDetalle}
        sucio={borradorSucio}
        hoy={hoy}
        onAccion={handleAccionDetalle}
      />

      {confirmarCierre && (
        <DescartarDocumentoModal
          titulo="¿Descartar los cambios?"
          descripcion={`La factura ${borrador.numero} tiene cambios sin guardar. Si cierras, se perderán.`}
          onSeguir={() => setConfirmarCierre(false)}
          onDescartar={descartarBorrador}
        />
      )}

      {importarAbierto && (
        <ImportarDocumentosModal
          existentes={todos}
          formatos={vacio ? ['plantilla', 'dian'] : ['plantilla']}
          onClose={() => setImportarAbierto(false)}
          onImportar={handleImportar}
        />
      )}

      {editarDoc && (
        <NuevoDocumentoModal
          hoy={hoy}
          documento={editarDoc}
          documentos={todos}
          onClose={() => setEditarNumero(null)}
          onGuardar={handleGuardarEdicion}
          onAviso={toast}
        />
      )}

      {itemDoc && (
        <ItemDocumentoModal
          key={itemModalKey}
          documento={itemDoc}
          item={itemEditando}
          anterior={itemAnterior}
          onClose={cerrarItemModal}
          onGuardar={handleGuardarItem}
          onAviso={toast}
        />
      )}

      <ConfirmarEliminarItemModal
        documento={eliminarDoc}
        item={eliminar?.item ?? null}
        onConfirm={handleEliminarItem}
        onClose={() => setEliminar(null)}
      />

      <ContabilizarDocumentoModal
        documentos={contabilizarNumeros?.map(docDe).filter(Boolean) ?? null}
        sucio={borradorSucio && Boolean(contabilizarNumeros?.includes(borrador.numero))}
        omitidos={contabilizarOmitidos}
        onConfirm={contabilizar}
        onClose={() => setContabilizarNumeros(null)}
      />

      <EliminarDocumentoModal
        documento={eliminarDocumento}
        onConfirm={eliminarDocumentoConfirmado}
        onClose={() => setEliminarDocNumero(null)}
      />

      {anularDoc && (
        <AnularDocumentoModal
          documento={anularDoc}
          onConfirm={anularConfirmado}
          onClose={() => setAnularNumero(null)}
        />
      )}

      {enviarCorreo && (
        <EnviarCorreoModal
          documentos={enviarCorreo}
          onClose={() => setEnviarCorreo(null)}
          onEnviado={(docs, destinatarios) => { setEnviarCorreo(null); toast(mensajeEnviado(docs, destinatarios)); }}
        />
      )}

      {imprimiendo && <HojaDocumentos documentos={imprimiendo} />}

      <div className={`dpp-toast${aviso ? ' show' : ''}`} role="status" aria-live="polite">
        <span className="dpp-toast-dot" aria-hidden="true"></span>
        <span>{aviso}</span>
      </div>
    </>
  );
}
