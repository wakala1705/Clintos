'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { LuPlus } from 'react-icons/lu';
import './PagosCuentasPorPagar.css';
import Button from '@/Components/Button/Button';
import SplitPane from '@/Components/SplitPane/SplitPane';
import TablePagination from '@/Components/TablePagination/TablePagination';
import ComprobantesToolbar from '../ComprobantesToolbar/ComprobantesToolbar';
import ComprobantesTable from '../ComprobantesTable/ComprobantesTable';
import ComprobanteDetalle from '../ComprobanteDetalle/ComprobanteDetalle';
import ComprobanteDetalleModal from '../ComprobanteDetalleModal/ComprobanteDetalleModal';
import NuevoComprobanteModal from '../NuevoComprobanteModal/NuevoComprobanteModal';
import DetalleDocPagarModal from '../DetalleDocPagarModal/DetalleDocPagarModal';
import SeleccionarDocumentoPagarModal from '../SeleccionarDocumentoPagarModal/SeleccionarDocumentoPagarModal';
import ConfirmarDescartarCambiosModal from '../ConfirmarDescartarCambiosModal/ConfirmarDescartarCambiosModal';
import ConfirmarEliminarDetalleModal from '../ConfirmarEliminarDetalleModal/ConfirmarEliminarDetalleModal';
import ConfirmarContabilizarModal from '../ConfirmarContabilizarModal/ConfirmarContabilizarModal';
import HojaComprobantes from '../HojaComprobantes/HojaComprobantes';
import { actualizarComprobantes, useComprobantes } from '@/hooks/ComprobantesEgreso/useComprobantes';
import { useFacturasConPagos } from '@/hooks/ContabilidadPagos/useFacturasConPagos';
import { useLiquidacionesConPagos } from '@/hooks/ContabilidadPagos/useLiquidacionesConPagos';
import { problemasDePago } from '@/hooks/ContabilidadPagos/pagosFacturas';
import { reemplazarPorNumero } from '@/hooks/SessionStore/listas';
import {
  alternar, alternarTodos, comprobantesMarcados, resumenSeleccion,
} from '@/hooks/ComprobantesEgreso/seleccion';
import {
  ESTADO_FILTER_OPTIONS, FILTROS_INICIALES, filtrarComprobantes,
} from '@/hooks/ComprobantesEgreso/filtros';
import { eliminarFilaDetalle } from '@/hooks/ComprobantesEgreso/eliminarDetalle';
import { contabilizar } from '@/hooks/ComprobantesEgreso/impresion';
import { admiteCambios } from '@/hooks/ComprobantesEgreso/estados';
import {
  agregarDocumentos, agregarFilaDocPagar, claveDoc, formularioDesdeFila, numeroEnGrilla, reemplazarFilaDocPagar,
} from '@/hooks/ComprobantesEgreso/detalleDocPagar';
import { hoyISO } from '@/hooks/DocumentosPorPagar/formato';
import { actualizarComprobante, siguienteNumero } from '@/hooks/ComprobantesEgreso/nuevoComprobante';
import { crearComprobante } from '@/hooks/ComprobantesEgreso/encabezadosService';
import {
  SPLIT_RATIO_DEFAULT, setColumnasVisibles, setSplitRatio, setVistaModo,
  useColumnasVisibles, useSplitRatio, useVistaModo,
} from '@/hooks/ComprobantesEgreso/vistaPrefs';
import { COLUMNAS_DEFAULT, COLUMNAS_OPCIONALES, toggleColumna } from '@/hooks/ComprobantesEgreso/columnas';

// Claves (prefijo:número) de los DP y LQ del comprobante, sin la fila que se está editando.
function clavesUsadas(c, { item, inicial }) {
  const lista = inicial.prefijo === 'LQ' ? 'liquidaciones' : 'docsPorPagar';
  const dp = c.docsPorPagar.filter((f) => !(lista === 'docsPorPagar' && f.item === item)).map((f) => claveDoc('DP', f.doc));
  const lq = c.liquidaciones.filter((f) => !(lista === 'liquidaciones' && f.item === item)).map((f) => claveDoc('LQ', f.liquidacion));
  return [...dp, ...lq];
}

