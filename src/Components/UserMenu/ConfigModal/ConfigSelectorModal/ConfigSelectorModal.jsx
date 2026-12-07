'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import './ConfigSelectorModal.css';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import Button from '@/Components/Button/Button';
import SearchField from '@/Components/SearchField/SearchField';
import { normalizar } from '@/hooks/ConfigContable/tabla';
import { LuCheck, LuSearch } from 'react-icons/lu';

// Ventana "Seleccionar ..." para elegir un registro de una lista (el botón de
// lupa de un campo `selector`, ver ConfigCatalogoFormModal): buscador, tabla,
// Elegir (o doble clic / Enter) y Salir. Andamiaje: ../shared/shared.css; tabla:
// .cfg-cat-table (ConfigCatalogo.css).
export default function ConfigSelectorModal({
  titulo, columnas, filas, clave, onElegir, onClose,
}) {
  const titleId = useId();
  const [busqueda, setBusqueda] = useState('');
  const [elegida, setElegida] = useState(null);

  useEffect(() => {
    // Captura: que Escape cierre solo esta ventana y no el formulario de debajo.
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose]);

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim());
    return q ? filas.filter((f) => columnas.some((c) => normalizar(f[c.key] ?? '').includes(q))) : filas;
  }, [filas, columnas, busqueda]);
  const actual = visibles.find((f) => f[clave] === elegida) ?? null;

  return (
    <div className="cfg-overlay cfg-sel-overlay" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cfg-modal cfg-sel" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <ModalHeader icon={LuSearch} tone="primary" title={titulo} titleId={titleId} onClose={onClose} />
        <div className="cfg-modal-body cfg-sel-body">
          <SearchField value={busqueda} onChange={setBusqueda} placeholder="Buscar" ariaLabel={`Buscar en ${titulo}`} className="cfg-sel-search" />
          <div className="cfg-cat-tablewrap cfg-sel-tablewrap">
            <table className="cfg-cat-table">
              <thead>
                <tr>{columnas.map((c) => <th key={c.key} scope="col">{c.label}</th>)}</tr>
              </thead>
              <tbody>
                {visibles.length === 0 && (
                  <tr><td colSpan={columnas.length}><p className="cfg-cat-vacio">Ningún registro coincide con la búsqueda.</p></td></tr>
                )}
                {visibles.map((f) => (
                  <tr
                    key={f[clave]}
                    className={actual?.[clave] === f[clave] ? 'cfg-fila-sel' : undefined}
                    aria-selected={actual?.[clave] === f[clave]}
                    tabIndex={0}
                    onClick={() => setElegida(f[clave])}
                    onDoubleClick={() => onElegir(f)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') { e.preventDefault(); onElegir(f); }
                      if (e.key === ' ') { e.preventDefault(); setElegida(f[clave]); }
                    }}
                  >
                    {columnas.map((c) => <td key={c.key}>{f[c.key]}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="cfg-modal-footer">
          <Button variant="secondary" onClick={onClose}>Salir</Button>
          <Button icon={LuCheck} disabled={!actual} onClick={() => onElegir(actual)}>Elegir</Button>
        </div>
      </div>
    </div>
  );
}
