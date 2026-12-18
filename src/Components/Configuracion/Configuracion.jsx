'use client';

import { useEffect, useRef, useState } from 'react';
import './Configuracion.css';
import '@/Components/UserMenu/ConfigModal/ConfigModal.css';
import '@/Components/UserMenu/ConfigModal/shared/shared.css';
import { initShellChrome } from '@/hooks/Shell/legacy-shell-chrome';
import Sidebar from '@/Components/Sidebar/Sidebar';
import Topbar from '@/Components/Topbar/Topbar';
import ConfigNavSeccion from '@/Components/UserMenu/ConfigModal/ConfigNavSeccion/ConfigNavSeccion';
import ConfigSeccionContenido from '@/Components/UserMenu/ConfigModal/ConfigSeccionContenido/ConfigSeccionContenido';
import {
  ARCHIVO_TABS, ASISTENCIAL_TABS, C_EXTERNA_TABS, CONTABLE_TABS, FINANCIERO_TABS, GENERALES_TABS, INVENTARIO_TABS, REPORTES_TABS, SISTEMAS_TABS,
} from '@/hooks/ConfigContable/catalogos';
import {
  LuBadgeCheck, LuCalendarCheck, LuCalculator, LuChartColumn, LuFolder, LuPackage, LuServerCog, LuSettings2, LuStethoscope, LuWallet,
} from 'react-icons/lu';

// Secciones de configuración agrupadas en la navegación lateral. Antes vivían en
// ConfigModal (menú de usuario); en el modal quedan solo las preferencias
// personales (Perfil, Apariencia, Notificaciones, Seguridad, Clínico).
const GROUPS = [
  {
    id: 'atencion',
    label: 'Atención en salud',
    sections: [
      { id: 'asistencial', label: 'Asistencial', icon: LuStethoscope },
      { id: 'c-externa', label: 'Consulta Externa', icon: LuCalendarCheck },
    ],
  },
  {
    id: 'administrativo',
    label: 'Administrativo y financiero',
    sections: [
      { id: 'contable', label: 'Contable', icon: LuCalculator },
      { id: 'financiero', label: 'Financiero', icon: LuWallet },
      { id: 'inventario', label: 'Inventario', icon: LuPackage },
      { id: 'reportes', label: 'Reportes', icon: LuChartColumn },
    ],
  },
  {
    id: 'sistema',
    label: 'Sistema',
    sections: [
      { id: 'archivo', label: 'Archivo', icon: LuFolder },
      { id: 'generales', label: 'Generales', icon: LuSettings2 },
      { id: 'sistemas', label: 'Sistemas', icon: LuServerCog },
    ],
  },
];

// Ajustes del módulo contable (/contabilidad/configuracion). Por ahora solo
// Habilitación DIAN, que salió del sidebar; todavía no tiene pestañas.
const GROUPS_CONTABLE = [
  {
    id: 'contable',
    label: 'Contable',
    sections: [
      { id: 'habilitacion-dian', label: 'Habilitación DIAN', icon: LuBadgeCheck },
    ],
  },
];

const VARIANTES = {
  general: { groups: GROUPS, pickers: undefined, startCollapsed: false },
  contable: { groups: GROUPS_CONTABLE, pickers: false, startCollapsed: true },
};

// Las secciones con pestañas tienen subnavegación: al elegirla, su lista de pestañas
// reemplaza al nav principal (con botón "Atrás") para no tener dos navegaciones
// verticales.
const SECCIONES_CON_TABS = {
  contable: CONTABLE_TABS,
  inventario: INVENTARIO_TABS,
  generales: GENERALES_TABS,
  asistencial: ASISTENCIAL_TABS,
  'c-externa': C_EXTERNA_TABS,
  reportes: REPORTES_TABS,
  financiero: FINANCIERO_TABS,
  sistemas: SISTEMAS_TABS,
  archivo: ARCHIVO_TABS,
};