const ACCION_TOAST = {
  editado: (c) => `Comprobante ${c.numero} actualizado.`,
  editarDetalle: (c, d) => `Editar el ítem ${d.fila.item} del comprobante ${c.numero} (en desarrollo).`,
  detalleGuardado: (c, item) => `Ítem ${item} guardado en el comprobante ${c.numero}.`,
  eliminarDetalle: (c, d) => `Ítem ${d.fila.item} eliminado del comprobante ${c.numero}.`,
};

// Contenido de /contabilidad/comprobantes-de-egreso/pagos-cuentas-por-pagar.
// Dos modos de vista (recordados, como en Documentos por pagar): "lista" (la tabla
// ocupa todo y "Ver detalle" / click en la fila abre un modal) y "dividida" (lista
// arriba y detalle del seleccionado abajo, con divisor arrastrable). En ambos la
// página no scrollea: cada panel maneja su propio scroll. Como en Documentos por pagar, el
// detalle de abajo (Dividida) es solo lectura: los ítems se agregan, editan y eliminan en el
// modal de detalle, que abre el ojo "Ver detalle" en los dos modos (un solo modelo de
// guardado: cambios pendientes hasta "Guardar"). Editar / Contabilizar / Imprimir viven
// también en el menú "⋯" de cada fila. Imprimir no cambia el estado: solo se imprime lo
// contabilizado.
export default function PagosCuentasPorPagar({ seccion }) {
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [seleccionadoId, setSeleccionadoId] = useState(null);
  // Borrador del comprobante abierto en el modal de detalle (null = cerrado): sus cambios (nuevo,
  // editar, eliminar ítems) solo pasan al almacén al pulsar Guardar (que no cierra el modal);
  // cerrar con cambios sin guardar pide confirmación y los descarta.
  const [borrador, setBorrador] = useState(null);
  const modo = useVistaModo();
  const splitRatio = useSplitRatio();
  const dividida = modo === 'dividida';
  const columnas = useColumnasVisibles();
  const opcionesColumnas = COLUMNAS_OPCIONALES.map((o) => ({ ...o, visible: columnas[o.id] }));
  const [aviso, setAviso] = useState(null);
  const avisoTimer = useRef(null);
  // "Hoy" se fija una vez al montar (para "Solo del día").
  const [hoy] = useState(hoyISO);
  const [nuevoAbierto, setNuevoAbierto] = useState(false);
  // Hora de apertura del formulario (se fija al abrirlo, para el campo "Hora").
  const [horaNuevo, setHoraNuevo] = useState('');
  // Comprobante abierto en el formulario en modo edición (null = ninguno).
  const [editando, setEditando] = useState(null);
  // Comprobantes compartidos (comprobantesStore): se conservan al cambiar de ruta, y al
  // contabilizar uno sus pagos se ven en las facturas de Documentos por pagar.
  const todos = useComprobantes();
  const guardarComprobante = (c) => actualizarComprobantes((cs) => reemplazarPorNumero(cs, [c]));
  // Facturas por pagar con lo ya pagado (para el saldo vigente y el control al contabilizar).
  const facturas = useFacturasConPagos();
  const liquidaciones = useLiquidacionesConPagos();
  // Todo lo que un comprobante puede pagar (sus números no se repiten: las liquidaciones llevan "L").
  const documentos = useMemo(() => [...facturas, ...liquidaciones], [facturas, liquidaciones]);

  // Conteos de los chips de estado: respetan el resto de filtros activos.
  const counts = useMemo(() => {
    const base = filtrarComprobantes(todos, filtros, hoy, 'estado');
    return Object.fromEntries(ESTADO_FILTER_OPTIONS.map((o) => [
      o.value, o.value === 'todos' ? base.length : base.filter((c) => c.estado === o.value).length,
    ]));
  }, [todos, filtros, hoy]);

  const comprobantes = useMemo(() => filtrarComprobantes(todos, filtros, hoy), [todos, filtros, hoy]);

  const totalPages = Math.max(1, Math.ceil(comprobantes.length / pageSize));
  const paginaActual = Math.min(page, totalPages);
  const visibles = comprobantes.slice((paginaActual - 1) * pageSize, paginaActual * pageSize);
  // Si el seleccionado ya no está en la página visible, se muestra el primero.
  const seleccionado = visibles.find((c) => c.numero === seleccionadoId) ?? visibles[0] ?? null;

  const detalleComprobante = borrador;
  // Versión vigente de un comprobante: el borrador si es el del modal, si no lo ya guardado.
  const vigente = (c) => (borrador?.numero === c.numero ? borrador : todos.find((x) => x.numero === c.numero) ?? c);
  // Aplica un cambio al borrador (modal abierto en ese comprobante) o directo al almacén.
  function aplicar(c, cambiar) {
    if (borrador?.numero === c.numero) setBorrador(cambiar(borrador));
    else guardarComprobante(cambiar(vigente(c)));
  }
  const borradorSucio = borrador !== null && borrador !== (todos.find((c) => c.numero === borrador.numero) ?? null);
  function abrirDetalle(numero) {
    setBorrador(todos.find((c) => c.numero === numero) ?? null);
  }
  // Cerrar con cambios pide confirmación; sin cambios cierra directo.
  const [confirmarCierre, setConfirmarCierre] = useState(false);
  function cerrarDetalle() {
    if (borradorSucio) setConfirmarCierre(true);
    else setBorrador(null);
  }
  function descartarBorrador() {
    toast(`Cambios del comprobante ${borrador.numero} descartados.`);
    setConfirmarCierre(false);
    setBorrador(null);
  }
  // Guardar no cierra el detalle (como en Anticipos y Documentos por pagar): el borrador pasa a
  // ser lo guardado, así deja de estar "sucio" y se puede seguir agregando detalle o contabilizar.
  function guardarBorrador() {
    guardarComprobante(borrador);
    toast(`Comprobante ${borrador.numero} guardado.`);
  }

  // En lista, seleccionar = abrir el detalle en un modal; en dividida, mostrarlo abajo.
  function handleSeleccionar(numero) {
    if (dividida) setSeleccionadoId(numero);
    else abrirDetalle(numero);
  }

  // Cualquier cambio de filtro vuelve a la primera página.
  function handleFiltroChange(patch) {
    setFiltros((f) => ({ ...f, ...patch }));
    setPage(1);
  }

  // Aviso propio de la pantalla (window.ncToast es de otro módulo y aquí no existe).
  function toast(msg) {
    setAviso(msg);
    window.clearTimeout(avisoTimer.current);
    avisoTimer.current = window.setTimeout(() => setAviso(null), 2600);
  }
  useEffect(() => () => window.clearTimeout(avisoTimer.current), []);

  // Eliminar una fila del detalle pide confirmación; el resto de acciones solo avisan.
  const [eliminar, setEliminar] = useState(null); // { comprobante, fila } | null
  // Formulario para editar un documento o liquidación del comprobante: { comprobante, item, inicial } | null
  const [formDetalle, setFormDetalle] = useState(null);
  // Se cerró el diálogo de impresión del sistema: se avisa.
  // Imprimir NO contabiliza (antes sí, y el navegador no distingue imprimir de cancelar:
  // cancelar también contabilizaba). Solo se imprimen comprobantes ya contabilizados.
  function handleImpreso(c) {
    setImprimiendo(null);
    toast(`Comprobante ${c.numero} enviado a impresión.`);
  }

  // Comprobante que se está imprimiendo (null = nada): hoja imprimible + diálogo del sistema,
  // directo, sin ventana propia (no hay rango por número; el lote es "Exportar PDF" de lo marcado).
  const [imprimiendo, setImprimiendo] = useState(null);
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
  // Guarda el detalle sobre la versión vigente del comprobante (los totales se recalculan solos).
  function guardarDetalle(form) {
    const { comprobante: c, item } = formDetalle;
    const base = vigente(c);
    const nuevo = item ? reemplazarFilaDocPagar(base, item, form) : agregarFilaDocPagar(base, form);
    aplicar(c, () => nuevo);
    setFormDetalle(null);
    // El número que se ve en la grilla, no el de su lista (DP y LQ se numeran seguidos).
    toast(ACCION_TOAST.detalleGuardado(c, numeroEnGrilla(base, form.prefijo, item)));
  }
  // Catálogo con selección múltiple ("Agregar documentos" / "Agregar liquidación"):
  // { comprobante, clase: 'documento' | 'liquidacion' } | null.
  const [agregandoDocs, setAgregandoDocs] = useState(null);
  function agregarDocs(elegidos) {
    const { comprobante: c, clase } = agregandoDocs;
    aplicar(c, (v) => agregarDocumentos(v, elegidos));
    setAgregandoDocs(null);
    const n = elegidos.length;
    const que = clase === 'liquidacion'
      ? (n === 1 ? `Liquidación ${elegidos[0].numero} agregada` : `${n} liquidaciones agregadas`)
      : (n === 1 ? `Documento ${elegidos[0].numero} agregado` : `${n} documentos agregados`);
    toast(`${que} al comprobante ${c.numero}.`);
  }
  // `detalle` = { tab, fila } en las acciones por fila del detalle.
  function handleAccion(accion, c, detalle) {
    if (accion === 'imprimir') {
      // Solo se imprimen comprobantes contabilizados (imprimir no contabiliza).
      if (admiteCambios(c)) toast('Contabiliza el comprobante para imprimirlo.');
      else setImprimiendo(c);
    }
    else if (accion === 'contabilizar') setContabilizarNum(c.numero);
    else if (accion === 'editar') setEditando(c);
    else if (accion === 'eliminarDetalle') setEliminar({ comprobante: c, ...detalle });
    else if (accion === 'agregarDocumentos') setAgregandoDocs({ comprobante: c, clase: 'documento' });
    else if (accion === 'nuevoDetalle') setAgregandoDocs({ comprobante: c, clase: 'liquidacion' });
    else if (accion === 'editarDetalle' && detalle.fila.origen) {
      // Solo las filas DP / LQ tienen formulario; el resto de pestañas aún avisa.
      const { origen, itemOrigen } = detalle.fila;
      const fila = c[origen].find((f) => f.item === itemOrigen);
      setFormDetalle({ comprobante: c, item: fila.item, inicial: formularioDesdeFila(fila, origen, documentos) });
    } else toast(ACCION_TOAST[accion](c, detalle));
  }
  // Contabilizar pide confirmación primero (el cambio de estado es definitivo). Se contabiliza
  // lo que se ve: si es el del modal de detalle, incluye sus cambios sin guardar.
  const [contabilizarNum, setContabilizarNum] = useState(null);
  const porContabilizar = contabilizarNum
    ? (borrador?.numero === contabilizarNum ? borrador : todos.find((c) => c.numero === contabilizarNum) ?? null)
    : null;
  // Facturas que impiden contabilizarlo (sin saldo suficiente, anuladas o en borrador).
  const problemas = porContabilizar ? problemasDePago(porContabilizar, facturas, liquidaciones) : [];
  function confirmarContabilizar(c) {
    if (problemasDePago(c, facturas, liquidaciones).length > 0) return;
    guardarComprobante(contabilizar(c));
    setContabilizarNum(null);
    if (borrador?.numero === c.numero) setBorrador(null);
    toast(`Comprobante ${c.numero} contabilizado.`);
  }
  // Quita la fila del comprobante; los totales salen de calcularTotales y se recalculan solos.
  function confirmarEliminar() {
    const { comprobante: c, tab, fila } = eliminar;
    aplicar(c, (v) => eliminarFilaDetalle(v, tab, fila));
    setEliminar(null);
    toast(ACCION_TOAST.eliminarDetalle(c, { fila }));
  }

  // Selección múltiple (casillas de la tabla): Set de números, se conserva al paginar y
  // filtrar. El resumen suma la versión vigente de cada comprobante marcado.
  const [marcados, setMarcados] = useState(() => new Set());
  const resumen = useMemo(() => resumenSeleccion(todos, marcados), [todos, marcados]);

  // Exportar PDF de lo marcado: monta la hoja imprimible (una portada con la relación y el
  // total + una página por comprobante) y abre el diálogo de impresión del sistema, donde se
  // elige "Guardar como PDF" o una impresora. A diferencia de "Imprimir" (menú de la fila),
  // exportar no cambia el estado de los comprobantes.
  const [exportando, setExportando] = useState(null); // comprobantes | null
  useEffect(() => {
    if (!exportando) return undefined;
    const tituloAnterior = document.title;
    // El título del documento es el nombre sugerido del PDF.
    document.title = `Comprobantes de egreso (${exportando.length})`;
    const alTerminar = () => setExportando(null);
    window.addEventListener('afterprint', alTerminar, { once: true });
    const timer = window.setTimeout(() => window.print(), 50);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('afterprint', alTerminar);
      document.title = tituloAnterior;
    };
  }, [exportando]);
  function exportarSeleccion() {
    setExportando(comprobantesMarcados(todos, marcados));
  }

  function abrirNuevo() {
    setHoraNuevo(new Date().toTimeString().slice(0, 5));
    setNuevoAbierto(true);
  }

  // Guarda el comprobante, lo deja primero en la lista y lo selecciona. Como en Documentos por
  // pagar, abre de inmediato el modal de detalle (en los dos modos) para agregarle sus ítems. Es asíncrono como lo será con backend: mientras
  // espera, el formulario muestra "Guardando…"; si falla, el error lo muestra él.
  async function handleGuardarNuevo(form) {
    const nuevo = await crearComprobante(form, todos);
    actualizarComprobantes((cs) => [nuevo, ...cs]);
    setFiltros(FILTROS_INICIALES);
    setPage(1);
    setSeleccionadoId(nuevo.numero);
    setNuevoAbierto(false);
    setBorrador(nuevo);
    toast(`Comprobante ${nuevo.numero} guardado. Agrégale los documentos a pagar.`);
  }

  function handleGuardarEdicion(form) {
    const c = editando;
    aplicar(c, (v) => actualizarComprobante(v, form));
    setEditando(null);
    toast(ACCION_TOAST.editado(c));
  }

  const lista = (
    <>
      <ComprobantesTable
        comprobantes={visibles}
        seleccionadoId={dividida ? seleccionado?.numero ?? null : null}
        onSeleccionar={handleSeleccionar}
        onVerDetalle={abrirDetalle}
        onAccion={handleAccion}
        columnas={columnas}
        marcados={marcados}
        onMarcar={(numero) => setMarcados((m) => alternar(m, numero))}
        onMarcarTodos={() => setMarcados((m) => alternarTodos(m, visibles))}
        resumen={resumen}
        onExportar={exportarSeleccion}
        onQuitarSeleccion={() => setMarcados(new Set())}
      />

      <TablePagination
        page={paginaActual}
        pageSize={pageSize}
        total={comprobantes.length}
        onChangePage={setPage}
        onChangePageSize={(n) => { setPageSize(n); setPage(1); }}
        itemLabel="comprobantes"
      />
    </>
  );

  return (
    <>
      <div className="ce-page-head">
        <div>
          <h1>{seccion.title}</h1>
          <p>{seccion.description}</p>
        </div>
        <div className="ce-page-head-actions">
          <Button icon={LuPlus} onClick={abrirNuevo}>
            Nuevo comprobante
          </Button>
        </div>
      </div>

      <div className="ce-card ce-card-lista">
        <ComprobantesToolbar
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
            label="Redimensionar lista de comprobantes y detalle"
            top={lista}
            bottom={<ComprobanteDetalle key={seleccionado?.numero ?? 'vacio'} comprobante={seleccionado} facturas={documentos} hoy={hoy} />}
          />
        ) : lista}
      </div>

      <ComprobanteDetalleModal
        comprobante={detalleComprobante}
        facturas={documentos}
        hoy={hoy}
        onClose={cerrarDetalle}
        sucio={borradorSucio}
        onGuardar={guardarBorrador}
        onAccion={handleAccion}
      />

      <ConfirmarDescartarCambiosModal
        comprobante={confirmarCierre ? borrador : null}
        onDescartar={descartarBorrador}
        onSeguir={() => setConfirmarCierre(false)}
      />

      {formDetalle && (
        <DetalleDocPagarModal
          key={`${formDetalle.comprobante.numero}-${formDetalle.item ?? 'nuevo'}`}
          comprobante={formDetalle.comprobante}
          item={formDetalle.item}
          inicial={formDetalle.inicial}
          otrosDocs={clavesUsadas(vigente(formDetalle.comprobante), formDetalle)}
          onGuardar={guardarDetalle}
          onClose={() => setFormDetalle(null)}
        />
      )}

      {agregandoDocs && (
        <SeleccionarDocumentoPagarModal
          multiple
          clase={agregandoDocs.clase}
          idTercero={agregandoDocs.comprobante.idTercero}
          razonSocial={agregandoDocs.comprobante.razonSocial}
          excluidos={agregandoDocs.clase === 'liquidacion'
            ? vigente(agregandoDocs.comprobante).liquidaciones.map((f) => f.liquidacion)
            : vigente(agregandoDocs.comprobante).docsPorPagar.map((f) => f.doc)}
          onSelect={agregarDocs}
          onClose={() => setAgregandoDocs(null)}
        />
      )}

      <ConfirmarEliminarDetalleModal
        comprobante={eliminar?.comprobante}
        fila={eliminar?.fila}
        onConfirm={confirmarEliminar}
        onClose={() => setEliminar(null)}
      />

      <ConfirmarContabilizarModal
        comprobante={porContabilizar}
        problemas={problemas}
        sucio={borradorSucio && borrador?.numero === contabilizarNum}
        onConfirm={confirmarContabilizar}
        onClose={() => setContabilizarNum(null)}
      />

      {nuevoAbierto && (
        <NuevoComprobanteModal
          hoy={hoy}
          hora={horaNuevo}
          numero={siguienteNumero(todos)}
          onClose={() => setNuevoAbierto(false)}
          onGuardar={handleGuardarNuevo}
          onAviso={toast}
        />
      )}

      {editando && (
        <NuevoComprobanteModal
          key={editando.numero}
          comprobante={editando}
          hoy={hoy}
          hora={horaNuevo}
          numero={editando.numero}
          onClose={() => setEditando(null)}
          onGuardar={handleGuardarEdicion}
          onAviso={toast}
        />
      )}

      {imprimiendo && <HojaComprobantes comprobantes={[imprimiendo]} />}
      {exportando && <HojaComprobantes comprobantes={exportando} relacion />}

      <div className={`ce-toast${aviso ? ' show' : ''}`} role="status" aria-live="polite">
        <span className="ce-toast-dot" aria-hidden="true"></span>
        <span>{aviso}</span>
      </div>
    </>
  );
}
