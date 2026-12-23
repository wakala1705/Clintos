'use client';

import './ValoresLoteDian.css';
import FormSelect from '@/Components/FormSelect/FormSelect';
import { GASTOS } from '@/hooks/DocumentosPorPagar/itemDocumento';
import { C_COSTOS } from '@/hooks/DocumentosPorPagar/mockCatalogo';
import { CONCEPTO_OPTIONS, CUENTA_OPTIONS, SEDE_FORM_OPTIONS } from '@/hooks/DocumentosPorPagar/nuevoDocumento';

const CAMPOS = [
  { key: 'idSede', label: 'Sede', options: SEDE_FORM_OPTIONS },
  { key: 'cCosto', label: 'Centro de costo', options: C_COSTOS.map((c) => ({ value: c, label: c })) },
  { key: 'concepto', label: 'Concepto', options: CONCEPTO_OPTIONS },
  { key: 'cuenta', label: 'Cuenta', options: CUENTA_OPTIONS },
  { key: 'codGasto', label: 'Código de gasto', options: GASTOS.map((g) => ({ value: g.codGasto, label: `${g.codGasto} · ${g.gasto}` })) },
];

// Importar reporte DIAN: valores que la DIAN no trae, para las facturas cuyo proveedor no
// tiene predeterminados (hooks/DocumentosPorPagar/predeterminadosTercero.js). Se eligen una
// vez para todo el lote; luego cada borrador se puede corregir. `.fp-section-title` en
// ../shared/shared.css; `.form-field` no existe en esa hoja, se define en ValoresLoteDian.css.
export default function ValoresLoteDian({ lote, onChange, cantidad, disabled = false }) {
  return (
    <section className="vld" aria-labelledby="vld-title">
      <h3 id="vld-title" className="vld-title">Para las facturas sin valores predeterminados</h3>
      <p className="vld-hint">
        {cantidad === 1
          ? '1 factura es de un proveedor sin valores predeterminados: elige con qué se registra.'
          : `${cantidad} facturas son de proveedores sin valores predeterminados: elige con qué se registran.`}
      </p>
      <div className="vld-grid">
        {CAMPOS.map((c) => (
          <div key={c.key} className="form-field">
            <label htmlFor={`vld-${c.key}`} className="fp-section-title">{c.label}</label>
            <FormSelect
              id={`vld-${c.key}`}
              value={lote[c.key]}
              onChange={(v) => onChange({ ...lote, [c.key]: v })}
              options={c.options}
              placeholder="Selecciona una opción"
              disabled={disabled}
              required
            />
          </div>
        ))}
      </div>
    </section>
  );
}
