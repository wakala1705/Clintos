'use client';

import './ConfigSeccionContenido.css';
import ConfigCatalogo from '../ConfigCatalogo/ConfigCatalogo';
import { CATALOGOS } from '@/hooks/ConfigContable/catalogos';

// Contenido de la pestaña activa de una sección con subnavegación: el catálogo
// si ya tiene pantalla, o un aviso. La navegación vive en ConfigNavSeccion.
// `key` por pestaña reinicia búsqueda/orden/filtros al cambiar.
export default function ConfigSeccionContenido({ tab }) {
  return (
    <div className="config-section config-section-fill">
      <div className="config-section-title">{tab.label}</div>
      <div className="cfg-seccion-panel" role="tabpanel" id="cfg-tabpanel" aria-labelledby={`cfg-tab-${tab.id}`}>
        {tab.catalogo
          ? <ConfigCatalogo key={tab.catalogo} catalogo={CATALOGOS[tab.catalogo]} />
          : <p className="cfg-seccion-pronto">Esta pantalla estará disponible próximamente.</p>}
      </div>
    </div>
  );
}
