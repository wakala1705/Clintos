'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useActiveModule } from '@/hooks/Session/session';
import './Sidebar.css';
import { BASE_PATH as CE_BASE, TITULO as CE_TITULO, SECCIONES as CE_SECCIONES, hrefSeccion as ceHref } from '@/hooks/ComprobantesEgreso/secciones';
import { BASE_PATH as DPP_BASE, SECCIONES as DPP_SECCIONES, hrefSeccion as dppHref } from '@/hooks/DocumentosPorPagar/secciones';
import {
  LuActivity,
  LuBadgeCheck,
  LuBed,
  // LuBoxes,
  LuCalculator,
  LuCalendarClock,
  LuCalendarDays,
  LuLayoutGrid,
  LuPackage,
  LuCalendarPlus,
  LuChartBar,
  LuChevronDown,
  LuChevronLeft,
  LuClipboardCheck,
  LuArrowLeftRight,
  LuClipboardList,
  LuFileClock,
  LuSearch,
  LuFileInput,
  LuFileWarning,
  LuFileText,
  LuFlaskConical,
  LuFolder,
  LuHandCoins,
  LuHeart,
  LuHeartPulse,
  LuFiles,
  LuHistory,
  LuHouse,
  LuLandmark,
  LuMessagesSquare,
  LuMoon,
  LuPill,
  LuReceipt,
  LuRepeat,
  LuScanEye,
  LuScissors,
  LuSettings,
  LuShieldCheck,
  LuShoppingCart,
  LuSiren,
  LuSparkles,
  LuSquarePlus,
  LuStethoscope,
  LuSun,
  LuSyringe,
  LuUsers,
  LuUsersRound,
  LuVault,
  LuWallet,
} from 'react-icons/lu';

