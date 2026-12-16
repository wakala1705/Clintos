'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { LuDownload, LuPlus, LuUpload } from 'react-icons/lu';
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
import ImpresionDocumentosModal from '../ImpresionDocumentosModal/ImpresionDocumentosModal';
import ImportarDocumentosModal from '../ImportarDocumentosModal/ImportarDocumentosModal';
import { contabilizarDocumento, esImprimible, soloDigitos } from '@/hooks/DocumentosPorPagar/impresion';
import { quitarItem, reemplazarItem } from '@/hooks/DocumentosPorPagar/itemDocumento';
import { DOCUMENTOS } from '@/hooks/DocumentosPorPagar/mockCatalogo';
import {
  ESTADO_FILTER_OPTIONS, FILTROS_INICIALES, filtrarDocumentos,
} from '@/hooks/DocumentosPorPagar/filtros';
import { hoyISO } from '@/hooks/DocumentosPorPagar/formato';
import { sincronizarAplicacionesDocumentos } from '@/hooks/DocumentosPorPagar/anticipos';
import { actualizarRegistrosAnticipos } from '@/hooks/DocumentosPorPagar/useRegistrosAnticipos';
import { documentosACsv, nombreArchivoCsv } from '@/hooks/DocumentosPorPagar/exportar';
import { actualizarDocumento } from '@/hooks/DocumentosPorPagar/nuevoDocumento';
import { crearDocumento } from '@/hooks/DocumentosPorPagar/documentosService';
import {
  SPLIT_RATIO_DEFAULT, setColumnasVisibles, setSplitRatio, setVistaModo,
  useColumnasVisibles, useSplitRatio, useVistaModo,
} from '@/hooks/DocumentosPorPagar/vistaPrefs';
import { COLUMNAS_DEFAULT, COLUMNAS_OPCIONALES, toggleColumna } from '@/hooks/DocumentosPorPagar/columnas';

const ACCION_TOAST = {
  imprimir: (d) => `Imprimir el documento ${d.numero} (en desarrollo).`,
  confirmar: (d) => `Confirmar el documento ${d.numero} (en desarrollo).`,
};

