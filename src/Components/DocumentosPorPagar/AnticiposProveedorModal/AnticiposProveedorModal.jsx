'use client';

import { useEffect, useState } from 'react';
import { LuDownload, LuInbox, LuInfo, LuWallet } from 'react-icons/lu';
import './AnticiposProveedorModal.css';
import Button from '@/Components/Button/Button';
import ModalHeader from '@/Components/ModalHeader/ModalHeader';
import {
  anticiposDeTercero, parseMoneda, seleccionDesdeAplicados, validarAplicacion,
} from '@/hooks/DocumentosPorPagar/anticipos';
import { formatFecha, formatMoneda } from '@/hooks/DocumentosPorPagar/formato';

// Importe a aplicar: muestra siempre lo que hay (sin cambiar el texto al enfocar, así el
// clic + seleccionar todo reemplaza el valor) y al salir lo deja con formato de moneda.
function InputImporte({ id, value, onChange, invalid, describedBy, label }) {
  return (
    <input
      id={id}
      className={`anp-importe${invalid ? ' invalido' : ''}`}
      value={value}
      inputMode="decimal"
      placeholder="0,00"
      aria-label={label}
      aria-invalid={invalid}
      aria-describedby={describedBy}
      onFocus={(e) => e.target.select()}
      onBlur={() => {
        const n = parseMoneda(value);
        if (!Number.isNaN(n)) onChange(formatMoneda(n));
      }}
      onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ''))}
    />
  );
}