// Sidebar de navegación, compartido por /asignacion-citas y /gestion-enfermeria
// (antes duplicado inline en cada page.jsx). El estado de "grupo abierto" /
// "ítem activo" se deriva de la ruta actual en vez de estar hardcodeado, así
// que agregar una nueva ruta bajo un grupo existente solo requiere un Link
// nuevo, no una copia completa del árbol de navegación.
export default function Sidebar() {
  const pathname = usePathname();
  const activeModule = useActiveModule();
  const isAdmin = activeModule === 'administrador';
  const isHome = pathname === '/home';
  const isAsignacionCitas = pathname === '/asignacion-citas';
  const isProgramarCita = pathname === '/programar-cita';
  const isListaPacientes = pathname === '/lista-pacientes';
  const isHistoriaClinica = pathname.startsWith('/historia-clinica');
  const isVacunacion = pathname === '/vacunacion';
  const isConsultaExterna = isAsignacionCitas || isProgramarCita || isListaPacientes || isHistoriaClinica || isVacunacion;
  const isGestionEnfermeria = pathname.startsWith('/gestion-enfermeria');
  const isAdmisiones = pathname === '/admisiones';
  // Cirugía: su propio módulo (antes un enlace dentro de Hospitalización). El
  // historial quirúrgico y la revisión de vencidas cuelgan de Programación.
  const isCirugiaPanel = pathname === '/cirugia';
  const isCirugiaCanastas = pathname.startsWith('/cirugia/canastas');
  const isCirugiaGestion = pathname.startsWith('/cirugia/gestion');
  const isCirugiaConfiguracion = pathname.startsWith('/cirugia/configuracion');
  const isCirugiaHc = pathname.startsWith('/cirugia/historia-clinica');
  const isCirugiaProgramacion = pathname.startsWith('/cirugia/programacion') || pathname.startsWith('/cirugia/historial-quirurgico');
  const isCirugia = isCirugiaPanel || isCirugiaProgramacion || isCirugiaCanastas || isCirugiaGestion || isCirugiaConfiguracion || isCirugiaHc;
  const isHistoriaClinicaHosp = pathname.startsWith('/hospitalizacion/historia-clinica');
  const isInterconsulta = pathname.startsWith('/hospitalizacion/interconsulta');
  const isTriage = pathname.startsWith('/hospitalizacion/triage');
  const isHospitalizacion = isGestionEnfermeria || isAdmisiones || isHistoriaClinicaHosp || isInterconsulta || isTriage;
  const isFacturas = pathname === '/facturas';
  const isTrazabilidad = pathname === '/trazabilidad';
  const isFacturacionMasivaHosp = pathname === '/facturacion-masiva/hospitalizacion';
  const isFacturacionMasivaCE = pathname === '/facturacion-masiva/consulta-externa';
  const isFacturacion = isFacturas || isTrazabilidad || isFacturacionMasivaHosp || isFacturacionMasivaCE;
  const isFinanzas = isFacturacion;
  const isSolicitudesInsumosFarmacia = pathname === '/insumos-farmacia/solicitudes';
  const isEntradasInsumosFarmacia = pathname === '/insumos-farmacia/entradas';
  const isInsumosFarmacia = isSolicitudesInsumosFarmacia || isEntradasInsumosFarmacia;
  const isGestionAutorizaciones = pathname === '/gestion-autorizaciones';
  const isDocumentosPorPagar = pathname.startsWith(DPP_BASE);
  const isComprobantesEgreso = pathname.startsWith(CE_BASE);
  const CE_ICONS = { 'catalogo-pagos-terceros': LuUsersRound, 'pagos-cuentas-por-pagar': LuReceipt, 'cheques-postfechados': LuCalendarClock, buscar: LuSearch, 'cambio-de-estado': LuArrowLeftRight, 'cambio-tipo-registro': LuRepeat };
  const isContabilidad = isDocumentosPorPagar || isComprobantesEgreso;
  const DPP_ICONS = { catalogo: LuClipboardList, nomina: LuUsersRound, buscar: LuSearch, 'cambio-de-estado': LuArrowLeftRight, 'doc-equivalente-factura': LuFileText };
  const isUtilitarios = pathname === '/utilitarios';
  const isConfiguracion = pathname === '/configuracion';
  const isKora = pathname === '/kora';
  const isContable = activeModule === 'contable';
  const isInventario = activeModule === 'inventario';

  // Admin ve estos anidados bajo "Asistencial HIS"/"Contable" (junto
  // a Nómina/Otros soportes); un usuario de un solo módulo ya sabe en qué
  // módulo está, así que se suben a nivel superior (mismo contenido, sin el
  // nivel extra de navegación redundante).
  // Asistencial siempre cuelga del padre "Asistencial HIS" (admin o usuario del
  // módulo asistencial); Contable solo se anida para el admin.
  const isContableOnly = !isAdmin && (isContable || isInventario);
  const subGroupClass = isAdmin ? 'nav-group sub' : 'nav-group';
  const asistSubGroupClass = 'nav-group sub';

  const asistencialSubGroups = (
    <>
      <div data-accordion className={`${asistSubGroupClass}${isConsultaExterna ? ' open has-active' : ''}`}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuSquarePlus className="icon nav-icon" />
          <span className="label">Consulta Externa</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body">
          <Link href="/asignacion-citas" className={`nav-subitem${isAsignacionCitas ? ' active' : ''}`} aria-current={isAsignacionCitas ? 'page' : undefined}><LuCalendarDays className="icon" />Asignación de citas</Link>
          <Link href="/programar-cita" className={`nav-subitem${isProgramarCita ? ' active' : ''}`} aria-current={isProgramarCita ? 'page' : undefined}><LuCalendarPlus className="icon" />Programar cita</Link>
          <div className="nav-subitem" tabIndex="0" role="button"><LuCalendarClock className="icon" />Reasignación de Citas</div>
          <Link href="/historia-clinica" className={`nav-subitem${isHistoriaClinica ? ' active' : ''}`} aria-current={isHistoriaClinica ? 'page' : undefined}><LuFileText className="icon" />Historias Clínicas</Link>
          <div className="nav-subitem" tabIndex="0" role="button"><LuHeart className="icon" />Signos Vitales</div>
          <div className="nav-subitem" tabIndex="0" role="button"><LuSiren className="icon" />Accidentes de Tránsito</div>
          <Link href="/lista-pacientes" className={`nav-subitem${isListaPacientes ? ' active' : ''}`} aria-current={isListaPacientes ? 'page' : undefined}><LuUsers className="icon" />Pacientes</Link>
          <Link href="/vacunacion" className={`nav-subitem${isVacunacion ? ' active' : ''}`} aria-current={isVacunacion ? 'page' : undefined}><LuSyringe className="icon" />PyMS</Link>
        </div>
      </div>

      <div data-accordion className={`${asistSubGroupClass}${isHospitalizacion ? ' open has-active' : ''}`}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuBed className="icon nav-icon" />
          <span className="label">Hospitalización</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body">
          <Link href="/hospitalizacion/historia-clinica" className={`nav-subitem${isHistoriaClinicaHosp ? ' active' : ''}`} aria-current={isHistoriaClinicaHosp ? 'page' : undefined}><LuFileText className="icon" />Historia Clínica</Link>
          <Link href="/gestion-enfermeria" className={`nav-subitem${isGestionEnfermeria ? ' active' : ''}`} aria-current={isGestionEnfermeria ? 'page' : undefined}><LuHeartPulse className="icon" />Gestión de Enfermería</Link>
          <Link href="/hospitalizacion/triage" className={`nav-subitem${isTriage ? ' active' : ''}`} aria-current={isTriage ? 'page' : undefined}><LuActivity className="icon" />Triage</Link>
          <Link href="/admisiones" className={`nav-subitem${isAdmisiones ? ' active' : ''}`} aria-current={isAdmisiones ? 'page' : undefined}><LuClipboardCheck className="icon" />Admisiones</Link>
          <Link href="/hospitalizacion/interconsulta" className={`nav-subitem${isInterconsulta ? ' active' : ''}`} aria-current={isInterconsulta ? 'page' : undefined}><LuMessagesSquare className="icon" />Interconsulta</Link>
        </div>
      </div>

      <div data-accordion className={`${asistSubGroupClass}${isCirugia ? ' open has-active' : ''}`}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuScissors className="icon nav-icon" />
          <span className="label">Cirugía</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body">
          <Link href="/cirugia/gestion" className={`nav-subitem${isCirugiaGestion ? ' active' : ''}`} aria-current={isCirugiaGestion ? 'page' : undefined}><LuClipboardCheck className="icon" />Gestión de cirugías</Link>
          <Link href="/cirugia/programacion" className={`nav-subitem${isCirugiaProgramacion ? ' active' : ''}`} aria-current={isCirugiaProgramacion ? 'page' : undefined}><LuCalendarDays className="icon" />Programación</Link>
          <Link href="/cirugia" className={`nav-subitem${isCirugiaPanel ? ' active' : ''}`} aria-current={isCirugiaPanel ? 'page' : undefined}><LuLayoutGrid className="icon" />Panel general</Link>
          <Link href="/cirugia/canastas" className={`nav-subitem${isCirugiaCanastas ? ' active' : ''}`} aria-current={isCirugiaCanastas ? 'page' : undefined}><LuPackage className="icon" />Canastas</Link>
          <Link href="/cirugia/historia-clinica" className={`nav-subitem${isCirugiaHc ? ' active' : ''}`} aria-current={isCirugiaHc ? 'page' : undefined}><LuFileText className="icon" />Historia clínica</Link>
        </div>
      </div>

      <div data-accordion className={asistSubGroupClass}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuFlaskConical className="icon nav-icon" />
          <span className="label">Ayudas DX</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body"></div>
      </div>

      <div data-accordion className={`${asistSubGroupClass}${isFinanzas ? ' open has-active' : ''}`}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuLandmark className="icon nav-icon" />
          <span className="label">Finanzas</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body">
          <div className={`nav-group sub${isFacturacion ? ' open has-active' : ''}`}>
            <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
              <LuReceipt className="icon nav-icon" />
              <span className="label">Facturación</span>
              <LuChevronDown className="icon chev" />
            </div>
            <div className="nav-body">
              <Link href="/facturas" className={`nav-subitem${isFacturas ? ' active' : ''}`} aria-current={isFacturas ? 'page' : undefined}><LuReceipt className="icon" />Facturas</Link>
              <Link href="/facturacion-masiva/hospitalizacion" className={`nav-subitem${isFacturacionMasivaHosp ? ' active' : ''}`} aria-current={isFacturacionMasivaHosp ? 'page' : undefined}><LuFiles className="icon" />Masiva - QX</Link>
              <Link href="/facturacion-masiva/consulta-externa" className={`nav-subitem${isFacturacionMasivaCE ? ' active' : ''}`} aria-current={isFacturacionMasivaCE ? 'page' : undefined}><LuFiles className="icon" />Masiva - CE</Link>
              <Link href="/trazabilidad" className={`nav-subitem${isTrazabilidad ? ' active' : ''}`} aria-current={isTrazabilidad ? 'page' : undefined}><LuHistory className="icon" />Trazabilidad</Link>
            </div>
          </div>
          <div className="nav-subitem" tabIndex="0" role="button"><LuWallet className="icon" />Cartera</div>
          <div className="nav-subitem" tabIndex="0" role="button"><LuVault className="icon" />Tesorería</div>
          <div className="nav-subitem" tabIndex="0" role="button"><LuShoppingCart className="icon" />Compras</div>
          <div className="nav-subitem" tabIndex="0" role="button"><LuHandCoins className="icon" />Caja</div>
        </div>
      </div>

      <div className={asistSubGroupClass}>
        <Link href="/gestion-autorizaciones" className={`nav-head nav-link${isGestionAutorizaciones ? ' active' : ''}`} aria-current={isGestionAutorizaciones ? 'page' : undefined}>
          <LuShieldCheck className="icon nav-icon" />
          <span className="label">Autorizaciones</span>
        </Link>
      </div>

      <div className={asistSubGroupClass}>
        <Link href="/configuracion" className={`nav-head nav-link${isConfiguracion ? ' active' : ''}`} aria-current={isConfiguracion ? 'page' : undefined}>
          <LuSettings className="icon nav-icon" />
          <span className="label">Configuración</span>
        </Link>
      </div>
    </>
  );

  const contableSubGroups = (
    <>
      <div className={subGroupClass}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuBadgeCheck className="icon nav-icon" />
          <span className="label">Habilitación DIAN</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body"></div>
      </div>

      <div className={subGroupClass}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuScanEye className="icon nav-icon" />
          <span className="label">Facturación visor</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body"></div>
      </div>

      <div className={`${subGroupClass}${isContabilidad ? ' open has-active' : ''}`}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuCalculator className="icon nav-icon" />
          <span className="label">Contabilidad</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body">
          <div data-accordion className={`nav-group sub${isDocumentosPorPagar ? ' open has-active' : ''}`}>
            <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
              <LuFileClock className="icon nav-icon" />
              <span className="label">Documentos por pagar</span>
              <LuChevronDown className="icon chev" />
            </div>
            <div className="nav-body">
              {DPP_SECCIONES.map((sec) => {
                const Icon = DPP_ICONS[sec.slug];
                const active = pathname === dppHref(sec.slug);
                if (!sec.enabled) {
                  return (
                    <div key={sec.slug} className="nav-subitem" role="link" aria-disabled="true" title="Próximamente"><Icon className="icon" />{sec.title}</div>
                  );
                }
                return (
                  <Link key={sec.slug} href={dppHref(sec.slug)} className={`nav-subitem${active ? ' active' : ''}`} aria-current={active ? 'page' : undefined}><Icon className="icon" />{sec.title}</Link>
                );
              })}
            </div>
          </div>
          <div data-accordion className={`nav-group sub${isComprobantesEgreso ? ' open has-active' : ''}`}>
            <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
              <LuReceipt className="icon nav-icon" />
              <span className="label">{CE_TITULO}</span>
              <LuChevronDown className="icon chev" />
            </div>
            <div className="nav-body">
              {CE_SECCIONES.map((sec) => {
                const Icon = CE_ICONS[sec.slug];
                const active = pathname === ceHref(sec.slug);
                if (!sec.enabled) {
                  return (
                    <div key={sec.slug} className="nav-subitem" role="link" aria-disabled="true" title="Próximamente"><Icon className="icon" />{sec.title}</div>
                  );
                }
                return (
                  <Link key={sec.slug} href={ceHref(sec.slug)} className={`nav-subitem${active ? ' active' : ''}`} aria-current={active ? 'page' : undefined}><Icon className="icon" />{sec.title}</Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className={subGroupClass}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuFileWarning className="icon nav-icon" />
          <span className="label">Glosas</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body"></div>
      </div>

      <div className={subGroupClass}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuShoppingCart className="icon nav-icon" />
          <span className="label">Compras</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body"></div>
      </div>

      <div className={subGroupClass}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuWallet className="icon nav-icon" />
          <span className="label">Cartera y/o recaudos</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body"></div>
      </div>

      <div className={subGroupClass}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuVault className="icon nav-icon" />
          <span className="label">Tesorería</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body"></div>
      </div>

      <div className={`${subGroupClass}${isInsumosFarmacia ? ' open has-active' : ''}`}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuPill className="icon nav-icon" />
          <span className="label">Inventario</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body">
          <Link href="/insumos-farmacia/solicitudes" className={`nav-subitem${isSolicitudesInsumosFarmacia ? ' active' : ''}`} aria-current={isSolicitudesInsumosFarmacia ? 'page' : undefined}><LuFileText className="icon" />Salidas asistenciales</Link>
          <Link href="/insumos-farmacia/entradas" className={`nav-subitem${isEntradasInsumosFarmacia ? ' active' : ''}`} aria-current={isEntradasInsumosFarmacia ? 'page' : undefined}><LuFileInput className="icon" />Entradas asistenciales</Link>
        </div>
      </div>

      {/* Existencias: oculto por ahora (reactivar descomentando el bloque y el import de LuBoxes).
      <div className={subGroupClass}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuBoxes className="icon nav-icon" />
          <span className="label">Existencias</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body"></div>
      </div>
      */}
    </>
  );

  return (
    <aside className="sidebar" id="sidebar">

      <div className="sidebar-brand">
        <div className="wordmark">
          <img
            className="symbol"
            src="/img/simbolo-alt.svg"
            alt="Expandir menú"
            title="Expandir menú"
            onClick={() => window.toggleSidebar()}
          />
          <img
            className="full-logo"
            src="/img/Clintos_Logo_horizontal_white.svg"
            alt="clintos"
            title="Colapsar menú"
            onClick={() => window.toggleSidebar()}
          />
        </div>
        <span className="collapse-btn" aria-label="Colapsar menú" title="Colapsar menú" onClick={() => window.toggleSidebar()}><LuChevronLeft className="icon" /></span>
      </div>

      <div className="sidebar-divider"></div>

      <nav className="sidebar-nav">

        <Link href="/home" className={`nav-head nav-link${isHome ? ' active' : ''}`} aria-current={isHome ? 'page' : undefined}>
          <LuHouse className="icon nav-icon" />
          <span className="label">Inicio</span>
        </Link>

        {!isContableOnly && (
          <div data-accordion className={`nav-group${isConsultaExterna || isHospitalizacion || isCirugia || isFinanzas || isGestionAutorizaciones || isUtilitarios || isConfiguracion ? ' open has-active' : ''}`}>
            <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
              <LuStethoscope className="icon nav-icon" />
              <span className="label">Asistencial HIS</span>
              <LuChevronDown className="icon chev" />
            </div>
            <div className="nav-body">
              {asistencialSubGroups}
            </div>
          </div>
        )}

        {isAdmin ? (
          <>
            <div className="sidebar-divider"></div>

            <div data-accordion className={`nav-group${isInsumosFarmacia || isContabilidad ? ' open has-active' : ''}`}>
              <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
                <LuChartBar className="icon nav-icon" />
                <span className="label">Contable</span>
                <LuChevronDown className="icon chev" />
              </div>
              <div className="nav-body">
                {contableSubGroups}
              </div>
            </div>
          </>
        ) : isContableOnly ? contableSubGroups : null}

        {isAdmin && (
          <>
            <div className="sidebar-divider"></div>

            <div data-accordion className="nav-group">
              <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
                <LuUsersRound className="icon nav-icon" />
                <span className="label">Nómina</span>
                <LuChevronDown className="icon chev" />
              </div>
              <div className="nav-body"></div>
            </div>

            <div className="sidebar-divider"></div>

            <div className="nav-group">
              <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
                <LuFolder className="icon nav-icon" />
                <span className="label">Otros soportes</span>
                <LuChevronDown className="icon chev" />
              </div>
              <div className="nav-body"></div>
            </div>

            <div className="sidebar-divider"></div>

            {/* Tercer punto de entrada a Kora (ver Kora.jsx) — mismo
                comportamiento de navegación que el resto de módulos (Link
                normal en la misma pestaña, sidebar colapsa a riel de íconos
                al entrar, ver `startCollapsed:true` en Kora.jsx), encargo
                explícito: nada de pestaña nueva. */}
            <div className="nav-group">
              <Link href="/kora" className={`nav-head nav-link${isKora ? ' active' : ''}`} aria-current={isKora ? 'page' : undefined}>
                <LuSparkles className="icon nav-icon" />
                <span className="label">Kora</span>
              </Link>
            </div>
          </>
        )}

      </nav>

      <div className="theme-toggle-row">
        <div className="theme-toggle-icon" onClick={() => window.toggleThemeFromIcon()} aria-label="Cambiar tema" title="Cambiar tema">
          <LuSun className="icon theme-icon-sun" />
          <LuMoon className="icon theme-icon-moon" />
        </div>
        <span className="theme-label">Modo oscuro</span>
        <label className="switch">
          <input type="checkbox" id="theme-switch" onChange={() => window.toggleTheme()} />
          <span className="switch-slider"></span>
        </label>
      </div>
    </aside>
  );
}
