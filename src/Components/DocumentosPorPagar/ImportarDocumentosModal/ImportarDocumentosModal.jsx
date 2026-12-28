'use client';

import {
  Fragment, useCallback, useEffect, useMemo, useRef, useState,
} from 'react';
import {
  LuChevronRight, LuCircleAlert, LuDownload, LuFileSpreadsheet, LuFileUp, LuRefreshCw, LuUpload, LuX,
} from 'react-icons/lu';
import './ImportarDocumentosModal.css';
import Badge from '@/Components/Badge/Badge';
import Button from '@/Components/Button/Button';
import DescartarDocumentoModal from '@/Components/DocumentosPorPagar/DescartarDocumentoModal/DescartarDocumentoModal';
import ItemsTable from '@/Components/DocumentosPorPagar/ItemsTable/ItemsTable';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';
import {
  NOMBRE_PLANTILLA, RUTA_PLANTILLA, analizarImportacion, ordenarParaRevision,
  erroresACsv, nombreArchivoErrores, totalAImportar,
} from '@/hooks/DocumentosPorPagar/importar';
import { importarDocumentos } from '@/hooks/DocumentosPorPagar/documentosService';
import { leerXlsx } from '@/hooks/DocumentosPorPagar/leerXlsx';
import ValoresLoteDian from '@/Components/DocumentosPorPagar/ValoresLoteDian/ValoresLoteDian';
import {
  LOTE_VACIO, analizarDian, esReporteDian, loteCompleto,
} from '@/hooks/DocumentosPorPagar/importarDian';

// Solo las excepciones llevan badge: las filas que se importan son lo normal (las cuenta su
// tarjeta del resumen) y un badge verde en cada una tapaba a las que hay que revisar.
const ESTADO_FILA = {
  duplicado: { tone: 'warn', label: 'Ya existe' },
  error: { tone: 'danger', label: 'Con errores' },
  'nota-credito': { tone: 'neutral', label: 'Nota crédito: no se importa' },
};

