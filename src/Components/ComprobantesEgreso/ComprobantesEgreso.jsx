'use client';

import { useEffect } from 'react';
import './ComprobantesEgreso.css';
import { initShellChrome } from '@/hooks/Shell/legacy-shell-chrome';
import Sidebar from '@/Components/Sidebar/Sidebar';
import Topbar from '@/Components/Topbar/Topbar';
import PagosCuentasPorPagar from './PagosCuentasPorPagar/PagosCuentasPorPagar';
import Anticipos from './Anticipos/Anticipos';
import { TITULO, getSeccion } from '@/hooks/ComprobantesEgreso/secciones';

// Rutas /contabilidad/comprobantes-de-egreso/<slug>. Solo "pagos-cuentas-por-pagar" y "anticipos"
// tienen contenido; las demás son cascarón (sidebar + topbar + encabezado).
export default function ComprobantesEgreso({ slug }) {
  const seccion = getSeccion(slug);
  const conContenido = slug === 'pagos-cuentas-por-pagar' || slug === 'anticipos';

  useEffect(() => {
    const cleanup = initShellChrome({ startCollapsed: true });
    return cleanup;
  }, []);

  return (
    <div className="app">
      <Sidebar />

      <div className="main">
        <Topbar section={['Contabilidad', TITULO]} page={seccion.title} pickers={false} user={{ name: 'Camilo Grondona', role: 'Administrador', initials: 'CG' }} />

        <div className={`content ce-content${conContenido ? ' ce-content-fit' : ''}`}>
          {slug === 'pagos-cuentas-por-pagar' ? (
            <PagosCuentasPorPagar seccion={seccion} />
          ) : slug === 'anticipos' ? (
            <Anticipos seccion={seccion} />
          ) : (
            <>
              <div className="ce-page-head">
                <div>
                  <h1>{seccion.title}</h1>
                  <p>{seccion.description}</p>
                </div>
              </div>

              <div className="ce-card-shell">
                <p>Esta pantalla está en construcción.</p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
