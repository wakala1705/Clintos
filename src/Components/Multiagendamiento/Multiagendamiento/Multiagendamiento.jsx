'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import './Multiagendamiento.css';
import { initShellChrome } from '@/hooks/Shell/legacy-shell-chrome';
import Sidebar from '@/Components/Sidebar/Sidebar';
import Topbar from '@/Components/Topbar/Topbar';
import Asistente from '../Asistente/Asistente';
import ConsultarProgramacion from '../ConsultarProgramacion/ConsultarProgramacion';

const RUTA_AGENDA = '/programar-cita';

// Shell de la ruta /programar-cita/multiagendamiento (spec 2026-12-10):
// Sidebar + Topbar y, en el área de contenido, el asistente de 9 pasos.
// Con ?programacion=<id> muestra la consulta de esa programación.
export default function Multiagendamiento() {
  const router = useRouter();
  const idProgramacion = useSearchParams().get('programacion');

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
          page={idProgramacion ? 'Consultar programación' : 'Multiagendamiento'}
          user={{ name: 'Camilo Grondona', role: 'Administrador', initials: 'CG' }}
        />
        <div className="content mag-content">
          {idProgramacion ? (
            <ConsultarProgramacion
              id={idProgramacion}
              onVolverAsistente={() => router.push('/programar-cita/multiagendamiento')}
              onVolverAgenda={() => router.push(RUTA_AGENDA)}
            />
          ) : (
            <Asistente />
          )}
        </div>
      </div>
    </div>
  );
}