// Anticipos a proveedores (paso Emisor del nuevo documento): registros contabilizados del
// tercero, lo aplicado y el saldo. Los anticipos (CE) con pendiente se pueden marcar e
// indicar cuánto aplicar a este documento; `onAplicar` recibe [{ numero, valor }] (vacío
// = quitar las aplicaciones). Se monta encima del formulario: Escape cierra solo este
// modal. Base de tabla/totales en ../shared/shared.css.
// `registros`: los del almacén compartido (useRegistrosAnticipos), sin lo que este mismo
// documento ya aplicó (registrosSinDocumento), para que al editarlo vuelva a estar disponible.
export default function AnticiposProveedorModal({ idTercero, razonSocial, registros, aplicados = [], onAplicar, onClose, onExportar }) {
  const { filas, totales } = anticiposDeTercero(idTercero, registros);
  const [seleccion, setSeleccion] = useState(() => seleccionDesdeAplicados(aplicados));
  const [intentado, setIntentado] = useState(false);

  const { errores, total } = validarAplicacion(seleccion, filas);
  const hayErrores = Object.keys(errores).length > 0;
  const conPendiente = filas.filter((f) => f.pendiente > 0);
  // Total en vivo: suma lo que ya se entiende como número aunque otra fila tenga error.
  const totalEnVivo = hayErrores
    ? Object.values(seleccion).reduce((s, v) => s + (parseMoneda(v) || 0), 0)
    : total;

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [onClose]);

  function alternar(fila, marcado) {
    setSeleccion((s) => {
      const next = { ...s };
      if (marcado) next[fila.numero] = formatMoneda(fila.pendiente);
      else delete next[fila.numero];
      return next;
    });
  }

  const todosMarcados = conPendiente.length > 0 && conPendiente.every((f) => f.numero in seleccion);
  function alternarTodos(marcado) {
    setSeleccion(marcado ? Object.fromEntries(conPendiente.map((f) => [f.numero, formatMoneda(f.pendiente)])) : {});
  }

  function handleAplicar() {
    setIntentado(true);
    const r = validarAplicacion(seleccion, filas);
    if (Object.keys(r.errores).length > 0) return;
    onAplicar(r.lista);
  }

  const TOTALES = [
    { key: 'anticipos', label: 'Anticipos', valor: totales.anticipos },
    { key: 'aplicados', label: 'Aplicados', valor: totales.aplicados },
    { key: 'saldo', label: 'Saldo actual', valor: totales.saldo },
    { key: 'documento', label: 'A aplicar en esta factura', valor: totalEnVivo, destacado: true },
  ];

  return (
    <div className="modal-overlay anp-overlay" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card anp-modal" role="dialog" aria-modal="true" aria-labelledby="anp-title">
        <ModalHeader
          icon={LuWallet}
          tone="primary"
          title="Anticipos a proveedores"
          titleId="anp-title"
          subtitle={`${razonSocial} · ${idTercero}`}
          onClose={onClose}
          closeLabel="Cerrar anticipos"
        />

        <div className="anp-body">
          <p className="anp-info">
            <LuInfo className="icon" aria-hidden="true" />
            <span>
              Marca los anticipos con saldo pendiente que quieres aplicar a este documento. Solo
              aparecen los movimientos de las cuentas de anticipos; para definirlas, ve a{' '}
              <strong>Configuración › Contabilidad › Cuentas contables</strong> y usa el botón{' '}
              <strong>Cuentas de anticipos</strong>.
            </span>
          </p>

          <h4 className="anp-section-title">Registros contabilizados</h4>

          <div className="anp-table-card">
            {filas.length === 0 ? (
              <div className="dpp-empty" role="status">
                <LuInbox className="icon" aria-hidden="true" />
                <p>Este tercero no tiene anticipos contabilizados.</p>
              </div>
            ) : (
              <div className="dpp-table-wrap">
                <table className="dpp-table anp-table">
                  <thead>
                    <tr>
                      <th className="anp-col-check">
                        <input
                          type="checkbox"
                          aria-label="Aplicar todos los anticipos con pendiente"
                          checked={todosMarcados}
                          disabled={conPendiente.length === 0}
                          onChange={(e) => alternarTodos(e.target.checked)}
                        />
                      </th>
                      <th>Tipo</th>
                      <th>Número</th>
                      <th>Fecha</th>
                      <th>Concepto</th>
                      <th className="dpp-num">Anticipos</th>
                      <th className="dpp-num">Aplicados</th>
                      <th className="dpp-num">Pendiente</th>
                      <th className="dpp-num">A aplicar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filas.map((f) => {
                      const aplicable = f.pendiente > 0;
                      const marcado = f.numero in seleccion;
                      const error = intentado && marcado ? errores[f.numero] : undefined;
                      return (
                        <tr key={`${f.trns}-${f.numero}`} className={marcado ? 'anp-row-sel' : undefined}>
                          <td className="anp-col-check">
                            {aplicable && (
                              <input
                                type="checkbox"
                                aria-label={`Aplicar anticipo ${f.numero}`}
                                checked={marcado}
                                onChange={(e) => alternar(f, e.target.checked)}
                              />
                            )}
                          </td>
                          <td>{f.trns === 'CE' ? 'Anticipo' : 'Documento'}</td>
                          <td className="dpp-strong">{f.numero}</td>
                          <td>{formatFecha(f.fecha)}</td>
                          <td><span className="dpp-ellipsis anp-concepto" title={f.concepto}>{f.concepto}</span></td>
                          <td className="dpp-num">{f.anticipo ? formatMoneda(f.anticipo) : <span className="dpp-muted">—</span>}</td>
                          <td className="dpp-num">{f.aplicado ? formatMoneda(f.aplicado) : <span className="dpp-muted">—</span>}</td>
                          <td className="dpp-num">
                            {f.trns === 'CE' ? formatMoneda(f.pendiente) : <span className="dpp-muted">—</span>}
                          </td>
                          <td className="dpp-num anp-col-importe">
                            {marcado ? (
                              <>
                                <InputImporte
                                  id={`anp-importe-${f.numero}`}
                                  label={`Valor a aplicar del anticipo ${f.numero}`}
                                  value={seleccion[f.numero]}
                                  invalid={Boolean(error)}
                                  describedBy={error ? `anp-error-${f.numero}` : undefined}
                                  onChange={(v) => setSeleccion((s) => ({ ...s, [f.numero]: v }))}
                                />
                                {error && <span className="anp-error" id={`anp-error-${f.numero}`} role="alert">{error}</span>}
                              </>
                            ) : <span className="dpp-muted">—</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <dl className="dpp-totales anp-totales" aria-label="Totales de anticipos">
              {TOTALES.map((t) => (
                <div key={t.key} className={`dpp-total-cell${t.destacado ? ' destacado' : ''}`}>
                  <dt>{t.label}</dt>
                  <dd>{formatMoneda(t.valor)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="modal-footer anp-footer">
          <Button variant="secondary" icon={LuDownload} onClick={onExportar} disabled={filas.length === 0}>Exportar</Button>
          <span className="anp-footer-spacer" />
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button
            variant="primary"
            onClick={handleAplicar}
            disabled={filas.length === 0 || (Object.keys(seleccion).length === 0 && aplicados.length === 0)}
          >
            {Object.keys(seleccion).length === 0 && aplicados.length > 0 ? 'Quitar anticipos' : 'Aplicar a la factura'}
          </Button>
        </div>
      </div>
    </div>
  );
}