export default function Configuracion({ variante = 'general' }) {
  const { groups, pickers, startCollapsed } = VARIANTES[variante];
  const SECTIONS = groups.flatMap((g) => g.sections);
  const esContable = variante === 'contable';
  const [section, setSection] = useState(null); // null = lista de secciones
  const [subTab, setSubTab] = useState(null);
  // Dirección del slide del nav al entrar a una sección ('entra') o volver a la lista ('vuelve').
  const [animNav, setAnimNav] = useState('');
  // Sección de la que se salió con "Atrás": su ítem del nav recupera el foco.
  const volverAFoco = useRef(null);

  useEffect(() => {
    const cleanup = initShellChrome({ startCollapsed });
    return cleanup;
  }, [startCollapsed]);

  // Una sección sin pestañas (Habilitación DIAN) se queda en el nav principal,
  // marcada como activa, y el panel avisa que está en construcción.
  const tabsSeccion = section ? (SECCIONES_CON_TABS[section] ?? null) : null;
  const enSubnav = tabsSeccion !== null;
  const tabActual = tabsSeccion?.find((t) => t.id === subTab) ?? tabsSeccion?.[0];

  // Foco: al entrar en una sección, en "Atrás"; al volver, en su ítem del nav.
  useEffect(() => {
    if (enSubnav) {
      document.getElementById('config-nav-back')?.focus();
    } else if (volverAFoco.current) {
      document.getElementById(`config-nav-item-${volverAFoco.current}`)?.focus();
      volverAFoco.current = null;
    }
  }, [enSubnav]);

  function selectSection(id) {
    setSection(id);
    const tabs = SECCIONES_CON_TABS[id];
    if (!tabs) return;
    setSubTab(tabs[0].id);
    setAnimNav('entra');
  }

  function handleBack() {
    volverAFoco.current = section;
    setAnimNav('vuelve');
    setSection(null);
  }

  return (
    <div className="app">
      <Sidebar />

      <div className="main">
        <Topbar
          section={esContable ? (section ? ['Contabilidad', 'Configuración'] : 'Contabilidad') : (section ? 'Configuración' : undefined)}
          page={section ? SECTIONS.find((s) => s.id === section)?.label : 'Configuración'}
          pickers={pickers}
          user={{ name: 'Camilo Grondona', role: 'Administrador', initials: 'CG' }} />

        <div className="content cfg-content">
          <div className="cfg-page-card">
            <nav className="config-nav" aria-label={enSubnav ? 'Subsecciones de configuración' : 'Secciones de configuración'}>
              <h1 className="cfg-nav-title">Ajustes</h1>
              {/* `key` por nivel: al cambiar de nivel se remonta y reproduce el slide. */}
              <div key={enSubnav ? 'sub' : 'main'} className={`config-nav-slide${animNav ? ` ${animNav}` : ''}`}>
                {enSubnav ? (
                  <ConfigNavSeccion
                    titulo={SECTIONS.find((s) => s.id === section)?.label}
                    tabs={tabsSeccion}
                    active={tabActual.id}
                    onChange={setSubTab}
                    onBack={handleBack}
                  />
                ) : groups.map((group) => (
                  <div key={group.id} className="config-nav-group" role="group" aria-labelledby={`config-nav-${group.id}`}>
                    <div className="config-nav-group-label" id={`config-nav-${group.id}`}>{group.label}</div>
                    {group.sections.map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        id={`config-nav-item-${id}`}
                        type="button"
                        className={`config-nav-item${id === section ? ' active' : ''}`}
                        aria-current={id === section ? 'page' : undefined}
                        onClick={() => selectSection(id)}
                      >
                        <Icon className="icon" aria-hidden="true" />
                        {label}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </nav>

            <div className={`config-panel${enSubnav ? ' config-panel-fill' : ''}`}>
              {enSubnav ? (
                <ConfigSeccionContenido key={`${section}-${tabActual.id}`} tab={tabActual} />
              ) : section ? (
                <p className="cfg-page-hint">Esta sección está en construcción.</p>
              ) : (
                <p className="cfg-page-hint">Elige una sección para ver sus opciones.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
