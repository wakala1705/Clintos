import { Suspense } from 'react';
import ProgramarCita from '@/Components/ProgramarCita/ProgramarCita';
// Estilos compartidos del wizard/consulta de Multiagendamiento, que se abren
// en modal sobre esta página (una sola vez, ver AGENTS.md "Component organization").
import '@/Components/Multiagendamiento/shared/shared.css';

export default function ProgramarCitaPage() {
  // Suspense: la página lee ?programacion= (useSearchParams) para consultar una programación creada.
  return (
    <Suspense fallback={null}>
      <ProgramarCita />
    </Suspense>
  );
}
