'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { LuDownload, LuPlus, LuPrinter } from 'react-icons/lu';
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
import ConfirmarEliminarItemModal from '../ConfirmarEliminarItemModal/ConfirmarEliminarItemModal';
import ImpresionDocumentosModal from '../ImpresionDocumentosModal/ImpresionDocumentosModal';
import { esImprimible, imprimirDocumento, soloDigitos } from '@/hooks/DocumentosPorPagar/impresion';
import { quitarItem, reemplazarItem } from '@/hooks/DocumentosPorPagar/itemDocumento';
import { DOCUMENTOS, ESTADO_LABEL } from '@/hooks/DocumentosPorPagar/mockCatalogo';
import {
  ESTADO_FILTER_OPTIONS, FILTROS_INICIALES, filtrarDocumentos,
} from '@/hooks/DocumentosPorPagar/filtros';
import { hoyISO } from '@/hooks/DocumentosPorPagar/formato';
import { actualizarDocumento, construirDocumento, siguienteNumero } from '@/hooks/DocumentosPorPagar/nuevoDocumento';
import {
  SPLIT_RATIO_DEFAULT, setSplitRatio, setVistaModo, useSplitRatio, useVistaModo,
} from '@/hooks/DocumentosPorPagar/vistaPrefs';

const ACCION_TOAST = {
  imprimir: (d) => `Imprimir el documento ${d.numero} (en desarrollo).`,
  confirmar: (d) => `Confirmar el documento ${d.numero} (en desarrollo).`,
  anular: (d) => `Anular el documento ${d.numero} (en desarrollo).`,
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
  const [detalleNumero, setDetalleNumero] = useState(null);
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
  // Borradores editados en esta sesión, por número (reemplazan al original).
  const [editados, setEditados] = useState({});
  const [editarNumero, setEditarNumero] = useState(null);
  // Documento con el que se abrió la ventana "Impresión" (null = cerrada) y el último número impreso.
  const [imprimirDoc, setImprimirDoc] = useState(null);
  const [ultimoImpreso, setUltimoImpreso] = useState('');
  const modo = useVistaModo();
  const splitRatio = useSplitRatio();
  const dividida = modo === 'dividida';
  // "Hoy" se fija una vez al montar (para "Del día" y los vencimientos).
  const [hoy] = useState(hoyISO);

  const todos = useMemo(
    () => [...creados, ...DOCUMENTOS]
      .map((d) => editados[d.numero] ?? d)
      .map((d) => (itemsPorDoc[d.numero] ? { ...d, items: itemsPorDoc[d.numero] } : d)),
    [creados, editados, itemsPorDoc],
  );
  const editarDoc = todos.find((d) => d.numero === editarNumero) ?? null;
  const detalleDoc = todos.find((d) => d.numero === detalleNumero) ?? null;
  const itemDoc = todos.find((d) => d.numero === itemDocNumero) ?? null;
  const eliminarDoc = todos.find((d) => d.numero === eliminar?.numero) ?? null;

  // Conteos de los chips de estado: respetan el resto de filtros activos.
  const counts = useMemo(() => {
    const base = filtrarDocumentos(todos, filtros, hoy, 'estado');
    return Object.fromEntries(ESTADO_FILTER_OPTIONS.map((o) => [
      o.value, o.value === 'todos' ? base.length : base.filter((d) => d.estado === o.value).length,
    ]));
  }, [todos, filtros, hoy]);

  const documentos = useMemo(() => filtrarDocumentos(todos, filtros, hoy), [todos, filtros, hoy]);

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
    else setDetalleNumero(numero);
  }

  // Aviso propio de la pantalla (window.ncToast es de otro módulo y aquí no existe).
  function toast(msg) {
    setAviso(msg);
    window.clearTimeout(avisoTimer.current);
    avisoTimer.current = window.setTimeout(() => setAviso(null), 2600);
  }
  useEffect(() => () => window.clearTimeout(avisoTimer.current), []);

  // Guarda el borrador, lo deja primero en la lista y lo selecciona.
  function handleGuardarNuevo(form) {
    const nuevo = construirDocumento(form, siguienteNumero(todos));
    setCreados((c) => [nuevo, ...c]);
    setFiltros(FILTROS_INICIALES);
    setPage(1);
    setSeleccionadoId(nuevo.numero);
    setNuevoAbierto(false);
    toast(`Documento ${nuevo.numero} guardado como borrador.`);
  }

  function handleGuardarEdicion(form) {
    setEditados((m) => ({ ...m, [editarDoc.numero]: actualizarDocumento(editarDoc, form) }));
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
    setItemsPorDoc((m) => ({
      ...m,
      [itemDocNumero]: editando ? reemplazarItem(itemDoc.items, item) : [...itemDoc.items, item],
    }));
    cerrarItemModal();
    toast(`Ítem ${item.item} ${editando ? 'actualizado en' : 'agregado al'} documento ${itemDocNumero}.`);
  }

  function handleEliminarItem(documento, item) {
    setItemsPorDoc((m) => ({ ...m, [documento.numero]: quitarItem(documento.items, item.item) }));
    setEliminar(null);
    toast(`Ítem ${item.item} eliminado del documento ${documento.numero}.`);
  }

  // Se cerró el diálogo de impresión del sistema: los borradores pasan a impreso (ya no se
  // pueden modificar), se recuerda el último número y se cierra también el detalle.
  function handleImpreso(hojas, porEmail) {
    setEditados((m) => Object.fromEntries([
      ...Object.entries(m),
      ...hojas.map((h) => [h.numero, imprimirDocumento(m[h.numero] ?? h)]),
    ]));
    setUltimoImpreso(soloDigitos(hojas[hojas.length - 1].numero));
    setImprimirDoc(null);
    setDetalleNumero(null);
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
      // Abre la ventana "Impresión"; el borrador pasa a "impreso" al cerrarse el diálogo del sistema.
      if (!esImprimible(d)) toast(d.items.length === 0 ? 'Agrega al menos un detalle para imprimir.' : `El documento ${d.numero} está ${ESTADO_LABEL[d.estado].toLowerCase()} y no se puede imprimir.`);
      else setImprimirDoc(d);
    } else if (accion === 'guardar') {
      // Los cambios del borrador (ítems, edición) ya viven en memoria: guardar confirma y cierra.
      setDetalleNumero(null);
      toast(`Documento ${d.numero} guardado como borrador.`);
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
          <Button variant="secondary" icon={LuPrinter} onClick={() => toast('Imprimir el catálogo (en desarrollo).')}>
            Imprimir
          </Button>
          <Button variant="secondary" icon={LuDownload} onClick={() => toast('Exportar el catálogo (en desarrollo).')}>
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
        onClose={() => setDetalleNumero(null)}
        onAccion={handleAccionDetalle}
      />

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

      <div className={`dpp-toast${aviso ? ' show' : ''}`} role="status" aria-live="polite">
        <span className="dpp-toast-dot" aria-hidden="true"></span>
        <span>{aviso}</span>
      </div>
    </>
  );
}