// La plantilla es un archivo estático (public/plantillas/), generado desde las columnas de importar.js.
// CSV con un error por fila (hoja, fila, factura, motivo) para corregir el archivo en Excel.
function descargarErrores(documentos, nombreArchivo) {
  const url = URL.createObjectURL(new Blob([erroresACsv(documentos)], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreArchivoErrores(nombreArchivo);
  a.click();
  URL.revokeObjectURL(url);
}

function descargarPlantilla() {
  const a = document.createElement('a');
  a.href = RUTA_PLANTILLA;
  a.download = NOMBRE_PLANTILLA;
  a.click();
}

// Bajo los ítems desplegados: qué % venían vacíos en el archivo y se tomaron del tercero.
// Es lo único de los impuestos que la persona no escribió, así que se nombra ítem por ítem.
function PctsDelTercero({ items, pcts }) {
  const conPcts = items.map((it, i) => ({ item: it.item, nombres: pcts[i] ?? [] })).filter((x) => x.nombres.length);
  if (!conPcts.length) return null;
  return (
    <p className="imd-pcts-tercero">
      <strong>Con los % del tercero</strong> (venían vacíos en el archivo):{' '}
      {conPcts.map((x) => (conPcts.length === 1 && items.length === 1
        ? x.nombres.join(', ')
        : `ítem ${x.item}: ${x.nombres.join(', ')}`)).join(' · ')}.
    </p>
  );
}

const ERROR_LECTURA = {
  plantilla: 'No se pudo leer el archivo. Usa la plantilla de Excel (.xlsx), guardada como libro de Excel.',
  ambos: 'No se pudo leer el archivo. Usa la plantilla de Excel o el reporte de documentos de la DIAN (.xlsx).',
};

/** Lee el .xlsx y decide su formato. { hojas, formato: 'plantilla' | 'dian' } o { error }. */
async function leerArchivo(file, aceptaDian) {
  try {
    const hojas = await leerXlsx(await file.arrayBuffer());
    if (aceptaDian && esReporteDian(hojas)) return { hojas, formato: 'dian' };
    if (aceptaDian && !hojas.some((h) => ['encabezado', 'detalle'].includes(h.nombre.trim().toLowerCase()))) {
      return { error: 'El archivo no es la plantilla ni un reporte de documentos de la DIAN.' };
    }
    return { hojas, formato: 'plantilla' };
  } catch {
    return { error: aceptaDian ? ERROR_LECTURA.ambos : ERROR_LECTURA.plantilla };
  }
}

// Importar documentos por pagar desde la plantilla de Excel: hoja Encabezado (una fila por
// documento) + hoja Detalle (una fila por ítem). Formato en hooks/DocumentosPorPagar/importar.js.
// Dos pasos: elegir el archivo → vista previa con lo que se importa, lo que ya existe y lo que
// tiene errores, ANTES de tocar el catálogo. Solo entran los documentos sin errores y que no
// existan: como borradores. `existentes`: facturas de la pantalla (para los duplicados); `todas`:
// las de todas las pantallas (la numeración es una sola).
// En Implementación (`formatos` con 'dian') también acepta el reporte de documentos de la DIAN
// (hooks/DocumentosPorPagar/importarDian.js): mismo flujo, con los ítems calculados de los totales.
// .modal-overlay / .modal-card / .modal-footer y .dpp-table* en ../shared/shared.css.
export default function ImportarDocumentosModal({ existentes, todas = existentes, onClose, onImportar, formatos = ['plantilla'] }) {
  const aceptaDian = formatos.includes('dian');
  const [archivo, setArchivo] = useState(null); // { nombre, hojas?, formato?, error? }
  const [lote, setLote] = useState(LOTE_VACIO);
  const [arrastrando, setArrastrando] = useState(false);
  const [filtro, setFiltro] = useState(null); // null = todas | 'nuevo' | 'duplicado' | 'error' | 'nota-credito'
  const [abiertos, setAbiertos] = useState(() => new Set()); // claves de las filas desplegadas

  function alternar(clave) {
    setAbiertos((prev) => {
      const sig = new Set(prev);
      if (sig.has(clave)) sig.delete(clave); else sig.add(clave);
      return sig;
    });
  }

  function onKeyDownFila(e, clave) {
    // Enter/Espacio sobre el chevron lo activa a él, no a la fila.
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      alternar(clave);
    }
  }
  const inputRef = useRef(null);

  // Mientras importa no se cierra (X, Cancelar, Escape, clic fuera) ni se cambia de archivo:
  // la "llamada al servidor" está en curso. Si falla, el modal queda igual para reintentar.
  const [importando, setImportando] = useState(false);
  const [errorImportar, setErrorImportar] = useState(null);
  // Con una vista previa cargada, cerrar pide confirmar (DescartarDocumentoModal): se pierde el
  // análisis y habría que volver a elegir el archivo. Sin archivo (o ilegible) cierra directo.
  const [saliendo, setSaliendo] = useState(false);

  async function leer(file) {
    if (!file) return;
    setFiltro(null);
    setAbiertos(new Set());
    setLote(LOTE_VACIO);
    setArchivo({ nombre: file.name, ...(await leerArchivo(file, aceptaDian)) });
  }

  function elegirOtro() {
    setErrorImportar(null);
    setArchivo(null);
    if (inputRef.current) inputRef.current.value = '';
  }

  const esDian = archivo?.formato === 'dian';
  const resultado = useMemo(() => {
    if (!archivo) return null;
    if (archivo.error) return { error: archivo.error, documentos: [] };
    try {
      return esDian ? analizarDian(archivo.hojas, existentes, lote) : analizarImportacion(archivo.hojas, existentes);
    } catch {
      return { error: aceptaDian ? ERROR_LECTURA.ambos : ERROR_LECTURA.plantilla, documentos: [] };
    }
  }, [archivo, esDian, aceptaDian, existentes, lote]);
  const conVistaPrevia = Boolean(resultado && !resultado.error);

  const pedirCerrar = useCallback(() => {
    if (importando) return;
    if (conVistaPrevia) setSaliendo(true);
    else onClose();
  }, [importando, conVistaPrevia, onClose]);

  useEffect(() => {
    function handleKeyDown(e) {
      // Con la confirmación abierta, Escape es suyo (= seguir revisando).
      if (e.key === 'Escape' && !saliendo) pedirCerrar();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [pedirCerrar, saliendo]);
  const docs = resultado && !resultado.error ? resultado.documentos : null;
  const cuenta = (estado) => docs?.filter((d) => d.estado === estado).length ?? 0;
  const nNuevos = cuenta('nuevo');
  // Tabla en orden de revisión: errores, ya existen y al final los que se importan.
  const filas = docs ? ordenarParaRevision(docs) : [];
  const total = docs ? totalAImportar(docs) : 0;
  const filasVisibles = filtro ? filas.filter((d) => d.estado === filtro) : filas;
  const faltaLote = Boolean(esDian && resultado?.necesitanLote > 0 && !loteCompleto(lote));
  const notasCredito = docs?.filter((d) => d.estado === 'nota-credito') ?? [];
  const totalNotas = notasCredito.reduce((s, d) => s + d.total, 0);
  const hojaPrincipal = resultado?.hojaPrincipal ?? 'Encabezado';

  async function handleImportar() {
    if (importando) return;
    setImportando(true);
    setErrorImportar(null);
    try {
      const { documentos: nuevos, tercerosCreados } = await importarDocumentos(docs, todas, resultado.tercerosNuevos ?? []);
      // Si sale bien, el padre cierra este modal y avisa con un toast.
      onImportar(nuevos, { tercerosCreados });
    } catch {
      setErrorImportar('No se pudieron importar las facturas. Revisa tu conexión e intenta de nuevo.');
      setImportando(false);
    }
  }

  return (
    <div className="modal-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) pedirCerrar(); }}>
      <div className={`modal-card imd-modal${docs ? ' imd-modal-preview' : ''}`} role="dialog" aria-modal="true" aria-labelledby="imd-title">
        <ModalHeader
          icon={LuUpload}
          tone="primary"
          title="Importar facturas"
          titleId="imd-title"
          subtitle={aceptaDian
            ? 'Crea borradores desde la plantilla de Excel o el reporte de documentos de la DIAN.'
            : 'Crea borradores desde la plantilla de Excel: encabezado y detalle.'}
          onClose={pedirCerrar}
        />

        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="sr-only"
          id="imd-input"
          tabIndex={-1}
          onChange={(e) => leer(e.target.files?.[0])}
        />

        {!docs ? (
          <div className="imd-body">
            {/* La plantilla se lee primero (se necesita antes), pero como enlace: la acción
                principal es subir el archivo, que se repite cada vez; la plantilla se baja una. */}
            <p className="imd-plantilla">
              <LuFileSpreadsheet className="imd-plantilla-icon" aria-hidden="true" />
              <span>¿Primera vez?</span>
              <button type="button" className="imd-plantilla-link" onClick={descargarPlantilla}>
                Descarga la plantilla de Excel
                <LuDownload className="imd-plantilla-link-icon" aria-hidden="true" />
              </button>
            </p>

            <div
              className={`imd-drop${arrastrando ? ' activo' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
              onDragLeave={() => setArrastrando(false)}
              onDrop={(e) => { e.preventDefault(); setArrastrando(false); leer(e.dataTransfer.files?.[0]); }}
            >
              <span className="imd-drop-icon-wrap" aria-hidden="true">
                <LuFileUp className="imd-drop-icon" />
              </span>
              <p className="imd-drop-text">
                <strong>Arrastra tu archivo aquí</strong>
                <span>o selecciónalo desde tu equipo</span>
              </p>
              <Button icon={LuUpload} onClick={() => inputRef.current?.click()}>Seleccionar archivo</Button>
              <span className="imd-drop-hint">{aceptaDian ? 'Plantilla de Excel o reporte de documentos de la DIAN (.xlsx)' : 'Formato permitido: Excel (.xlsx)'}</span>
            </div>

            {resultado?.error && (
              <p className="imd-error" role="alert">
                <LuCircleAlert className="icon" aria-hidden="true" />
                <span><strong>{archivo.nombre}:</strong> {resultado.error}</span>
              </p>
            )}

            <div className="imd-ayuda">
              <p>Entran como borrador. Antes de importar verás cuáles ya existen o tienen errores.</p>
              {/* El detalle solo lo necesita quien llena la plantilla: plegado. */}
              <details className="imd-ayuda-detalle">
                <summary>
                  <LuChevronRight className="imd-ayuda-chev" aria-hidden="true" />
                  {aceptaDian ? '¿Qué archivos puedo subir?' : '¿Cómo se llena la plantilla?'}
                </summary>
                <p>
                  Tiene dos hojas: <strong>Encabezado</strong>, una fila por factura, y <strong>Detalle</strong>, una fila
                  por ítem. Cada ítem se une a su factura por <strong>Id tercero</strong> y <strong>N° documento</strong>.
                  Los impuestos se calculan solos; si dejas vacíos los porcentajes de IVA y retenciones, se usan los del tercero.
                </p>
                {aceptaDian && (
                  <p>
                    También puedes subir el <strong>reporte de documentos de la DIAN</strong> tal como se descarga del
                    portal: se importan las facturas electrónicas recibidas, con sus ítems calculados del IVA y el total.
                  </p>
                )}
              </details>
            </div>
          </div>
        ) : (
          <div className="imd-body imd-body-preview">
            <div className="imd-archivo">
              <LuFileSpreadsheet className="icon" aria-hidden="true" />
              <span className="imd-archivo-nombre">{archivo.nombre}</span>
              {cuenta('error') > 0 && (
                <Button variant="outline" size="sm" icon={LuDownload} onClick={() => descargarErrores(docs, archivo.nombre)}>
                  Descargar errores
                </Button>
              )}
              <Button variant="secondary" size="sm" icon={LuRefreshCw} onClick={elegirOtro} disabled={importando}>Elegir otro archivo</Button>
            </div>

            {errorImportar && (
              <p className="imd-error" role="alert">
                <LuCircleAlert className="icon" aria-hidden="true" />
                <span>{errorImportar}</span>
              </p>
            )}

            {esDian && resultado.necesitanLote > 0 && (
              <ValoresLoteDian lote={lote} onChange={setLote} cantidad={resultado.necesitanLote} disabled={importando} />
            )}

            {esDian && resultado.ignoradas.total > 0 && (
              <p className="imd-ignoradas">
                {resultado.ignoradas.total === 1 ? '1 fila no es una factura recibida' : `${resultado.ignoradas.total} filas no son facturas recibidas`}
                {' ('}
                {[
                  resultado.ignoradas.emitidas && `${resultado.ignoradas.emitidas} emitidas por la empresa`,
                  resultado.ignoradas.eventos && `${resultado.ignoradas.eventos} eventos`,
                  resultado.ignoradas.otros && `${resultado.ignoradas.otros} otros`,
                ].filter(Boolean).join(', ')}
                ): no se importan.
              </p>
            )}

            {/* Cada tarjeta filtra la tabla a su grupo; un 2.º clic vuelve a mostrar todas. */}
            <ul className="imd-resumen" aria-label="Resumen de la importación (filtra la tabla)">
              {(esDian ? ['nuevo', 'duplicado', 'error', 'nota-credito'] : ['nuevo', 'duplicado', 'error']).map((e) => (
                <li key={e}>
                  <button
                    type="button"
                    className={`imd-resumen-item imd-res-${e}${filtro === e ? ' activo' : ''}`}
                    aria-pressed={filtro === e}
                    disabled={cuenta(e) === 0}
                    onClick={() => setFiltro((f) => (f === e ? null : e))}
                  >
                    <span className="imd-resumen-n">{cuenta(e)}</span>
                    <span>{{ nuevo: 'se importan', duplicado: 'ya existen (se omiten)', error: 'con errores (se omiten)', 'nota-credito': 'notas crédito (no se importan)' }[e]}</span>
                    {e === 'nota-credito' && notasCredito.length > 0 && (
                      <span className="imd-resumen-total">
                        Valor <strong>{formatMoneda(totalNotas)}</strong>
                      </span>
                    )}
                    {e === 'nuevo' && nNuevos > 0 && (
                      <span className="imd-resumen-total">
                        Total <strong>{formatMoneda(total)}</strong>
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>

            {filtro && (
              <p className="imd-filtro-aviso" role="status">
                Mostrando {filasVisibles.length} de {filas.length} {esDian ? 'documentos' : 'facturas'}.
                <button type="button" className="imd-filtro-ver-todas" onClick={() => setFiltro(null)}>Ver todas</button>
              </p>
            )}

            <div className="imd-table-card">
              <div className="dpp-table-wrap">
                <table className="dpp-table imd-table">
                  <thead>
                    <tr>
                      <th className="imd-toggle-th"><span className="sr-only">Ver ítems</span></th>
                      <th className="dpp-num imd-fila-th" title={`Fila del Excel (hoja ${hojaPrincipal})`}>Fila</th>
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
                    {filasVisibles.map((d) => {
                      // Solo las que se importan se despliegan: las de errores no tienen ítems
                      // calculados y las que ya existen no entran al catálogo.
                      const desplegable = d.estado === 'nuevo' && d.items.length > 0;
                      const abierto = desplegable && abiertos.has(d.clave);
                      const idItems = `imd-items-${d.clave}`;
                      const clases = [
                        d.estado !== 'nuevo' && d.estado !== 'nota-credito' && 'imd-row-omitida imd-row-con-detalle',
                        d.estado === 'nota-credito' && 'imd-row-omitida',
                        desplegable && 'imd-row-desplegable',
                        abierto && 'imd-row-abierta',
                      ].filter(Boolean).join(' ') || undefined;
                      return (
                      <Fragment key={d.clave}>
                      <tr
                        className={clases}
                        tabIndex={desplegable ? 0 : undefined}
                        aria-expanded={desplegable ? abierto : undefined}
                        onClick={desplegable ? () => alternar(d.clave) : undefined}
                        onKeyDown={desplegable ? (e) => onKeyDownFila(e, d.clave) : undefined}
                      >
                        <td className="imd-toggle-td">
                          {desplegable && (
                            <button
                              type="button"
                              className="dpp-acc-btn imd-toggle"
                              aria-expanded={abierto}
                              aria-controls={idItems}
                              aria-label={`${abierto ? 'Ocultar' : 'Ver'} ítems de la factura ${d.noDocumento}`}
                              onClick={(e) => { e.stopPropagation(); alternar(d.clave); }}
                            >
                              <LuChevronRight className="icon" aria-hidden="true" />
                            </button>
                          )}
                        </td>
                        {/* Fila del Excel: casi siempre de Encabezado (lo dice el encabezado de la
                            columna); solo un ítem sin factura sale de Detalle, y lo nombra. */}
                        <td className="dpp-num imd-fila-td">
                          <div className="dpp-cell-2">
                            <span>{d.fila.n}</span>
                            {d.fila.hoja !== hojaPrincipal && <span className="dpp-sub">{d.fila.hoja}</span>}
                          </div>
                        </td>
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
                        <td>{d.fecha ? formatFecha(d.fecha) : '—'}</td>
                        <td>{d.vence ? formatFecha(d.vence) : '—'}</td>
                        <td className="dpp-num">{d.nItems}</td>
                        <td className="dpp-num dpp-strong">{d.estado === 'error' ? '—' : formatMoneda(d.total)}</td>
                        <td>
                          <div className="imd-resultado">
                            {ESTADO_FILA[d.estado] && (
                              <Badge tone={ESTADO_FILA[d.estado].tone}>{ESTADO_FILA[d.estado].label}</Badge>
                            )}
                            {d.estado === 'nuevo' && d.terceroNuevo && <Badge tone="info">Tercero nuevo</Badge>}
                          </div>
                        </td>
                      </tr>
                      {abierto && (
                        <tr className="imd-row-items" id={idItems}>
                          <td colSpan={9}>
                            <ItemsTable items={d.items} />
                            <PctsDelTercero items={d.items} pcts={d.pctsDelTercero ?? []} />
                            {d.notas?.length > 0 && (
                              <ul className="imd-notas">
                                {d.notas.map((n) => <li key={n}>{n}</li>)}
                              </ul>
                            )}
                          </td>
                        </tr>
                      )}
                      {d.estado === 'duplicado' && (
                        <tr className="imd-row-detalle">
                          <td colSpan={9}>Ya está en el catálogo como la factura {d.numeroExistente}: no se importa.</td>
                        </tr>
                      )}
                      {d.estado === 'nuevo' && d.items.length === 0 && (
                        <tr className="imd-row-detalle">
                          <td colSpan={9}>Elige los valores del lote para calcular sus ítems.</td>
                        </tr>
                      )}
                      {d.estado === 'error' && (
                        <tr className="imd-row-detalle">
                          <td colSpan={9}>
                            <ul className="imd-errores">
                              {d.errores.map((err) => <li key={err}>{err}</li>)}
                            </ul>
                          </td>
                        </tr>
                      )}
                      </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        <div className="modal-footer">
          <Button variant="secondary" onClick={pedirCerrar} disabled={importando}>Cancelar</Button>
          {/* Solo con vista previa: antes de elegir archivo (o si no se pudo leer) un
              "Importar 0 facturas" deshabilitado no dice nada. Con vista previa y 0 importables
              sí se muestra deshabilitado: ahí el 0 es información. */}
          {docs && (
            <Button
              icon={LuUpload}
              onClick={handleImportar}
              disabled={nNuevos === 0 || faltaLote}
              title={faltaLote ? 'Elige los valores para las facturas sin valores predeterminados.' : undefined}
              loading={importando}
            >
              {importando
                ? (nNuevos === 1 ? 'Importando 1 factura…' : `Importando ${nNuevos} facturas…`)
                : (nNuevos === 1 ? 'Importar 1 factura' : `Importar ${nNuevos} facturas`)}
            </Button>
          )}
        </div>
      </div>

      {saliendo && (
        <DescartarDocumentoModal
          titulo="¿Cerrar sin importar?"
          descripcion="No se importará ninguna factura de este archivo. Para hacerlo después, tendrás que volver a elegirlo."
          seguirLabel="Seguir revisando"
          descartarLabel="Sí, cerrar"
          descartarIcon={LuX}
          onSeguir={() => setSaliendo(false)}
          onDescartar={onClose}
        />
      )}
    </div>
  );
}
