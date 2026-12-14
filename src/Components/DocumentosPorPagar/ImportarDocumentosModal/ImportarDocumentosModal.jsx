'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import {
  LuCircleAlert, LuDownload, LuFileSpreadsheet, LuFileUp, LuRefreshCw, LuUpload,
} from 'react-icons/lu';
import './ImportarDocumentosModal.css';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import {
  NOMBRE_PLANTILLA, analizarImportacion, construirImportados, plantillaCsv,
} from '@/hooks/DocumentosPorPagar/importar';

const ESTADO_FILA = {
  nuevo: { tone: 'success', label: 'Se importa' },
  duplicado: { tone: 'warn', label: 'Ya existe' },
  error: { tone: 'danger', label: 'Con errores' },
};

function descargar(contenido, nombre) {
  const url = URL.createObjectURL(new Blob([contenido], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

// Importar documentos por pagar desde CSV (formato en hooks/DocumentosPorPagar/importar.js).
// Dos pasos: elegir el archivo → vista previa con lo que se importa, lo que ya existe y lo que
// tiene errores, ANTES de tocar el catálogo. Solo entran los documentos sin errores y que no
// existan: como borradores. `existentes`: documentos actuales del catálogo.
// .modal-overlay / .modal-card / .modal-footer y .dpp-table* en ../shared/shared.css.
export default function ImportarDocumentosModal({ existentes, hoy, onClose, onImportar }) {
  const [archivo, setArchivo] = useState(null); // { nombre, resultado }
  const [arrastrando, setArrastrando] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    function handleKeyDown(e) { if (e.key === 'Escape') onClose(); }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  async function leer(file) {
    if (!file) return;
    const texto = await file.text();
    setArchivo({ nombre: file.name, resultado: analizarImportacion(texto, existentes) });
  }

  function elegirOtro() {
    setArchivo(null);
    if (inputRef.current) inputRef.current.value = '';
  }

  const resultado = archivo?.resultado;
  const docs = resultado && !resultado.error ? resultado.documentos : null;
  const cuenta = (estado) => docs?.filter((d) => d.estado === estado).length ?? 0;
  const nNuevos = cuenta('nuevo');

  function handleImportar() {
    onImportar(construirImportados(docs, existentes));
  }

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal-card imd-modal${docs ? ' imd-modal-preview' : ''}`} role="dialog" aria-modal="true" aria-labelledby="imd-title">
        <ModalHeader
          icon={LuUpload}
          tone="primary"
          title="Importar documentos"
          titleId="imd-title"
          subtitle="Crea borradores desde un archivo CSV, una fila por ítem."
          onClose={onClose}
        />

        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          id="imd-input"
          tabIndex={-1}
          onChange={(e) => leer(e.target.files?.[0])}
        />

        {!docs ? (
          <div className="imd-body">
            <div
              className={`imd-drop${arrastrando ? ' activo' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
              onDragLeave={() => setArrastrando(false)}
              onDrop={(e) => { e.preventDefault(); setArrastrando(false); leer(e.dataTransfer.files?.[0]); }}
            >
              <LuFileUp className="imd-drop-icon" aria-hidden="true" />
              <p className="imd-drop-text">Arrastra el archivo aquí o selecciónalo desde tu equipo.</p>
              <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()}>Seleccionar archivo</Button>
              <span className="imd-drop-hint">Formato permitido: CSV (.csv)</span>
            </div>

            {resultado?.error && (
              <p className="imd-error" role="alert">
                <LuCircleAlert className="icon" aria-hidden="true" />
                <span><strong>{archivo.nombre}:</strong> {resultado.error}</span>
              </p>
            )}

            <div className="imd-ayuda">
              <p>
                Cada fila es un ítem. Las filas con el mismo <strong>Id tercero</strong> y <strong>N° documento</strong> forman
                un documento, que se crea como borrador con sus impuestos calculados. Si dejas vacíos los porcentajes de
                IVA y retenciones, se usan los del tercero.
              </p>
              <p>No se importan los documentos que ya existen en el catálogo ni los que tengan errores; antes de confirmar verás cuáles son.</p>
              <Button variant="outline" size="sm" icon={LuDownload} onClick={() => descargar(plantillaCsv(hoy), NOMBRE_PLANTILLA)}>
                Descargar plantilla
              </Button>
            </div>
          </div>
        ) : (
          <div className="imd-body imd-body-preview">
            <div className="imd-archivo">
              <LuFileSpreadsheet className="icon" aria-hidden="true" />
              <span className="imd-archivo-nombre">{archivo.nombre}</span>
              <Button variant="secondary" size="sm" icon={LuRefreshCw} onClick={elegirOtro}>Elegir otro archivo</Button>
            </div>

            <ul className="imd-resumen" aria-label="Resumen de la importación">
              {['nuevo', 'duplicado', 'error'].map((e) => (
                <li key={e} className={`imd-resumen-item imd-res-${e}`}>
                  <span className="imd-resumen-n">{cuenta(e)}</span>
                  <span>{{ nuevo: 'se importan', duplicado: 'ya existen (se omiten)', error: 'con errores (se omiten)' }[e]}</span>
                </li>
              ))}
            </ul>

            <div className="imd-table-card">
              <div className="dpp-table-wrap">
                <table className="dpp-table imd-table">
                  <thead>
                    <tr>
                      <th>N° documento</th>
                      <th>Tercero</th>
                      <th>Fecha</th>
                      <th>Vence</th>
                      <th className="dpp-num">Ítems</th>
                      <th className="dpp-num">Total</th>
                      <th>Resultado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {docs.map((d) => (
                      <Fragment key={d.clave}>
                      <tr className={[d.estado !== 'nuevo' && 'imd-row-omitida', d.estado !== 'nuevo' && 'imd-row-con-detalle'].filter(Boolean).join(' ') || undefined}>
                        <td>
                          <div className="dpp-cell-2">
                            <span className="dpp-strong">{d.noDocumento || '—'}</span>
                            <span className="dpp-sub">{d.tipoDoc}</span>
                          </div>
                        </td>
                        <td>
                          <div className="dpp-cell-2">
                            <span className="dpp-main dpp-ellipsis" title={d.razonSocial}>{d.razonSocial || '—'}</span>
                            <span className="dpp-sub">Id: {d.idTercero || '—'}</span>
                          </div>
                        </td>
                        <td>{/^\d{4}-/.test(d.fecha) ? formatFecha(d.fecha) : d.fecha}</td>
                        <td>{/^\d{4}-/.test(d.vence) ? formatFecha(d.vence) : d.vence}</td>
                        <td className="dpp-num">{d.items.length}</td>
                        <td className="dpp-num dpp-strong">{d.estado === 'error' ? '—' : formatMoneda(d.total)}</td>
                        <td>
                          <Badge tone={ESTADO_FILA[d.estado].tone}>{ESTADO_FILA[d.estado].label}</Badge>
                        </td>
                      </tr>
                      {d.estado === 'duplicado' && (
                        <tr className="imd-row-detalle">
                          <td colSpan={7}>Ya está en el catálogo como el documento {d.numeroExistente}: no se importa.</td>
                        </tr>
                      )}
                      {d.estado === 'error' && (
                        <tr className="imd-row-detalle">
                          <td colSpan={7}>
                            <ul className="imd-errores">
                              {d.errores.map((err) => <li key={err}>{err}</li>)}
                            </ul>
                          </td>
                        </tr>
                      )}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        <div className="modal-footer">
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button icon={LuUpload} onClick={handleImportar} disabled={nNuevos === 0}>
            {nNuevos === 1 ? 'Importar 1 documento' : `Importar ${nNuevos} documentos`}
          </Button>
        </div>
      </div>
    </div>
  );
}
