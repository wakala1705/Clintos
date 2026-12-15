'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { LuFilterX, LuPlus } from 'react-icons/lu';
import './Anticipos.css';
import Button from '@/Components/Button/Button';
import SearchField from '@/Components/SearchField/SearchField';
import SegmentedFilterBar from '@/Components/SegmentedFilterBar/SegmentedFilterBar';
import TablePagination from '@/Components/TablePagination/TablePagination';
import AnticiposTable from '../AnticiposTable/AnticiposTable';
import NuevoComprobanteModal from '../NuevoComprobanteModal/NuevoComprobanteModal';
import AnularAnticipoModal from '../AnularAnticipoModal/AnularAnticipoModal';
import AnticipoDetalleModal from '../AnticipoDetalleModal/AnticipoDetalleModal';
import {
  ESTADO_FILTER_OPTIONS, FILTROS_INICIALES, actualizarAnticipo, anticipoAnulable, anticipoEditable, anularAnticipo, construirAnticipo,
  contarPorEstado, filtrarAnticipos, listarAnticipos, siguienteNumeroAnticipo,
} from '@/hooks/ComprobantesEgreso/anticipos';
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
  // Registros (anticipos y sus aplicaciones): arrancan con los de ejemplo; crear y editar
  // los reemplazan en memoria (sin backend), nunca mutan los de ejemplo.
  const registros = useRegistrosAnticipos();
  const setRegistros = actualizarRegistrosAnticipos;
  // Anticipo abierto en el formulario en modo edición (null = ninguno).
  const [editando, setEditando] = useState(null);
  // Anticipo pendiente de confirmar su anulación (null = ninguno).
  const [anulando, setAnulando] = useState(null);
  // Número del anticipo abierto en "Ver detalle" (null = cerrado). Se guarda el número y no
  // la fila, para que el modal muestre la versión vigente tras editar o anular desde él.
  const [detalleId, setDetalleId] = useState(null);

  const todos = useMemo(() => listarAnticipos(registros), [registros]);
  const enDetalle = todos.find((a) => a.numero === detalleId) ?? null;
  const counts = useMemo(() => contarPorEstado(filtrarAnticipos(todos, filtros, 'estado')), [todos, filtros]);
  const anticipos = useMemo(() => filtrarAnticipos(todos, filtros), [todos, filtros]);

  const totalPages = Math.max(1, Math.ceil(anticipos.length / pageSize));
  const paginaActual = Math.min(page, totalPages);
  const visibles = anticipos.slice((paginaActual - 1) * pageSize, paginaActual * pageSize);
  // Los chips de estado son un filtro rápido: no cuentan para "Limpiar filtros".
  const hayFiltros = filtros.query.trim() !== '';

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

  // Guarda el anticipo y lo deja primero en la lista (sin filtros, primera página).
  function handleGuardarNuevo(form) {
    const nuevo = construirAnticipo(form, siguienteNumeroAnticipo(registros));
    setRegistros((rs) => [...rs, nuevo]);
    setFiltros(FILTROS_INICIALES);
    setPage(1);
    setNuevoAbierto(false);
    toast(`Anticipo ${nuevo.numero} guardado.`);
  }

  // Guarda los cambios en el mismo lugar de la lista (mismo número; filtros y página se conservan).
  // `editando?.`: con el React Compiler, leer una propiedad de un estado que puede ser null
  // sin optional chaining rompe el render (ver ComprobantesEgreso, mismo caso).
  function handleGuardarEdicion(form) {
    const numero = editando?.numero;
    if (!numero) return;
    setRegistros((rs) => actualizarAnticipo(rs, numero, form));
    setEditando(null);
    toast(`Anticipo ${numero} actualizado.`);
  }

  // Marca el anticipo como anulado (queda en la lista, con su motivo). `anulando?.`: mismo
  // caso del React Compiler que handleGuardarEdicion.
  function handleAnular(motivo) {
    const numero = anulando?.numero;
    if (!numero) return;
    setRegistros((rs) => anularAnticipo(rs, numero, { motivo, fecha: hoy }));
    setAnulando(null);
    toast(`Anticipo ${numero} anulado.`);
  }

  // Imprimir aún no tiene pantalla: solo avisa (sin backend).
  function handleAccion(accion, a) {
    if (accion === 'ver') {
      setDetalleId(a.numero);
      return;
    }
    if (accion === 'anular') {
      if (anticipoAnulable(a)) setAnulando(a);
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
            placeholder="Buscar por número, tercero o concepto"
            ariaLabel="Buscar anticipos"
          />

          <div className="filter-spacer" />

          <SegmentedFilterBar
            options={ESTADO_FILTER_OPTIONS.map((o) => ({ ...o, count: counts[o.value] }))}
            value={filtros.estado}
            onChange={(v) => cambiar({ estado: v })}
            ariaLabel="Estado del anticipo"
          />

          {hayFiltros && (
            <Button variant="secondary" icon={LuFilterX} onClick={() => cambiar({ query: FILTROS_INICIALES.query })}>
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
        <AnticipoDetalleModal key={enDetalle.numero} anticipo={enDetalle} onClose={() => setDetalleId(null)} onAccion={handleAccion} />
      )}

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