// Contenido de /contabilidad/documentos-por-pagar/catalogo. Dos modos de vista
// (recordados, como en Facturación): "lista" (la tabla ocupa todo y "Ver detalle"
// abre un modal) y "dividida" (lista arriba y detalle del seleccionado abajo, con
// divisor arrastrable, 50/50 por defecto). En ambos la página no scrollea: cada
// panel maneja su propio scroll. Solo lectura; el modal Nuevo/Editar llega después.
export default function CatalogoDocumentos({ seccion }) {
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
  // Número del documento pendiente de confirmar su contabilización (cambio de estado
  // definitivo): desde el modal de detalle o desde el menú de la fila.
  const [contabilizarNumero, setContabilizarNumero] = useState(null);
  // Lista de ítems de los borradores que se modificaron en esta sesión (agregar, editar o
  // eliminar), por número de documento; sin backend, en memoria. Reemplaza la del mock.
  const [itemsPorDoc, setItemsPorDoc] = useState({});
  const [itemDocNumero, setItemDocNumero] = useState(null);
  // Ítem que se edita en ItemDocumentoModal (null = agregar uno nuevo).
  const [itemEditando, setItemEditando] = useState(null);
  // Ítem pendiente de confirmar su eliminación: { numero, item }.
  const [eliminar, setEliminar] = useState(null);
  // Borradores creados en esta sesión (sin backend: viven solo en memoria).
  const [creados, setCreados] = useState([]);
  const [nuevoAbierto, setNuevoAbierto] = useState(false);
  const [importarAbierto, setImportarAbierto] = useState(false);
  // Borradores editados en esta sesión, por número (reemplazan al original).
  const [editados, setEditados] = useState({});
  const [editarNumero, setEditarNumero] = useState(null);
  // Documento con el que se abrió la ventana "Impresión" (null = cerrada) y el último número impreso.
  const [imprimirDoc, setImprimirDoc] = useState(null);
  const [ultimoImpreso, setUltimoImpreso] = useState('');
  const modo = useVistaModo();
  const splitRatio = useSplitRatio();
  const columnas = useColumnasVisibles();
  const opcionesColumnas = COLUMNAS_OPCIONALES.map((o) => ({ ...o, visible: columnas[o.id] }));
  const dividida = modo === 'dividida';
  // "Hoy" se fija una vez al montar (para "Del día" y los vencimientos).
  const [hoy] = useState(hoyISO);

  const todos = useMemo(
    () => [...creados, ...DOCUMENTOS]
      .map((d) => editados[d.numero] ?? d)
      .map((d) => (itemsPorDoc[d.numero] ? { ...d, items: itemsPorDoc[d.numero] } : d)),
    [creados, editados, itemsPorDoc],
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
  const borradorSucio = borrador !== null && borrador !== borradorBase;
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
    toast(`Cambios del documento ${borrador.numero} descartados.`);
    setConfirmarCierre(false);
    setBorrador(null);
  }
  // Guardar no cierra el modal: lo guardado pasa a ser la nueva base (sin cambios pendientes),
  // así se puede seguir agregando detalle, imprimir o contabilizar sin volver a abrirlo.
  function guardarBorrador() {
    const { numero, items } = borrador;
    setEditados((m) => ({ ...m, [numero]: borrador }));
    setItemsPorDoc((m) => ({ ...m, [numero]: items }));
    toast(`Documento ${numero} guardado como borrador.`);
    setBorradorBase(borrador);
  }
  // Contabilizar pide confirmación primero: el cambio de estado es definitivo.
  function pedirContabilizar(d) {
    if (!esImprimible(d)) toast('Agrega al menos un detalle para contabilizar.');
    else setContabilizarNumero(d.numero);
  }
  // Contabiliza el documento con lo que se ve (si es el del modal de detalle, incluye sus
  // cambios sin guardar): pasa a "contabilizado" y ya no se puede modificar.
  function contabilizar(d) {
    const { numero, items } = d;
    setContabilizarNumero(null);
    setEditados((m) => ({ ...m, [numero]: contabilizarDocumento(d) }));
    setItemsPorDoc((m) => ({ ...m, [numero]: items }));
    toast(`Documento ${numero} contabilizado.`);
    if (borrador?.numero === numero) setBorrador(null);
  }

  // Conteos de los chips de estado: respetan el resto de filtros activos.
  const counts = useMemo(() => {
    const base = filtrarDocumentos(todos, filtros, hoy, 'estado');
    return Object.fromEntries(ESTADO_FILTER_OPTIONS.map((o) => [
      o.value, o.value === 'todos' ? base.length : base.filter((d) => d.estado === o.value).length,
    ]));
  }, [todos, filtros, hoy]);

  const documentos = useMemo(() => filtrarDocumentos(todos, filtros, hoy), [todos, filtros, hoy]);

  // Exporta a CSV los documentos filtrados (todas las páginas, todas las columnas).
  function handleExportar() {
    const url = URL.createObjectURL(new Blob([documentosACsv(documentos, hoy)], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nombreArchivoCsv(hoy);
    a.click();
    URL.revokeObjectURL(url);
    toast(documentos.length === 1 ? 'Se exportó 1 documento.' : `Se exportaron ${documentos.length} documentos.`);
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
  // de inmediato su detalle para agregarle los ítems: en lista, el modal; en dividida ya se
  // ve abajo al quedar seleccionado. Es asíncrono como lo será con backend: mientras espera,
  // el formulario muestra "Guardando…"; si falla, el error lo muestra él.
  async function handleGuardarNuevo(form) {
    const nuevo = await crearDocumento(form, todos);
    setCreados((c) => [nuevo, ...c]);
    setFiltros(FILTROS_INICIALES);
    setPage(1);
    setSeleccionadoId(nuevo.numero);
    setNuevoAbierto(false);
    if (!dividida) {
      setBorrador(nuevo);
      setBorradorBase(nuevo);
    }
    toast(`Documento ${nuevo.numero} guardado como borrador. Agrégale sus ítems.`);
  }

  // Borradores importados desde CSV: quedan primero en la lista, sin filtros.
  function handleImportar(nuevos) {
    setCreados((c) => [...nuevos, ...c]);
    setFiltros(FILTROS_INICIALES);
    setPage(1);
    setSeleccionadoId(nuevos[0]?.numero ?? null);
    setImportarAbierto(false);
    toast(nuevos.length === 1 ? 'Se importó 1 documento como borrador.' : `Se importaron ${nuevos.length} documentos como borrador.`);
  }

  function handleGuardarEdicion(form) {
    if (borrador?.numero === editarDoc.numero) setBorrador(actualizarDocumento(borrador, form));
    else setEditados((m) => ({ ...m, [editarDoc.numero]: actualizarDocumento(editarDoc, form) }));
    setEditarNumero(null);
    toast(`Documento ${editarDoc.numero} actualizado.`);
  }

  function cerrarItemModal() {
    setItemDocNumero(null);
    setItemEditando(null);
  }

  // Agrega el ítem nuevo al final, o reemplaza el que se estaba editando.
  function handleGuardarItem(item) {
    const editando = Boolean(itemEditando);
    setItems(itemDocNumero, editando ? reemplazarItem(itemDoc.items, item) : [...itemDoc.items, item]);
    cerrarItemModal();
    toast(`Ítem ${item.item} ${editando ? 'actualizado en' : 'agregado al'} documento ${itemDocNumero}.`);
  }

  function handleEliminarItem(documento, item) {
    setItems(documento.numero, quitarItem(documento.items, item.item));
    setEliminar(null);
    toast(`Ítem ${item.item} eliminado del documento ${documento.numero}.`);
  }

  // Se cerró el diálogo de impresión del sistema: se recuerda el último número. Imprimir no
  // cambia el estado (eso lo hace Contabilizar) ni guarda el borrador: el detalle sigue abierto.
  function handleImpreso(hojas, porEmail) {
    setUltimoImpreso(soloDigitos(hojas[hojas.length - 1].numero));
    setImprimirDoc(null);
    toast(`${hojas.length === 1 ? `Documento ${hojas[0].numero} enviado` : `${hojas.length} documentos enviados`} a impresión.${porEmail ? ' El envío por email está en desarrollo.' : ''}`);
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
      // Abre la ventana "Impresión" (no cambia el estado del documento).
      if (!esImprimible(d)) toast('Agrega al menos un detalle para imprimir.');
      else setImprimirDoc(d);
    } else if (accion === 'guardar') {
      guardarBorrador();
    } else if (accion === 'contabilizar') {
      pedirContabilizar(d);
    } else {
      toast(ACCION_TOAST[accion](d));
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
        onAccion={(accion, d) => handleAccionDetalle(accion, d)}
      />

      <TablePagination
        page={paginaActual}
        pageSize={pageSize}
        total={documentos.length}
        onChangePage={setPage}
        onChangePageSize={(n) => { setPageSize(n); setPage(1); }}
        itemLabel="documentos"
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
          <Button variant="secondary" icon={LuDownload} onClick={handleExportar} disabled={documentos.length === 0}>
            Exportar
          </Button>
          <Button icon={LuPlus} onClick={() => setNuevoAbierto(true)}>
            Nuevo documento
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
            label="Redimensionar lista de documentos y detalle"
            top={lista}
            bottom={<DocumentoDetalle key={seleccionado?.numero ?? 'vacio'} documento={seleccionado} />}
          />
        ) : lista}
      </div>

      {nuevoAbierto && (
        <NuevoDocumentoModal hoy={hoy} onClose={() => setNuevoAbierto(false)} onGuardar={handleGuardarNuevo} onAviso={toast} />
      )}

      <DocumentoDetalleModal
        documento={detalleDoc}
        onClose={cerrarDetalle}
        sucio={borradorSucio}
        onAccion={handleAccionDetalle}
      />

      {confirmarCierre && (
        <DescartarDocumentoModal
          titulo="¿Descartar los cambios?"
          descripcion={`El documento ${borrador.numero} tiene cambios sin guardar. Si cierras, se perderán.`}
          onSeguir={() => setConfirmarCierre(false)}
          onDescartar={descartarBorrador}
        />
      )}

      {importarAbierto && (
        <ImportarDocumentosModal
          existentes={todos}
          onClose={() => setImportarAbierto(false)}
          onImportar={handleImportar}
        />
      )}

      {editarDoc && (
        <NuevoDocumentoModal
          hoy={hoy}
          documento={editarDoc}
          onClose={() => setEditarNumero(null)}
          onGuardar={handleGuardarEdicion}
          onAviso={toast}
        />
      )}

      {itemDoc && (
        <ItemDocumentoModal
          documento={itemDoc}
          item={itemEditando}
          onClose={cerrarItemModal}
          onGuardar={handleGuardarItem}
          onAviso={toast}
        />
      )}

      {imprimirDoc && (
        <ImpresionDocumentosModal
          documento={imprimirDoc}
          documentos={todos}
          ultimoImpreso={ultimoImpreso}
          onImpreso={handleImpreso}
          onClose={() => setImprimirDoc(null)}
        />
      )}

      <ConfirmarEliminarItemModal
        documento={eliminarDoc}
        item={eliminar?.item ?? null}
        onConfirm={handleEliminarItem}
        onClose={() => setEliminar(null)}
      />

      <ContabilizarDocumentoModal
        documento={docDe(contabilizarNumero)}
        sucio={borradorSucio && borrador.numero === contabilizarNumero}
        onConfirm={contabilizar}
        onClose={() => setContabilizarNumero(null)}
      />

      <div className={`dpp-toast${aviso ? ' show' : ''}`} role="status" aria-live="polite">
        <span className="dpp-toast-dot" aria-hidden="true"></span>
        <span>{aviso}</span>
      </div>
    </>
  );
}
