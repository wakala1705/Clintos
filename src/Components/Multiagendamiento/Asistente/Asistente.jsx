'use client';

import './Asistente.css';
import { useMultiagendamiento } from '@/hooks/Multiagendamiento/useMultiagendamiento';
import { hoyISO } from '@/hooks/Multiagendamiento/multiagendamientoService';

export default function Asistente() {
  const asistente = useMultiagendamiento({ hoy: hoyISO() });
  return <div className="mag-card">{asistente.paso.titulo}</div>;
}
