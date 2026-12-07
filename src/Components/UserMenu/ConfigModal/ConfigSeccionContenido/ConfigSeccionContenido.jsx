'use client';

import { useState } from 'react';
import './ConfigSeccionContenido.css';
import ConfigCatalogo from '../ConfigCatalogo/ConfigCatalogo';
import ConfigSubNav from '../ConfigSubNav/ConfigSubNav';
import ConfigDatosPropietario from '../ConfigDatosPropietario/ConfigDatosPropietario';
import ConfigCorrecciones from '../ConfigCorrecciones/ConfigCorrecciones';
import ConfigGenTxt from '../ConfigGenTxt/ConfigGenTxt';
import ConfigPlanesPab from '../ConfigPlanesPab/ConfigPlanesPab';
import ConfigLogSeguridad from '../ConfigLogSeguridad/ConfigLogSeguridad';
import ConfigMigrarSeguridad from '../ConfigMigrarSeguridad/ConfigMigrarSeguridad';
import ConfigRegistroLicencia from '../ConfigRegistroLicencia/ConfigRegistroLicencia';
import ConfigValidarEstructuras from '../ConfigValidarEstructuras/ConfigValidarEstructuras';
import { CATALOGOS } from '@/hooks/ConfigContable/catalogos';

// Pantallas que no son un catálogo CRUD: una pestaña las pide con `pantalla`.
const PANTALLAS = {
  'validar-estructuras': ConfigValidarEstructuras,
  'datos-propietario': ConfigDatosPropietario,
  'registro-licencia': ConfigRegistroLicencia,
  'correcciones-estados': ConfigCorrecciones,
  'log-seguridad': ConfigLogSeguridad,
  'migrar-seguridad': ConfigMigrarSeguridad,
  gentxt: ConfigGenTxt,
  'planes-pab': ConfigPlanesPab,
};

// Contenido de la pestaña activa de una sección con subnavegación: el catálogo
// si ya tiene pantalla, o un aviso. Si la pestaña tiene `subtabs` (segundo
// nivel corto), los muestra como pestañas horizontales sobre su contenido. La
// navegación de primer nivel vive en ConfigNavSeccion. `key` por pestaña
// reinicia búsqueda/orden/filtros y el subnivel al cambiar.
export default function ConfigSeccionContenido({ tab }) {
  const [subId, setSubId] = useState(tab.subtabs?.[0].id ?? null);
  const subtab = tab.subtabs?.find((t) => t.id === subId) ?? tab.subtabs?.[0];
  const actual = subtab ?? tab;
  const Pantalla = actual.pantalla ? PANTALLAS[actual.pantalla] : null;

  return (
    <div className="config-section config-section-fill">
      <div className="config-section-title">{tab.label}</div>
      {tab.subtabs && (
        <ConfigSubNav
          tabs={tab.subtabs}
          active={actual.id}
          onChange={setSubId}
          ariaLabel={`Configuración ${tab.label}`}
          orientacion="horizontal"
          idPrefix="cfg-subtab"
          panelId="cfg-subtabpanel"
        />
      )}
      <div
        className={`cfg-seccion-panel${tab.subtabs ? ' con-subtabs' : ''}`}
        role="tabpanel"
        id={tab.subtabs ? 'cfg-subtabpanel' : 'cfg-tabpanel'}
        aria-labelledby={tab.subtabs ? `cfg-subtab-${actual.id}` : `cfg-tab-${tab.id}`}
      >
        {actual.catalogo && <ConfigCatalogo key={actual.catalogo} catalogo={CATALOGOS[actual.catalogo]} />}
        {!actual.catalogo && Pantalla && <Pantalla key={actual.pantalla} />}
        {!actual.catalogo && !Pantalla && <p className="cfg-seccion-pronto">Esta pantalla estará disponible próximamente.</p>}
      </div>
    </div>
  );
}
