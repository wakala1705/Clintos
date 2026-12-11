import { Suspense } from 'react';
import Multiagendamiento from '@/Components/Multiagendamiento/Multiagendamiento/Multiagendamiento';
import '@/Components/Multiagendamiento/shared/shared.css';

export default function MultiagendamientoPage() {
  // Suspense: la pantalla lee ?programacion= (useSearchParams) para consultar una programación creada.
  return (
    <Suspense fallback={null}>
      <Multiagendamiento />
    </Suspense>
  );
}
