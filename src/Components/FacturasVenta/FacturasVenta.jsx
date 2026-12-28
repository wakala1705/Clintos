'use client';

import { useEffect } from 'react';
import './FacturasVenta.css';
import { initShellChrome } from '@/hooks/Shell/legacy-shell-chrome';
import Sidebar from '@/Components/Sidebar/Sidebar';
import Topbar from '@/Components/Topbar/Topbar';
import ListaDocumentos from './ListaDocumentos/ListaDocumentos';

// Ruta /contabilidad/facturacion/facturas-de-venta (Contable → Facturación):
// consulta de facturas de venta y sus notas. Las facturas no se crean aquí.
export default function FacturasVenta() {
  useEffect(() => {
    const cleanup = initShellChrome({ startCollapsed: true });
    return cleanup;
  }, []);

  return (
    <div className="app">
      <Sidebar />

      <div className="main">
        <Topbar section="Facturación" page="Facturas de venta" pickers={false} user={{ name: 'Camilo Grondona', role: 'Administrador', initials: 'CG' }} />

        <div className="content fve-content">
          <div className="fve-page-head">
            <div>
              <h1>Facturas de venta</h1>
              <p>Consulta las facturas de venta y sus notas crédito y débito.</p>
            </div>
          </div>

          <ListaDocumentos />
        </div>
      </div>
    </div>
  );
}
