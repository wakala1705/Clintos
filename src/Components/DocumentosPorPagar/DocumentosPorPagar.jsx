'use client';

import { useEffect } from 'react';
import './DocumentosPorPagar.css';
import { initShellChrome } from '@/hooks/Shell/legacy-shell-chrome';
import Sidebar from '@/Components/Sidebar/Sidebar';
import Topbar from '@/Components/Topbar/Topbar';
import CatalogoDocumentos from './CatalogoDocumentos/CatalogoDocumentos';
import { getSeccion } from '@/hooks/DocumentosPorPagar/secciones';

// Rutas /contabilidad/documentos-por-pagar/<slug> — por ahora solo el cascarón
// (sidebar + topbar + encabezado) de cada sección; ver hooks/DocumentosPorPagar/secciones.js.
// Secciones que muestran la tabla de facturas (Implementación arranca vacía).
const CON_CATALOGO = ['catalogo', 'implementacion'];

export default function DocumentosPorPagar({ slug }) {
  const seccion = getSeccion(slug);

  useEffect(() => {
    const cleanup = initShellChrome({ startCollapsed: true });
    return cleanup;
  }, []);

  return (
    <div className="app">
      <Sidebar />

      <div className="main">
        <Topbar section={['Contabilidad', 'Documentos por pagar']} page={seccion.title} pickers={false} user={{ name: 'Camilo Grondona', role: 'Administrador', initials: 'CG' }} />

        <div className={`content dpp-content${CON_CATALOGO.includes(slug) ? ' dpp-content-fit' : ''}`}>
          {CON_CATALOGO.includes(slug) ? (
            <CatalogoDocumentos seccion={seccion} vacio={slug === 'implementacion'} />
          ) : (
            <>
              <div className="dpp-page-head">
                <div>
                  <h1>{seccion.title}</h1>
                  <p>{seccion.description}</p>
                </div>
              </div>

              <div className="dpp-card-shell">
                <p>Esta pantalla está en construcción.</p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
