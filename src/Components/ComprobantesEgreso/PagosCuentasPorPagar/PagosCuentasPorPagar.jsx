'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { LuPencil, LuPlus, LuPrinter } from 'react-icons/lu';
import './PagosCuentasPorPagar.css';
import Button from '@/Components/Button/Button';
import SplitPane from '@/Components/SplitPane/SplitPane';
import TablePagination from '@/Components/TablePagination/TablePagination';
import ComprobantesToolbar from '../ComprobantesToolbar/ComprobantesToolbar';
import ComprobantesTable from '../ComprobantesTable/ComprobantesTable';
import ComprobanteDetalle from '../ComprobanteDetalle/ComprobanteDetalle';
import ComprobanteDetalleModal from '../ComprobanteDetalleModal/ComprobanteDetalleModal';
import NuevoComprobanteModal from '../NuevoComprobanteModal/NuevoComprobanteModal';
import { COMPROBANTES } from '@/hooks/ComprobantesEgreso/mockComprobantes';
import {
  ESTADO_FILTER_OPTIONS, FILTROS_INICIALES, filtrarComprobantes,
} from '@/hooks/ComprobantesEgreso/filtros';
import { hoyISO } from '@/hooks/DocumentosPorPagar/formato';
import { construirComprobante, siguienteNumero } from '@/hooks/ComprobantesEgreso/nuevoComprobante';
import {
  SPLIT_RATIO_DEFAULT, setSplitRatio, setVistaModo, useSplitRatio, useVistaModo,
} from '@/hooks/ComprobantesEgreso/vistaPrefs';

const ACCION_TOAST = {
  imprimir: (c) => `Imprimir el comprobante ${c.numero} (en desarrollo).`,
  editar: (c) => `Editar el comprobante ${c.numero} (en desarrollo).`,
  nuevoDetalle: (c) => `Nuevo detalle para el comprobante ${c.numero} (en desarrollo).`,
  anular: (c) => `Anular el comprobante ${c.numero} (en desarrollo).`,
};

// Contenido de /contabilidad/comprobantes-de-egreso/pagos-cuentas-por-pagar.
// Dos modos de vista (recordados, como en Documentos por pagar): "lista" (la tabla
// ocupa todo y "Ver detalle" / click en la fila abre un modal) y "dividida" (lista
// arriba y detalle del seleccionado abajo, con divisor arrastrable). En ambos la
// página no scrollea: cada panel maneja su propio scroll. Solo lectura (datos en
// memoria); Nuevo / Editar / Anular / Imprimir son placeholders con aviso.
export default function PagosCuentasPorPagar({ seccion }) {
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [seleccionadoId, setSeleccionadoId] = useState(null);
  const [detalleNumero, setDetalleNumero] = useState(null);
  const modo = useVistaModo();
  const splitRatio = useSplitRatio();
  const dividida = modo === 'dividida';
  const [aviso, setAviso] = useState(null);
  const avisoTimer = useRef(null);
  // "Hoy" se fija una vez al montar (para "Solo del día").
  const [hoy] = useState(hoyISO);
  // Comprobantes creados en esta sesión (sin backend: viven solo en memoria).
  const [creados, setCreados] = useState([]);
  const [nuevoAbierto, setNuevoAbierto] = useState(false);
  // Hora de apertura del formulario (se fija al abrirlo, para el campo "Hora").
  const [horaNuevo, setHoraNuevo] = useState('');
  const todos = useMemo(() => [...creados, ...COMPROBANTES], [creados]);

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

  const detalleComprobante = todos.find((c) => c.numero === detalleNumero) ?? null;
  // Los botones del encabezado actúan sobre el seleccionado: solo existe en el modo dividido.
  const activo = dividida ? seleccionado : null;

  // En lista, seleccionar = abrir el detalle en un modal; en dividida, mostrarlo abajo.
  function handleSeleccionar(numero) {
    if (dividida) setSeleccionadoId(numero);
    else setDetalleNumero(numero);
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

  function abrirNuevo() {
    setHoraNuevo(new Date().toTimeString().slice(0, 5));
    setNuevoAbierto(true);
  }

  // Guarda el comprobante, lo deja primero en la lista y lo selecciona.
  function handleGuardarNuevo(form) {
    const nuevo = construirComprobante(form, siguienteNumero(todos));
    setCreados((c) => [nuevo, ...c]);
    setFiltros(FILTROS_INICIALES);
    setPage(1);
    setSeleccionadoId(nuevo.numero);
    setNuevoAbierto(false);
    toast(`Comprobante ${nuevo.numero} guardado.`);
  }

  const lista = (
    <>
      <ComprobantesTable
        comprobantes={visibles}
        seleccionadoId={dividida ? seleccionado?.numero ?? null : null}
        onSeleccionar={handleSeleccionar}
        onAccion={(accion, c) => toast(ACCION_TOAST[accion](c))}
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
          <Button variant="secondary" icon={LuPrinter} disabled={!activo} title={activo ? undefined : 'Selecciona un comprobante en la vista dividida'} onClick={() => toast(ACCION_TOAST.imprimir(activo))}>
            Imprimir
          </Button>
          <Button variant="secondary" icon={LuPencil} disabled={!activo || activo.estado === 'anulado'} title={activo ? undefined : 'Selecciona un comprobante en la vista dividida'} onClick={() => toast(ACCION_TOAST.editar(activo))}>
            Editar
          </Button>
          <Button icon={LuPlus} onClick={abrirNuevo}>
            Nuevo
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
        />

        {dividida ? (
          <SplitPane
            ratio={splitRatio}
            onRatioChange={setSplitRatio}
            defaultRatio={SPLIT_RATIO_DEFAULT}
            label="Redimensionar lista de comprobantes y detalle"
            top={lista}
            bottom={<ComprobanteDetalle key={seleccionado?.numero ?? 'vacio'} comprobante={seleccionado} onNuevoDetalle={(c) => toast(ACCION_TOAST.nuevoDetalle(c))} />}
          />
        ) : lista}
      </div>

      <ComprobanteDetalleModal
        comprobante={detalleComprobante}
        onClose={() => setDetalleNumero(null)}
        onAccion={(accion, c) => toast(ACCION_TOAST[accion](c))}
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

      <div className={`ce-toast${aviso ? ' show' : ''}`} role="status" aria-live="polite">
        <span className="ce-toast-dot" aria-hidden="true"></span>
        <span>{aviso}</span>
      </div>
    </>
  );
}
