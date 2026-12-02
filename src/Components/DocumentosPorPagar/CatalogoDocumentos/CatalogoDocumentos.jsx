'use client';

import { useMemo, useState } from 'react';
import { LuDownload, LuPlus, LuPrinter } from 'react-icons/lu';
import './CatalogoDocumentos.css';
import Button from '@/Components/Button/Button';
import SplitPane from '@/Components/SplitPane/SplitPane';
import TablePagination from '@/Components/TablePagination/TablePagination';
import DocumentosToolbar from '../DocumentosToolbar/DocumentosToolbar';
import DocumentosTable from '../DocumentosTable/DocumentosTable';
import DocumentoDetalle from '../DocumentoDetalle/DocumentoDetalle';
import DocumentoDetalleModal from '../DocumentoDetalleModal/DocumentoDetalleModal';
import { DOCUMENTOS } from '@/hooks/DocumentosPorPagar/mockCatalogo';
import {
  ESTADO_FILTER_OPTIONS, FILTROS_INICIALES, filtrarDocumentos,
} from '@/hooks/DocumentosPorPagar/filtros';
import { hoyISO } from '@/hooks/DocumentosPorPagar/formato';
import {
  SPLIT_RATIO_DEFAULT, setSplitRatio, setVistaModo, useSplitRatio, useVistaModo,
} from '@/hooks/DocumentosPorPagar/vistaPrefs';

const ACCION_TOAST = {
  imprimir: (d) => `Imprimir el documento ${d.numero} (en desarrollo).`,
  editar: (d) => `Editar el documento ${d.numero} (próxima iteración).`,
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
  const [seleccionadoId, setSeleccionadoId] = useState(null);
  const [detalleDoc, setDetalleDoc] = useState(null);
  const modo = useVistaModo();
  const splitRatio = useSplitRatio();
  const dividida = modo === 'dividida';
  // "Hoy" se fija una vez al montar (para "Del día" y los vencimientos).
  const [hoy] = useState(hoyISO);

  // Conteos de los chips de estado: respetan el resto de filtros activos.
  const counts = useMemo(() => {
    const base = filtrarDocumentos(DOCUMENTOS, filtros, hoy, 'estado');
    return Object.fromEntries(ESTADO_FILTER_OPTIONS.map((o) => [
      o.value, o.value === 'todos' ? base.length : base.filter((d) => d.estado === o.value).length,
    ]));
  }, [filtros, hoy]);

  const documentos = useMemo(() => filtrarDocumentos(DOCUMENTOS, filtros, hoy), [filtros, hoy]);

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
    else setDetalleDoc(DOCUMENTOS.find((d) => d.numero === numero) ?? null);
  }

  function toast(msg) {
    window.ncToast?.(msg);
  }

  const lista = (
    <>
      <DocumentosTable
        documentos={visibles}
        seleccionadoId={dividida ? seleccionado?.numero ?? null : null}
        hoy={hoy}
        onSeleccionar={handleSeleccionar}
        onAccion={(accion, d) => toast(ACCION_TOAST[accion](d))}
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
          <Button icon={LuPlus} onClick={() => toast('Nuevo documento (próxima iteración).')}>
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

      <DocumentoDetalleModal
        documento={detalleDoc}
        onClose={() => setDetalleDoc(null)}
        onAccion={(accion, d) => toast(ACCION_TOAST[accion](d))}
      />
    </>
  );
}
