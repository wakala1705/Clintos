'use client';

import { useEffect, useMemo, useState } from 'react';
import { LuPlus, LuRefreshCw, LuSlidersHorizontal } from 'react-icons/lu';
import './GestionAutorizaciones.css';
import { initShellChrome } from '@/hooks/Shell/legacy-shell-chrome';
import {
  ESTADO_FILTER_OPTIONS, FILTROS_INICIALES, TICKETS, calcularKpis, filtrarTickets,
  opcionesEps, opcionesGestor, siguienteIdTicket,
} from '@/hooks/GestionAutorizaciones/mockAutorizaciones';
import Sidebar from '@/Components/Sidebar/Sidebar';
import Topbar from '@/Components/Topbar/Topbar';
import Button from '@/Components/Button/Button';
import TablePagination from '@/Components/TablePagination/TablePagination';
import AutorizacionesKpiRow from './AutorizacionesKpiRow/AutorizacionesKpiRow';
import AutorizacionesToolbar from './AutorizacionesToolbar/AutorizacionesToolbar';
import AutorizacionesFiltrosActivos from './AutorizacionesFiltrosActivos/AutorizacionesFiltrosActivos';
import AutorizacionesTable from'./AutorizacionesTable/AutorizacionesTable';
import TicketDetalleModal from './TicketDetalleModal/TicketDetalleModal';
import NuevoTicketModal from './NuevoTicketModal/NuevoTicketModal';

// Ruta /gestion-autorizaciones — bandeja de tickets generados desde citas
// médicas (AAUT) y órdenes médicas (OMEAUT) que requieren autorización previa
// de la EPS. Por ahora es solo la pantalla: datos de ejemplo en memoria
// (mockAutorizaciones.js) y acciones como placeholders vía window.ncToast.
export default function GestionAutorizaciones() {
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  // Los KPIs arrancan compactos (una línea); el botón de la barra los expande.
  const [kpisExpandidos, setKpisExpandidos] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [ticketAbierto, setTicketAbierto] = useState(null);
  // Notas agregadas desde el detalle, por id de ticket (sin backend: viven en memoria).
  const [notasPorTicket, setNotasPorTicket] = useState({});
  const [creando, setCreando] = useState(false);
  // Dataset completo en memoria; los tickets creados desde el modal se agregan acá.
  const [todos, setTodos] = useState(TICKETS);

  useEffect(() => {
    const cleanup = initShellChrome({ startCollapsed: true });
    return cleanup;
  }, []);

  const kpis = useMemo(() => calcularKpis(todos), [todos]);

  // Conteos de los chips de estado: respetan el resto de filtros activos, así
  // coinciden con lo que la tabla muestra al hacer click en cada chip.
  const counts = useMemo(() => {
    const base = filtrarTickets(todos, filtros, 'estado');
    return Object.fromEntries(ESTADO_FILTER_OPTIONS.map((o) => [
      o.value, o.value === 'todos' ? base.length : base.filter((t) => t.estado === o.value).length,
    ]));
  }, [todos, filtros]);

  const epsOptions = useMemo(() => opcionesEps(todos), [todos]);
  const gestorOptions = useMemo(() => opcionesGestor(todos), [todos]);
  const tickets = useMemo(() => filtrarTickets(todos, filtros), [todos, filtros]);

  // Cualquier cambio de filtro vuelve a la primera página.
  function handleFiltroChange(patch) {
    setFiltros((f) => ({ ...f, ...patch }));
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(tickets.length / pageSize));
  const paginaActual = Math.min(page, totalPages);
  const visibles = tickets.slice((paginaActual - 1) * pageSize, paginaActual * pageSize);

  function toast(msg) {
    window.ncToast?.(msg);
  }

  function handleAgregarNota(ticketId, { texto, archivos }) {
    // Mismo "hora local como UTC" que usa formatFechaHora para mostrar la hora.
    const fecha = Date.now() - new Date().getTimezoneOffset() * 60000;
    const lineas = [texto, ...archivos.map((a) => `[Soporte de evidencia adjunto: ${a}]`)].filter(Boolean);
    const nota = { tipo: 'comentario', fecha, texto: lineas.join('\n'), autor: 'CAMILO GRONDONA', adjuntos: archivos.length };
    setNotasPorTicket((prev) => ({ ...prev, [ticketId]: [...(prev[ticketId] || []), nota] }));
    toast('Nota agregada a la bitácora.');
  }

  function handleCrearTicket(datos) {
    const nuevo = { ...datos, id: siguienteIdTicket(todos) };
    setTodos((prev) => [nuevo, ...prev]);
    // Vuelve a una vista donde el ticket recién creado se vea arriba.
    setFiltros(FILTROS_INICIALES);
    setPage(1);
    setCreando(false);
    toast(`Ticket ${nuevo.id} creado.`);
  }

  return (
    <div className="app">
      <Sidebar />

      <div className="main">
        <Topbar page="Gestión de autorizaciones" user={{ name: 'Camilo Grondona', role: 'Administrador', initials: 'CG' }} />

        <div className="content ga-content">
          <div className="ga-page-head">
            <div>
              <h1>Gestor de autorizaciones (tickets)</h1>
              <p>
                Bandeja de solicitudes generadas desde <b>citas médicas (AAUT)</b> y <b>órdenes médicas (OMEAUT)</b> que
                requieren autorización previa ante la EPS.
              </p>
            </div>
            <div className="ga-page-head-actions">
              <Button variant="secondary" icon={LuRefreshCw} onClick={() => toast('Sincronizar tickets (en desarrollo).')}>
                Sincronizar
              </Button>
              <Button variant="secondary" icon={LuSlidersHorizontal} onClick={() => toast('Configuración de SLA (en desarrollo).')}>
                SLA config
              </Button>
              <Button icon={LuPlus} onClick={() => setCreando(true)}>
                Nuevo ticket
              </Button>
            </div>
          </div>

          <AutorizacionesKpiRow kpis={kpis} filtros={filtros} onChange={handleFiltroChange} compact={!kpisExpandidos} />

          <div className="ga-card-shell">
            <AutorizacionesToolbar
              filtros={filtros}
              onChange={handleFiltroChange}
              counts={counts}
              epsOptions={epsOptions}
              gestorOptions={gestorOptions}
              expandida={kpisExpandidos}
              onToggleExpandida={() => setKpisExpandidos((v) => !v)}
            />

            <AutorizacionesFiltrosActivos
              filtros={filtros}
              epsOptions={epsOptions}
              gestorOptions={gestorOptions}
              onRemove={(keys) => handleFiltroChange(Object.fromEntries(keys.map((k) => [k, FILTROS_INICIALES[k]])))}
            />

            <AutorizacionesTable
              tickets={visibles}
              onVerDetalle={setTicketAbierto}
            />

            <TablePagination
              page={paginaActual}
              pageSize={pageSize}
              total={tickets.length}
              onChangePage={setPage}
              onChangePageSize={(n) => { setPageSize(n); setPage(1); }}
              itemLabel="tickets"
            />
          </div>
        </div>
      </div>

      {creando && (
        <NuevoTicketModal onClose={() => setCreando(false)} onCrear={handleCrearTicket} />
      )}

      {ticketAbierto && (
        <TicketDetalleModal
          ticket={ticketAbierto}
          notas={notasPorTicket[ticketAbierto.id]}
          onAgregarNota={(nota) => handleAgregarNota(ticketAbierto.id, nota)}
          onClose={() => setTicketAbierto(null)}
          onAccion={(accion) => toast(`${accion} del ticket ${ticketAbierto.id} (en desarrollo).`)}
        />
      )}
    </div>
  );
}
