'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useActiveModule } from '@/hooks/Session/session';
import './Sidebar.css';
import {
  LuActivity,
  LuBed,
  LuBoxes,
  LuCalendarClock,
  LuCalendarDays,
  LuLayoutGrid,
  LuPackage,
  LuCalendarPlus,
  LuChartBar,
  LuChevronDown,
  LuChevronLeft,
  LuClipboardCheck,
  LuFileInput,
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
  LuWrench,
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
  const isUtilitarios = pathname === '/utilitarios';
  const isConfiguracion = pathname === '/configuracion';
  const isKora = pathname === '/kora';
  const isContable = activeModule === 'contable';
  const isInventario = activeModule === 'inventario';

  // Admin ve estos anidados bajo "Asistencial HIS"/"Contable" (junto
  // a Nómina/Otros soportes); un usuario de un solo módulo ya sabe en qué
  // módulo está, así que se suben a nivel superior (mismo contenido, sin el
  // nivel extra de navegación redundante).
  const subGroupClass = isAdmin ? 'nav-group sub' : 'nav-group';

  const asistencialSubGroups = (
    <>
      <div className={`${subGroupClass}${isConsultaExterna ? ' open' : ''}`}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuSquarePlus className="icon nav-icon" />
          <span className="label">Consulta Externa</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body">
          <Link href="/asignacion-citas" className={`nav-subitem${isAsignacionCitas ? ' active' : ''}`}><LuCalendarDays className="icon" />Asignación de citas</Link>
          <Link href="/programar-cita" className={`nav-subitem${isProgramarCita ? ' active' : ''}`}><LuCalendarPlus className="icon" />Programar cita</Link>
          <div className="nav-subitem" tabIndex="0" role="button"><LuCalendarClock className="icon" />Reasignación de Citas</div>
          <Link href="/historia-clinica" className={`nav-subitem${isHistoriaClinica ? ' active' : ''}`}><LuFileText className="icon" />Historias Clínicas</Link>
          <div className="nav-subitem" tabIndex="0" role="button"><LuHeart className="icon" />Signos Vitales</div>
          <div className="nav-subitem" tabIndex="0" role="button"><LuSiren className="icon" />Accidentes de Tránsito</div>
          <Link href="/lista-pacientes" className={`nav-subitem${isListaPacientes ? ' active' : ''}`}><LuUsers className="icon" />Pacientes</Link>
          <Link href="/vacunacion" className={`nav-subitem${isVacunacion ? ' active' : ''}`}><LuSyringe className="icon" />PyMS</Link>
        </div>
      </div>

      <div className={`${subGroupClass}${isHospitalizacion ? ' open' : ''}`}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuBed className="icon nav-icon" />
          <span className="label">Hospitalización</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body">
          <Link href="/hospitalizacion/historia-clinica" className={`nav-subitem${isHistoriaClinicaHosp ? ' active' : ''}`}><LuFileText className="icon" />Historia Clínica</Link>
          <Link href="/gestion-enfermeria" className={`nav-subitem${isGestionEnfermeria ? ' active' : ''}`}><LuHeartPulse className="icon" />Gestión de Enfermería</Link>
          <Link href="/hospitalizacion/triage" className={`nav-subitem${isTriage ? ' active' : ''}`}><LuActivity className="icon" />Triage</Link>
          <Link href="/admisiones" className={`nav-subitem${isAdmisiones ? ' active' : ''}`}><LuClipboardCheck className="icon" />Admisiones</Link>
          <Link href="/hospitalizacion/interconsulta" className={`nav-subitem${isInterconsulta ? ' active' : ''}`}><LuMessagesSquare className="icon" />Interconsulta</Link>
        </div>
      </div>

      <div className={`${subGroupClass}${isCirugia ? ' open' : ''}`}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuScissors className="icon nav-icon" />
          <span className="label">Cirugía</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body">
          <Link href="/cirugia/gestion" className={`nav-subitem${isCirugiaGestion ? ' active' : ''}`}><LuClipboardCheck className="icon" />Gestión de cirugías</Link>
          <Link href="/cirugia/programacion" className={`nav-subitem${isCirugiaProgramacion ? ' active' : ''}`}><LuCalendarDays className="icon" />Programación</Link>
          <Link href="/cirugia" className={`nav-subitem${isCirugiaPanel ? ' active' : ''}`}><LuLayoutGrid className="icon" />Panel general</Link>
          <Link href="/cirugia/canastas" className={`nav-subitem${isCirugiaCanastas ? ' active' : ''}`}><LuPackage className="icon" />Canastas</Link>
          <Link href="/cirugia/historia-clinica" className={`nav-subitem${isCirugiaHc ? ' active' : ''}`}><LuFileText className="icon" />Historia clínica</Link>
        </div>
      </div>

      <div className={subGroupClass}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuFlaskConical className="icon nav-icon" />
          <span className="label">Ayudas DX</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body"></div>
      </div>

      <div className={subGroupClass}>
        <Link href="/gestion-autorizaciones" className={`nav-head nav-link${isGestionAutorizaciones ? ' active' : ''}`}>
          <LuShieldCheck className="icon nav-icon" />
          <span className="label">Gestión de autorizaciones</span>
        </Link>
      </div>

      <div className={`${subGroupClass}${isFinanzas ? ' open' : ''}`}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuLandmark className="icon nav-icon" />
          <span className="label">Finanzas</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body">
          <div className={`nav-group sub${isFacturacion ? ' open' : ''}`}>
            <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
              <LuReceipt className="icon nav-icon" />
              <span className="label">Facturación</span>
              <LuChevronDown className="icon chev" />
            </div>
            <div className="nav-body">
              <Link href="/facturas" className={`nav-subitem${isFacturas ? ' active' : ''}`}><LuReceipt className="icon" />Facturas</Link>
              <Link href="/facturacion-masiva/hospitalizacion" className={`nav-subitem${isFacturacionMasivaHosp ? ' active' : ''}`}><LuFiles className="icon" />Masiva - QX</Link>
              <Link href="/facturacion-masiva/consulta-externa" className={`nav-subitem${isFacturacionMasivaCE ? ' active' : ''}`}><LuFiles className="icon" />Masiva - CE</Link>
              <Link href="/trazabilidad" className={`nav-subitem${isTrazabilidad ? ' active' : ''}`}><LuHistory className="icon" />Trazabilidad</Link>
            </div>
          </div>
          <div className="nav-subitem" tabIndex="0" role="button"><LuWallet className="icon" />Cartera</div>
          <div className="nav-subitem" tabIndex="0" role="button"><LuVault className="icon" />Tesorería</div>
          <div className="nav-subitem" tabIndex="0" role="button"><LuShoppingCart className="icon" />Compras</div>
          <div className="nav-subitem" tabIndex="0" role="button"><LuHandCoins className="icon" />Caja</div>
        </div>
      </div>

      <div className={subGroupClass}>
        <Link href="/utilitarios" className={`nav-head nav-link${isUtilitarios ? ' active' : ''}`}>
          <LuWrench className="icon nav-icon" />
          <span className="label">Utilitarios</span>
        </Link>
      </div>

      <div className={subGroupClass}>
        <Link href="/configuracion" className={`nav-head nav-link${isConfiguracion ? ' active' : ''}`}>
          <LuSettings className="icon nav-icon" />
          <span className="label">Configuración</span>
        </Link>
      </div>
    </>
  );

  const contableSubGroups = (
    <>
      <div className={`${subGroupClass}${isInsumosFarmacia ? ' open' : ''}`}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuPill className="icon nav-icon" />
          <span className="label">Inventario</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body">
          <Link href="/insumos-farmacia/solicitudes" className={`nav-subitem${isSolicitudesInsumosFarmacia ? ' active' : ''}`}><LuFileText className="icon" />Salidas asistenciales</Link>
          <Link href="/insumos-farmacia/entradas" className={`nav-subitem${isEntradasInsumosFarmacia ? ' active' : ''}`}><LuFileInput className="icon" />Entradas asistenciales</Link>
        </div>
      </div>

      <div className={subGroupClass}>
        <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
          <LuBoxes className="icon nav-icon" />
          <span className="label">Existencias</span>
          <LuChevronDown className="icon chev" />
        </div>
        <div className="nav-body"></div>
      </div>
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
            src="/img/logo-alt-horizontal.svg"
            alt="clintos"
            title="Colapsar menú"
            onClick={() => window.toggleSidebar()}
          />
        </div>
        <span className="collapse-btn" aria-label="Colapsar menú" title="Colapsar menú" onClick={() => window.toggleSidebar()}><LuChevronLeft className="icon" /></span>
      </div>

      <div className="sidebar-divider"></div>

      <nav className="sidebar-nav">

        <Link href="/home" className={`nav-head nav-link${isHome ? ' active' : ''}`}>
          <LuHouse className="icon nav-icon" />
          <span className="label">Inicio</span>
        </Link>

        {isAdmin ? (
          <>
            <div className={`nav-group${isConsultaExterna || isHospitalizacion || isFinanzas || isUtilitarios || isConfiguracion ? ' open' : ''}`}>
              <div className="nav-head" onClick={(e) => window.toggleNavGroup(e.currentTarget)} tabIndex="0" role="button">
                <LuStethoscope className="icon nav-icon" />
                <span className="label">Asistencial HIS</span>
                <LuChevronDown className="icon chev" />
              </div>
              <div className="nav-body">
                {asistencialSubGroups}
              </div>
            </div>

            <div className="sidebar-divider"></div>

            <div className={`nav-group${isInsumosFarmacia ? ' open' : ''}`}>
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
        ) : isContable || isInventario ? contableSubGroups : asistencialSubGroups}

        {isAdmin && (
          <>
            <div className="sidebar-divider"></div>

            <div className="nav-group">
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
              <Link href="/kora" className={`nav-head nav-link${isKora ? ' active' : ''}`}>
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
