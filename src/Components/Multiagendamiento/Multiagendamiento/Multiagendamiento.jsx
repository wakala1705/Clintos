'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import './Multiagendamiento.css';
import { initShellChrome } from '@/hooks/Shell/legacy-shell-chrome';
import Sidebar from '@/Components/Sidebar/Sidebar';
import Topbar from '@/Components/Topbar/Topbar';
import Asistente from '../Asistente/Asistente';

const RUTA_AGENDA = '/programar-cita';

// Shell de la ruta /programar-cita/multiagendamiento (spec 2026-12-10):
// Sidebar + Topbar y, en el área de contenido, el asistente de 9 pasos.
// (La pantalla "Consultar programación" se suma en la Task 17.)
export default function Multiagendamiento() {
  const router = useRouter();

  useEffect(() => {
    const limpiar = initShellChrome({ startCollapsed: true });
    return () => limpiar?.();
  }, []);

  return (
    <div className="app">
      <Sidebar />
      <div className="main">
        <Topbar
          section={['Gestión de agenda', { label: 'Programar cita', href: RUTA_AGENDA, onClick: () => router.push(RUTA_AGENDA) }]}
          page="Multiagendamiento"
          user={{ name: 'Camilo Grondona', role: 'Administrador', initials: 'CG' }}
        />
        <div className="content mag-content">
          <Asistente />
        </div>
      </div>
    </div>
  );
}
