'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import './ListaDocumentos.css';
import SplitPane from '@/Components/SplitPane/SplitPane';
import TablePagination from '@/Components/TablePagination/TablePagination';
import VentaToolbar from '../VentaToolbar/VentaToolbar';
import VentaFiltrosActivos from '../VentaFiltrosActivos/VentaFiltrosActivos';
import VentaTable from '../VentaTable/VentaTable';
import VentaDetalle from '../VentaDetalle/VentaDetalle';
import VentaDetalleModal from '../VentaDetalleModal/VentaDetalleModal';
import { FILTROS_INICIALES, contarPorDian, filtrarDocumentos, vecinos } from '@/hooks/FacturasVenta/filtros';
import { COLUMNAS_DEFAULT, COLUMNAS_OPCIONALES } from '@/hooks/FacturasVenta/columnas';
import { ordenarDocumentos, siguienteOrden } from '@/hooks/FacturasVenta/orden';
import { crearFacturasVenta } from '@/hooks/FacturasVenta/mockFacturasVenta';
import {
  SPLIT_RATIO_DEFAULT, setColumnasVisibles, setSplitRatio, setVistaModo,
  useColumnasVisibles, useSplitRatio, useVistaModo,
} from '@/hooks/FacturasVenta/vistaPrefs';
import { hoyISO } from '@/hooks/DocumentosPorPagar/formato';

// Facturas y notas en una misma lista, de solo consulta (aquí no se crean facturas).
// "Lista" (por defecto): el detalle va en un modal; "Dividida": detalle del seleccionado debajo.
export default function ListaDocumentos() {
  const [hoy] = useState(hoyISO);
  const [todos] = useState(() => crearFacturasVenta(hoy));
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [orden, setOrden] = useState(null); // { campo, dir }; null = de la más reciente a la más antigua
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [seleccionadoId, setSeleccionadoId] = useState(null);
  const [modalId, setModalId] = useState(null);
  const [aviso, setAviso] = useState(null);
  const avisoTimer = useRef(null);
  const dividida = useVistaModo() === 'dividida';
  const splitRatio = useSplitRatio();
  const columnas = useColumnasVisibles();

  const counts = useMemo(() => contarPorDian(todos, filtros), [todos, filtros]);
  const filtrados = useMemo(
    () => ordenarDocumentos(filtrarDocumentos(todos, filtros), orden, todos),
    [todos, filtros, orden],
  );
  const paginaActual = Math.min(page, Math.max(1, Math.ceil(filtrados.length / pageSize)));
  const visibles = filtrados.slice((paginaActual - 1) * pageSize, paginaActual * pageSize);
  // Si el seleccionado ya no está en la página visible, se muestra el primero.
  const seleccionado = visibles.find((d) => d.numero === seleccionadoId) ?? visibles[0] ?? null;
  const enModal = todos.find((d) => d.numero === modalId) ?? null;

  useEffect(() => () => window.clearTimeout(avisoTimer.current), []);
  function toast(msg) {
    setAviso(msg);
    window.clearTimeout(avisoTimer.current);
    avisoTimer.current = window.setTimeout(() => setAviso(null), 2600);
  }

  async function copiar(texto, nombre) {
    try {
      await navigator.clipboard.writeText(texto);
      toast(`${nombre} copiado.`);
    } catch {
      toast(`No se pudo copiar el ${nombre}.`);
    }
  }

  // Anterior/Siguiente de la ventana: la lista de atrás acompaña (página y selección).
  function navegar(numero) {
    setModalId(numero);
    setSeleccionadoId(numero);
    setPage(Math.floor(filtrados.findIndex((d) => d.numero === numero) / pageSize) + 1);
  }

  // Cualquier cambio de filtro vuelve a la primera página.
  function cambiarFiltros(patch) {
    setFiltros((f) => ({ ...f, ...patch }));
    setPage(1);
  }

  const lista = (
    <>
      <VentaTable
        visibles={visibles}
        filtrados={filtrados}
        todos={todos}
        hoy={hoy}
        orden={orden}
        onOrdenar={(campo) => { setOrden((o) => siguienteOrden(o, campo)); setPage(1); }}
        seleccionadoId={dividida ? seleccionado?.numero ?? null : null}
        columnas={columnas}
        onSeleccionar={dividida ? setSeleccionadoId : setModalId}
        onVerDetalle={setModalId}
        onCopiar={copiar}
      />
      <TablePagination
        page={paginaActual}
        pageSize={pageSize}
        total={filtrados.length}
        onChangePage={setPage}
        onChangePageSize={(n) => { setPageSize(n); setPage(1); }}
        itemLabel="documentos"
      />
    </>
  );

  return (
    <>
      <div className="fve-card fve-card-lista">
        <VentaToolbar
          filtros={filtros}
          onChange={cambiarFiltros}
          // El chip de la DIAN no es un filtro a limpiar: se conserva.
          onLimpiar={() => cambiarFiltros({ ...FILTROS_INICIALES, dian: filtros.dian })}
          counts={counts}
          modo={dividida ? 'dividida' : 'lista'}
          onChangeModo={setVistaModo}
          columnas={COLUMNAS_OPCIONALES.map((c) => ({ ...c, visible: columnas[c.id] }))}
          onToggleColumna={(id) => setColumnasVisibles({ ...columnas, [id]: !columnas[id] })}
          onRestablecerColumnas={() => setColumnasVisibles(COLUMNAS_DEFAULT)}
        />

        <VentaFiltrosActivos filtros={filtros} onChange={cambiarFiltros} />

        {dividida ? (
          <SplitPane
            ratio={splitRatio}
            onRatioChange={setSplitRatio}
            defaultRatio={SPLIT_RATIO_DEFAULT}
            label="Redimensionar lista y detalle"
            top={lista}
            bottom={<VentaDetalle key={seleccionado?.numero ?? 'vacio'} documento={seleccionado} todos={todos} hoy={hoy} onCopiar={copiar} onAbrir={setModalId} />}
          />
        ) : lista}
      </div>

      {enModal && (
        <VentaDetalleModal
          documento={enModal}
          todos={todos}
          hoy={hoy}
          nav={vecinos(filtrados, enModal.numero)}
          onNavegar={navegar}
          onAbrir={setModalId}
          onCopiar={copiar}
          onClose={() => setModalId(null)}
        />
      )}

      <div className={`fve-toast${aviso ? ' show' : ''}`} role="status" aria-live="polite">
        <span className="fve-toast-dot" aria-hidden="true"></span>
        <span>{aviso}</span>
      </div>
    </>
  );
}
