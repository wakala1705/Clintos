'use client';

import { useEffect, useMemo, useState } from 'react';
import './ConfigAutorizacionPicker.css';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import Button from '@/Components/Button/Button';
import SearchField from '@/Components/SearchField/SearchField';
import { CAMPOS_BUSQUEDA_AUTORIZACION, filtrarAutorizaciones } from '@/hooks/ConfigContable/correcciones';
import { LuCheck, LuFileText } from 'react-icons/lu';

const dinero = (n) => Number(n).toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// 'YYYY-MM-DD' → 'DD/MM/AAAA' sin pasar por Date (evita desfases de zona).
const fechaCorta = (iso) => (iso ? iso.split('-').reverse().join('/') : '');

// Catálogo de autorizaciones para elegir una (el ojo del campo "No. autorización").
// Se busca por número de autorización o por id de afiliado (las dos pestañas de
// la pantalla original, acá como selector "Buscar por"). Clic selecciona; doble
// clic o Enter sobre una fila (o "Elegir") la elige. La tabla reusa las clases
// .cfg-cat-table de ConfigCatalogo.css; el andamiaje del modal, ../shared/shared.css.
export default function ConfigAutorizacionPicker({ autorizaciones, onElegir, onClose }) {
  const [busqueda, setBusqueda] = useState('');
  const [campo, setCampo] = useState('noAutorizacion');
  const [seleccion, setSeleccion] = useState(null);

  useEffect(() => {
    // Captura: que Escape cierre solo este modal y no también ConfigModal.
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose]);

  const visibles = useMemo(
    () => filtrarAutorizaciones(autorizaciones, campo, busqueda),
    [autorizaciones, campo, busqueda],
  );
  // La selección se descarta sola si el filtro deja la fila fuera de la lista.
  const elegida = visibles.find((a) => a.noAutorizacion === seleccion) ?? null;

  return (
    <div className="cfg-overlay" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cfg-modal cfg-picker" role="dialog" aria-modal="true" aria-labelledby="cfg-picker-title">
        <ModalHeader
          icon={LuFileText}
          tone="primary"
          title="Catálogo de autorizaciones"
          titleId="cfg-picker-title"
          onClose={onClose}
          closeLabel="Cerrar catálogo"
        />
        <div className="cfg-modal-body cfg-picker-body">
          <SearchField
            value={busqueda}
            onChange={setBusqueda}
            placeholder="Buscar autorización"
            ariaLabel="Buscar autorización"
            fields={CAMPOS_BUSQUEDA_AUTORIZACION}
            field={campo}
            onChangeField={setCampo}
            className="cfg-picker-search"
            autoFocus
          />
          <div className="cfg-picker-wrap cfg-cat-tablewrap">
            <table className="cfg-cat-table">
              <thead>
                <tr>
                  <th scope="col">Consecutivo</th>
                  <th scope="col">No. autorización</th>
                  <th scope="col">Id. afiliado</th>
                  <th scope="col">Nombre afiliado</th>
                  <th scope="col">Fecha</th>
                  <th scope="col" className="cfg-num">Valor total</th>
                  <th scope="col" className="cfg-num">Valor copago</th>
                </tr>
              </thead>
              <tbody>
                {visibles.length === 0 && (
                  <tr>
                    <td colSpan={7}><p className="cfg-cat-vacio">Ninguna autorización coincide con la búsqueda.</p></td>
                  </tr>
                )}
                {visibles.map((a) => {
                  const esSel = elegida?.noAutorizacion === a.noAutorizacion;
                  return (
                    <tr
                      key={a.noAutorizacion}
                      className={esSel ? 'cfg-fila-sel' : undefined}
                      aria-selected={esSel}
                      tabIndex={0}
                      onClick={() => setSeleccion(a.noAutorizacion)}
                      onDoubleClick={() => onElegir(a.noAutorizacion)}
                      onKeyDown={(e) => {
                        if (e.key === ' ') {
                          e.preventDefault();
                          setSeleccion(a.noAutorizacion);
                        } else if (e.key === 'Enter') {
                          e.preventDefault();
                          onElegir(a.noAutorizacion);
                        }
                      }}
                    >
                      <td>{a.consecutivo}</td>
                      <td>{a.noAutorizacion}</td>
                      <td>{a.idAfiliado}</td>
                      <td>{a.nombreAfiliado}</td>
                      <td>{fechaCorta(a.fecha)}</td>
                      <td className="cfg-num">{dinero(a.valorTotal)}</td>
                      <td className="cfg-num">{dinero(a.valorCopago)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="cfg-cat-footer" aria-live="polite">
            {visibles.length} {visibles.length === 1 ? 'autorización' : 'autorizaciones'}
          </div>
        </div>
        <div className="cfg-modal-footer">
          <Button variant="secondary" onClick={onClose}>Cerrar</Button>
          <Button icon={LuCheck} disabled={!elegida} onClick={() => elegida && onElegir(elegida.noAutorizacion)}>Elegir</Button>
        </div>
      </div>
    </div>
  );
}
