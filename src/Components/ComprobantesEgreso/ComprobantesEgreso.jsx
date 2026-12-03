'use client';

import { useEffect } from 'react';
import './ComprobantesEgreso.css';
import { initShellChrome } from '@/hooks/Shell/legacy-shell-chrome';
import Sidebar from '@/Components/Sidebar/Sidebar';
import Topbar from '@/Components/Topbar/Topbar';
import { TITULO, getSeccion } from '@/hooks/ComprobantesEgreso/secciones';

// Rutas /contabilidad/comprobantes-de-egreso/<slug> — por ahora solo el cascarón
// (sidebar + topbar + encabezado); el contenido es la siguiente iteración.
export default function ComprobantesEgreso({ slug }) {
  const seccion = getSeccion(slug);

  useEffect(() => {
    const cleanup = initShellChrome({ startCollapsed: true });
    return cleanup;
  }, []);

  return (
    <div className="app">
      <Sidebar />

      <div className="main">
        <Topbar section={['Contabilidad', TITULO]} page={seccion.title} pickers={false} user={{ name: 'Camilo Grondona', role: 'Administrador', initials: 'CG' }} />

        <div className="content ce-content">
          <div className="ce-page-head">
            <div>
              <h1>{seccion.title}</h1>
              <p>{seccion.description}</p>
            </div>
          </div>

          <div className="ce-card-shell">
            <p>Esta pantalla está en construcción.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
