# Importar el reporte de documentos DIAN — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** En Contabilidad → Documentos por pagar → Implementación, el modal Importar acepta también el reporte de documentos electrónicos de la DIAN y crea borradores con ítems calculados de los totales.

**Architecture:** Lógica pura en `src/hooks/DocumentosPorPagar/` (sin React ni `new Date()`, probada con `node --test`): el lector `.xlsx` tolera prefijos de namespace; `importarDian.js` detecta el reporte y lo traduce al **mismo shape de documento** que ya produce `analizarImportacion`, para que la vista previa, el CSV de errores y `construirImportados` se reusen. Los terceros que no existen se crean en un store de sesión que `buscarTercero` consulta. La UI reusa `ImportarDocumentosModal` con una prop `formatos` y agrega `ValoresLoteDian`.

**Tech Stack:** Next.js (App Router, ver `node_modules/next/dist/docs/` antes de tocar rutas), React, JS con JSDoc, `node --test`, ESLint.

**Spec:** `docs/superpowers/specs/2026-12-23-importar-reporte-dian-design.md`

## Global Constraints

- Todo texto de UI en español; la entidad se llama **factura** ("Importar N facturas", "Se importaron…").
- Componentes: un folder por componente con `Componente.jsx` + `Componente.css` bajo `src/Components/DocumentosPorPagar/`; lógica bajo `src/hooks/DocumentosPorPagar/`. Importar con alias `@/`. Los módulos de `src/hooks` se importan entre sí por **ruta relativa con `.js`** (corren con `node --test`).
- Selects: `@/Components/FormSelect/FormSelect` (`onChange` recibe el value). Badges: `@/Components/Badge/Badge` (`tone`: neutral | danger | warn | success | info). Botones: `@/Components/Button/Button`.
- Tipografía y pesos solo con tokens `--fs-*`/`--fw-*`; colores solo con tokens (nunca hex nuevos).
- Íconos: `react-icons/lu`.
- Los datos reales de la muestra (`docs/Assets/documento-dian.xlsx`, no versionado) **no** van a tests ni fixtures: filas sintéticas.
- Commits directo en `main`, mensaje en español estilo `feat: …`, terminando con `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Solo `git add` de los archivos de la tarea (hay cambios ajenos sin commitear en el árbol: no incluirlos).
- Tests: `npm test` (corre `node --test "src/hooks/**/*.test.mjs"`). Un archivo: `node --test src/hooks/DocumentosPorPagar/__tests__/<archivo>.test.mjs`.

## Ajustes a la spec que hace este plan

1. **Sin nota de "diferencia de redondeo"**: base = `round2(IVA / 0,19)` tiene error ≤ 0,005; × 0,19 da ≤ 0,00095, así que `round2(base × 0,19)` siempre vuelve al IVA exacto. La nota sería código muerto. (Task 8 corrige la spec.)
2. **`analizarDian(hojas, existentes, lote)`** sin `hoy`: nada depende de la fecha actual (la fecha contable es la de emisión).
3. **No hay `construirImportadosDian`**: `construirImportados` (existente) pasa a conservar `cufe`/`origen` cuando el documento los trae.
4. **`TERCEROS_SELECTOR` no cambia**; se agrega `tercerosSelector()` (const + creados) y lo usan los dos selectores de Documentos por pagar (`NuevoDocumentoModal`, `ItemDocumentoModal`). Comprobantes de egreso sigue con la const (su validación usa `buscarTercero`, que sí ve los creados).

## Mapa de archivos

| Archivo | Responsabilidad |
|---|---|
| `src/hooks/DocumentosPorPagar/leerXlsx.js` (mod) | Lector .xlsx: tolerar `<x:sheet>`, `<x:row>`… |
| `src/hooks/DocumentosPorPagar/tercerosStore.js` (nuevo) | Lista de terceros creados en la sesión |
| `src/hooks/DocumentosPorPagar/nuevoDocumento.js` (mod) | `buscarTercero` consulta el store; `tercerosSelector()`; `registrarTercerosNuevos()` |
| `src/hooks/DocumentosPorPagar/predeterminadosTercero.js` (nuevo) | Mock: sede/centro de costo/concepto/cuenta/gasto por NIT |
| `src/hooks/DocumentosPorPagar/importar.js` (mod) | Exporta `normalizar`/`aTexto`; orden de `nota-credito`; `construirImportados` conserva `cufe`/`origen` |
| `src/hooks/DocumentosPorPagar/documentosService.js` (mod) | `importarDocumentos(documentos, existentes, terceros)` registra terceros |
| `src/hooks/DocumentosPorPagar/importarDian.js` (nuevo) | Detección y análisis del reporte DIAN |
| `src/Components/DocumentosPorPagar/ValoresLoteDian/` (nuevo) | 5 `FormSelect` del lote |
| `src/Components/DocumentosPorPagar/ImportarDocumentosModal/` (mod) | `formatos`, detección, lote, 4.ª tarjeta, badges, notas |
| `src/Components/DocumentosPorPagar/CatalogoDocumentos/CatalogoDocumentos.jsx` (mod) | Pasa `formatos` en Implementación; toast con terceros |
| `src/Components/DocumentosPorPagar/NuevoDocumentoModal/NuevoDocumentoModal.jsx`, `ItemDocumentoModal/ItemDocumentoModal.jsx` (mod) | Usan `tercerosSelector()` |
| `AGENTS.md`, spec (mod) | Documentación |

---

### Task 1: `leerXlsx` tolera prefijos de namespace

**Files:**
- Modify: `src/hooks/DocumentosPorPagar/leerXlsx.js`
- Create: `src/hooks/DocumentosPorPagar/__tests__/fixtures/zipMinimo.mjs`
- Test: `src/hooks/DocumentosPorPagar/__tests__/leerXlsx.test.mjs`

**Interfaces:**
- Consumes: nada nuevo.
- Produces: `leerXlsx(datos)` sin cambio de firma; ahora también lee XML con prefijo (`x:`). Helper de test `zipSinComprimir(archivos: Record<string,string>): Uint8Array`.

- [ ] **Step 1: Crear el helper que arma un ZIP sin compresión** (método 0; el lector no verifica CRC, así que va en 0)

`src/hooks/DocumentosPorPagar/__tests__/fixtures/zipMinimo.mjs`:

```js
// ZIP mínimo sin compresión (método 0) para tests del lector de .xlsx. El lector no
// verifica CRC, así que se deja en 0. archivos: { 'ruta/en/zip.xml': 'contenido' }.
export function zipSinComprimir(archivos) {
  const enc = new TextEncoder();
  const locales = [];
  const centrales = [];
  let offset = 0;
  for (const [nombre, contenido] of Object.entries(archivos)) {
    const n = enc.encode(nombre);
    const d = enc.encode(contenido);
    const local = new Uint8Array(30 + n.length + d.length);
    const vl = new DataView(local.buffer);
    vl.setUint32(0, 0x04034b50, true);
    vl.setUint16(8, 0, true);
    vl.setUint32(18, d.length, true);
    vl.setUint32(22, d.length, true);
    vl.setUint16(26, n.length, true);
    local.set(n, 30);
    local.set(d, 30 + n.length);
    const central = new Uint8Array(46 + n.length);
    const vc = new DataView(central.buffer);
    vc.setUint32(0, 0x02014b50, true);
    vc.setUint16(10, 0, true);
    vc.setUint32(20, d.length, true);
    vc.setUint32(24, d.length, true);
    vc.setUint16(28, n.length, true);
    vc.setUint32(42, offset, true);
    central.set(n, 46);
    locales.push(local);
    centrales.push(central);
    offset += local.length;
  }
  const tamCentral = centrales.reduce((s, c) => s + c.length, 0);
  const fin = new Uint8Array(22);
  const vf = new DataView(fin.buffer);
  vf.setUint32(0, 0x06054b50, true);
  vf.setUint16(8, centrales.length, true);
  vf.setUint16(10, centrales.length, true);
  vf.setUint32(12, tamCentral, true);
  vf.setUint32(16, offset, true);
  const out = new Uint8Array(offset + tamCentral + 22);
  let p = 0;
  for (const b of [...locales, ...centrales, fin]) { out.set(b, p); p += b.length; }
  return out;
}
```

- [ ] **Step 2: Escribir el test que falla** (agregar al final de `leerXlsx.test.mjs`, y el import arriba)

```js
import { zipSinComprimir } from './fixtures/zipMinimo.mjs';

// Como lo exporta la DIAN (OpenXML SDK): todo con prefijo x:, rutas absolutas en los rels y BOM.
test('lee un libro con prefijo de namespace (x:sheet, x:row, x:c, x:si)', async () => {
  const NS = 'xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  const bytes = zipSinComprimir({
    'xl/workbook.xml': `<?xml version="1.0"?><x:workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ${NS}><x:sheets><x:sheet name="Rp_Doc_1" sheetId="1" r:id="rId2" /></x:sheets></x:workbook>`,
    'xl/_rels/workbook.xml.rels': '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Type="worksheet" Target="/xl/worksheets/sheet1.xml" Id="rId2" /></Relationships>',
    'xl/sharedStrings.xml': `<?xml version="1.0"?><x:sst ${NS}><x:si><x:t>NIT Emisor</x:t></x:si><x:si><x:t>Total</x:t></x:si><x:si><x:t>900219834</x:t></x:si></x:sst>`,
    'xl/worksheets/sheet1.xml': `\uFEFF<?xml version="1.0"?><x:worksheet ${NS}><x:cols><x:col min="1" max="1" width="9" /></x:cols><x:sheetData>`
      + '<x:row r="1"><x:c r="A1" t="s"><x:v>0</x:v></x:c><x:c r="B1" t="s"><x:v>1</x:v></x:c></x:row>'
      + '<x:row r="2"><x:c r="A2" t="s"><x:v>2</x:v></x:c><x:c r="B2"><x:v>148750.5</x:v></x:c></x:row>'
      + '</x:sheetData></x:worksheet>',
  });
  const hojas = await leerXlsx(bytes);
  assert.deepEqual(hojas, [{ nombre: 'Rp_Doc_1', filas: [['NIT Emisor', 'Total'], ['900219834', 148750.5]] }]);
});
```

- [ ] **Step 3: Correr y verificar que falla**

Run: `node --test src/hooks/DocumentosPorPagar/__tests__/leerXlsx.test.mjs`
Expected: FAIL en el test nuevo (`hojas` es `[]`); los 3 tests previos pasan.

- [ ] **Step 4: Implementar** — en `leerXlsx.js`, agregar debajo de `const u32 = …`:

```js
// Prefijo de namespace opcional: OpenXML SDK (p. ej. el reporte de la DIAN) escribe <x:sheet>,
// <x:row>, <x:c>… en vez de <sheet>, <row>, <c>. Mismo significado.
const P = '(?:\\w+:)?';
const re = (fuente, flags = 'g') => new RegExp(fuente.replaceAll('<', `<${P}`).replaceAll(`<${P}/`, `</${P}`), flags);
```

Y reemplazar las expresiones regulares de elementos:

```js
/** Texto de un <si> o <is>: todos sus <t>, sin la guía fonética (<rPh>). */
const RE_RPH = re('<rPh\\b[\\s\\S]*?</rPh>');
const RE_T = re('<t\\b[^>]*>([\\s\\S]*?)</t>');
const textoRico = (xml) => [...xml.replace(RE_RPH, '').matchAll(RE_T)]
  .map(([, t]) => decodificar(t)).join('');
```

En `leerHoja`:

```js
const RE_ROW = re('<row\\b([^>]*?)(?:/>|>([\\s\\S]*?)</row>)');
const RE_C = re('<c\\b([^>]*?)(?:/>|>([\\s\\S]*?)</c>)');
const RE_V = re('<v\\b[^>]*>([\\s\\S]*?)</v>', '');
```

(declaradas a nivel de módulo, arriba de `leerHoja`) y dentro usar `xml.matchAll(RE_ROW)`, `contenido.matchAll(RE_C)`, `interior.match(RE_V)?.[1]`.

En `leerXlsx`:

```js
  const destinos = Object.fromEntries([...rels.matchAll(re('<Relationship\\b([^>]*)/?>'))].map(([, s]) => {
```

```js
  const compartidos = ss ? [...ss.matchAll(re('<si\\b[^>]*>([\\s\\S]*?)</si>'))].map(([, si]) => textoRico(si)) : [];
```

```js
  for (const [, s] of libro.matchAll(re('<sheet\\b([^>]*)/?>'))) {
```

Nota para el implementador: `re()` inserta el prefijo opcional después de cada `<` y de cada `</` de la fuente; `\b` evita que `<sheet\b` coincida con `<sheets>` y que `<c\b` coincida con `<col>`/`<cols>`. Las `/` de `(?:/>|>…)` no van precedidas de `<`, así que no se tocan.

- [ ] **Step 5: Correr y verificar que pasa**

Run: `node --test src/hooks/DocumentosPorPagar/__tests__/leerXlsx.test.mjs`
Expected: 4 tests PASS (incluye la plantilla real y el fixture `importacion.xlsx`, sin prefijo).

- [ ] **Step 6: Commit**

```bash
git add src/hooks/DocumentosPorPagar/leerXlsx.js src/hooks/DocumentosPorPagar/__tests__/leerXlsx.test.mjs src/hooks/DocumentosPorPagar/__tests__/fixtures/zipMinimo.mjs
git commit -m "feat: el lector de Excel acepta libros con prefijo de namespace (reporte DIAN)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Terceros creados en la sesión

**Files:**
- Create: `src/hooks/DocumentosPorPagar/tercerosStore.js`
- Modify: `src/hooks/DocumentosPorPagar/nuevoDocumento.js` (`buscarTercero` línea ~70; agregar `tercerosSelector`, `registrarTercerosNuevos`)
- Modify: `src/Components/DocumentosPorPagar/NuevoDocumentoModal/NuevoDocumentoModal.jsx` (import línea ~20, uso línea ~594)
- Modify: `src/Components/DocumentosPorPagar/ItemDocumentoModal/ItemDocumentoModal.jsx` (import línea ~15, uso línea ~457)
- Test: `src/hooks/DocumentosPorPagar/__tests__/tercerosStore.test.mjs`

**Interfaces:**
- Produces:
  - `tercerosStore.js`: `tercerosCreados(): Array<{ id: string, razonSocial: string }>`, `registrarTerceros(lista): number` (agregados), `reiniciarTercerosCreados(): void` (tests).
  - `nuevoDocumento.js`: `buscarTercero(id)` (misma firma; ahora encuentra los creados, con `DATOS_TRIBUTARIOS_DEFECTO`, `plazoDias: PLAZO_DEFECTO`), `tercerosSelector(): Array<{ idTercero, razonSocial, idCiudad, ciudad }>`, `registrarTercerosNuevos(lista: Array<{ id, razonSocial }>): number`.

- [ ] **Step 1: Escribir el test que falla** — `src/hooks/DocumentosPorPagar/__tests__/tercerosStore.test.mjs`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { reiniciarTercerosCreados, tercerosCreados } from '../tercerosStore.js';
import {
  DATOS_TRIBUTARIOS_DEFECTO, PLAZO_DEFECTO, TERCEROS_SELECTOR, buscarTercero, registrarTercerosNuevos, tercerosSelector,
} from '../nuevoDocumento.js';

test('un tercero creado en la sesión se encuentra con datos tributarios por defecto', () => {
  reiniciarTercerosCreados();
  assert.equal(buscarTercero('811009788'), null);
  assert.equal(registrarTercerosNuevos([{ id: ' 811009788 ', razonSocial: 'DISTRACOM S.A.  ' }]), 1);
  const t = buscarTercero('811009788');
  assert.equal(t.razonSocial, 'DISTRACOM S.A.');
  assert.equal(t.plazoDias, PLAZO_DEFECTO);
  assert.equal(t.retefuentePct, DATOS_TRIBUTARIOS_DEFECTO.retefuentePct);
  assert.equal(t.autorretenedor, DATOS_TRIBUTARIOS_DEFECTO.autorretenedor);
});

test('no duplica: ni uno ya creado, ni uno del catálogo, ni repetidos en la lista', () => {
  reiniciarTercerosCreados();
  const n = registrarTercerosNuevos([
    { id: '900123456', razonSocial: 'Ya está en el catálogo' },
    { id: '900219834', razonSocial: 'F2X S.A.S.' },
    { id: '900219834', razonSocial: 'F2X otra vez' },
  ]);
  assert.equal(n, 1);
  assert.equal(registrarTercerosNuevos([{ id: '900219834', razonSocial: 'F2X' }]), 0);
  assert.deepEqual(tercerosCreados(), [{ id: '900219834', razonSocial: 'F2X S.A.S.' }]);
  assert.equal(buscarTercero('900123456').razonSocial, 'DISTRIBUIDORA MEDICA DEL CARIBE S.A.S.');
});

test('el selector de terceros suma los creados al final', () => {
  reiniciarTercerosCreados();
  registrarTercerosNuevos([{ id: '800217250', razonSocial: 'COOPERATIVA LECHERA DE CORDOBA' }]);
  const lista = tercerosSelector();
  assert.equal(lista.length, TERCEROS_SELECTOR.length + 1);
  assert.deepEqual(lista.at(-1), { idTercero: '800217250', razonSocial: 'COOPERATIVA LECHERA DE CORDOBA', idCiudad: '', ciudad: '' });
});
```

- [ ] **Step 2: Correr y verificar que falla**

Run: `node --test src/hooks/DocumentosPorPagar/__tests__/tercerosStore.test.mjs`
Expected: FAIL — `Cannot find module '../tercerosStore.js'`.

- [ ] **Step 3: Crear `tercerosStore.js`**

```js
// Terceros creados durante la sesión (hoy: al importar el reporte de la DIAN, que trae
// proveedores que no están en el catálogo). SIMULA el backend: con API, registrar un tercero
// es un POST y buscarlo, un GET. Solo guarda id + razón social: los datos tributarios los
// completa nuevoDocumento.js con los valores por defecto (este módulo no lo importa, para no
// crear un ciclo). Inmutable: cada escritura reemplaza la lista. En memoria, como los
// documentos creados en la sesión (al recargar se pierden ambos).
// Probado en __tests__/tercerosStore.test.mjs.

/** @type {Array<{ id: string, razonSocial: string }>} */
let creados = [];

/** Terceros creados en la sesión, en el orden en que se crearon. */
export const tercerosCreados = () => creados;

/**
 * Agrega los que no estén ya creados (por id, sin espacios alrededor). Devuelve cuántos agregó.
 * @param {Array<{ id: string, razonSocial: string }>} lista
 */
export function registrarTerceros(lista) {
  const ids = new Set(creados.map((t) => t.id));
  const nuevos = [];
  for (const t of lista) {
    const id = String(t.id ?? '').trim();
    if (!id || ids.has(id)) continue;
    ids.add(id);
    nuevos.push({ id, razonSocial: String(t.razonSocial ?? '').trim() });
  }
  if (nuevos.length) creados = [...creados, ...nuevos];
  return nuevos.length;
}

/** Solo para tests: vuelve a la lista vacía. */
export function reiniciarTercerosCreados() {
  creados = [];
}
```

- [ ] **Step 4: Modificar `nuevoDocumento.js`**

Import (junto a los existentes, arriba):

```js
import { registrarTerceros, tercerosCreados } from './tercerosStore.js';
```

Reemplazar la línea de `buscarTercero` (`export const buscarTercero = (id) => TERCEROS.find((t) => t.id === id.trim()) ?? null;`) por:

```js
// Un tercero creado en la sesión (importación DIAN) no tiene datos tributarios: toma los por
// defecto (retenciones en 0) y el plazo por defecto.
const deSesion = (t) => ({ ...t, ...DATOS_TRIBUTARIOS_DEFECTO, plazoDias: PLAZO_DEFECTO });

/** @param {string} id */
export function buscarTercero(id) {
  const k = String(id ?? '').trim();
  const t = TERCEROS.find((x) => x.id === k);
  if (t) return t;
  const creado = tercerosCreados().find((x) => x.id === k);
  return creado ? deSesion(creado) : null;
}

/** Registros del selector de terceros: los del catálogo y, al final, los creados en la sesión. */
export function tercerosSelector() {
  const extra = tercerosCreados()
    .filter((t) => !TERCEROS_SELECTOR.some((s) => s.idTercero === t.id))
    .map((t) => ({ idTercero: t.id, razonSocial: t.razonSocial, idCiudad: '', ciudad: '' }));
  return extra.length ? [...TERCEROS_SELECTOR, ...extra] : TERCEROS_SELECTOR;
}

/**
 * Crea los terceros que todavía no existen (ni en el catálogo ni en la sesión). Devuelve
 * cuántos creó. Lo llama la importación del reporte DIAN al confirmar.
 * @param {Array<{ id: string, razonSocial: string }>} lista
 */
export function registrarTercerosNuevos(lista) {
  return registrarTerceros(lista.filter((t) => !TERCEROS.some((x) => x.id === String(t.id ?? '').trim())));
}
```

- [ ] **Step 5: Usar `tercerosSelector()` en los dos selectores de Documentos por pagar**

En `NuevoDocumentoModal.jsx`: en el import de `@/hooks/DocumentosPorPagar/nuevoDocumento` cambiar `TERCEROS_SELECTOR` por `tercerosSelector`, y en el uso `catalogo={TERCEROS_SELECTOR}` → `catalogo={tercerosSelector()}`.

En `ItemDocumentoModal.jsx`: `import { TERCEROS_SELECTOR } from '@/hooks/DocumentosPorPagar/nuevoDocumento';` → `import { tercerosSelector } from '@/hooks/DocumentosPorPagar/nuevoDocumento';` y `catalogo={TERCEROS_SELECTOR}` → `catalogo={tercerosSelector()}`.

- [ ] **Step 6: Correr tests y lint**

Run: `npm test`
Expected: todo PASS (incluye los 3 nuevos y los existentes de nuevoDocumento/itemDocumento/anticipos que usan `buscarTercero`).

Run: `npx eslint src/hooks/DocumentosPorPagar src/Components/DocumentosPorPagar/NuevoDocumentoModal src/Components/DocumentosPorPagar/ItemDocumentoModal`
Expected: sin errores.

- [ ] **Step 7: Commit**

```bash
git add src/hooks/DocumentosPorPagar/tercerosStore.js src/hooks/DocumentosPorPagar/nuevoDocumento.js src/hooks/DocumentosPorPagar/__tests__/tercerosStore.test.mjs src/Components/DocumentosPorPagar/NuevoDocumentoModal/NuevoDocumentoModal.jsx src/Components/DocumentosPorPagar/ItemDocumentoModal/ItemDocumentoModal.jsx
git commit -m "feat: terceros creados en la sesión, visibles en búsqueda y selector de Documentos por pagar

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Valores predeterminados por tercero + ajustes a `importar.js` y al servicio

**Files:**
- Create: `src/hooks/DocumentosPorPagar/predeterminadosTercero.js`
- Modify: `src/hooks/DocumentosPorPagar/importar.js` (`normalizar` y `aTexto` pasan a exportarse; `ORDEN_REVISION`; `construirImportados`)
- Modify: `src/hooks/DocumentosPorPagar/documentosService.js` (`importarDocumentos`)
- Test: `src/hooks/DocumentosPorPagar/__tests__/predeterminadosTercero.test.mjs`, `src/hooks/DocumentosPorPagar/__tests__/importar.test.mjs`

**Interfaces:**
- Consumes: `registrarTercerosNuevos` (Task 2).
- Produces:
  - `predeterminadosDe(nit: string): { idSede, cCosto, concepto, cuenta, codGasto } | null`; `PREDETERMINADOS_TERCERO` (objeto por NIT).
  - `importar.js`: `export const normalizar`, `export const aTexto`; `ordenarParaRevision` ordena `error, duplicado, nuevo, nota-credito`; `construirImportados` agrega `cufe` y `origen: 'dian'` cuando `d.cufe` existe.
  - `importarDocumentos(documentos, existentes, terceros = [])`: registra `terceros` y devuelve `{ documentos: object[], tercerosCreados: number }` (**cambia el retorno**: antes devolvía el array).

- [ ] **Step 1: Escribir los tests que fallan**

`src/hooks/DocumentosPorPagar/__tests__/predeterminadosTercero.test.mjs`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { PREDETERMINADOS_TERCERO, predeterminadosDe } from '../predeterminadosTercero.js';
import { CONCEPTO_OPTIONS, CUENTA_OPTIONS, SEDE_FORM_OPTIONS } from '../nuevoDocumento.js';
import { GASTOS } from '../itemDocumento.js';
import { C_COSTOS } from '../mockCatalogo.js';

test('cada valor predeterminado existe en su catálogo', () => {
  for (const [nit, p] of Object.entries(PREDETERMINADOS_TERCERO)) {
    assert.ok(SEDE_FORM_OPTIONS.some((o) => o.value === p.idSede), `${nit} sede`);
    assert.ok(C_COSTOS.includes(p.cCosto), `${nit} centro de costo`);
    assert.ok(CONCEPTO_OPTIONS.some((o) => o.value === p.concepto), `${nit} concepto`);
    assert.ok(CUENTA_OPTIONS.some((o) => o.value === p.cuenta), `${nit} cuenta`);
    assert.ok(GASTOS.some((g) => g.codGasto === p.codGasto), `${nit} gasto`);
  }
});

test('predeterminadosDe busca por NIT sin espacios y devuelve null si no hay', () => {
  assert.equal(predeterminadosDe(' 811009788 ').concepto, 'Diversos Administrativos');
  assert.equal(predeterminadosDe('999'), null);
  assert.equal(predeterminadosDe(''), null);
});
```

Agregar al final de `src/hooks/DocumentosPorPagar/__tests__/importar.test.mjs`:

```js
test('ordenarParaRevision deja las notas crédito al final', () => {
  const docs = [
    { clave: 'a', estado: 'nota-credito' }, { clave: 'b', estado: 'nuevo' },
    { clave: 'c', estado: 'error' }, { clave: 'd', estado: 'duplicado' },
  ];
  assert.deepEqual(ordenarParaRevision(docs).map((d) => d.clave), ['c', 'd', 'b', 'a']);
});

test('construirImportados conserva el CUFE y marca el origen DIAN', () => {
  const { documentos } = analizar([encabezado()], [detalle()]);
  const conCufe = { ...documentos[0], cufe: 'abc123' };
  const [sinMarca] = construirImportados(documentos, DOCUMENTOS);
  const [conMarca] = construirImportados([conCufe], DOCUMENTOS);
  assert.equal(sinMarca.cufe, undefined);
  assert.equal(sinMarca.origen, undefined);
  assert.equal(conMarca.cufe, 'abc123');
  assert.equal(conMarca.origen, 'dian');
});
```

- [ ] **Step 2: Correr y verificar que fallan**

Run: `node --test src/hooks/DocumentosPorPagar/__tests__/predeterminadosTercero.test.mjs src/hooks/DocumentosPorPagar/__tests__/importar.test.mjs`
Expected: FAIL — módulo `predeterminadosTercero.js` no existe; orden de nota-credito (`ORDEN_REVISION['nota-credito']` es `undefined` → `NaN`); `cufe` no se conserva.

- [ ] **Step 3: Crear `predeterminadosTercero.js`**

```js
// Valores que el reporte de la DIAN no trae y una factura necesita (sede, centro de costo,
// concepto, cuenta y código de gasto), predeterminados por proveedor (NIT). Mock: con backend
// salen de la ficha del tercero. Un proveedor sin entrada usa los valores del lote que se
// eligen en el modal de importar (ver importarDian.js). Valores de los catálogos existentes.
// Probado en __tests__/predeterminadosTercero.test.mjs.

const BASE = { idSede: '01', cCosto: '01', cuenta: '900049238PLUSCO' };

export const PREDETERMINADOS_TERCERO = {
  // DISTRACOM S.A. (combustible)
  811009788: { ...BASE, concepto: 'Diversos Administrativos', codGasto: '1053503' },
  // F2X S.A.S. (peajes)
  900219834: { ...BASE, concepto: 'Diversos Administrativos', codGasto: '1053503' },
  // COOPERATIVA LECHERA DE CORDOBA
  800217250: { ...BASE, concepto: 'Compra de insumos médicos', codGasto: '1010201' },
};

/** Predeterminados del proveedor, o null si no tiene. @param {string} nit */
export const predeterminadosDe = (nit) => PREDETERMINADOS_TERCERO[String(nit ?? '').trim()] ?? null;
```

- [ ] **Step 4: Modificar `importar.js`**

- `const normalizar = …` → `export const normalizar = …`
- `const aTexto = (v) => {` → `export const aTexto = (v) => {`
- `const ORDEN_REVISION = { error: 0, duplicado: 1, nuevo: 2 };` → `const ORDEN_REVISION = { error: 0, duplicado: 1, nuevo: 2, 'nota-credito': 3 };`
- Actualizar el JSDoc de `ordenarParaRevision`: "…primero los que tienen errores, luego los que ya existen, los que se importan y al final las notas crédito (reporte DIAN)…".
- En `construirImportados`, reemplazar el `return` del `map` por:

```js
    return {
      ...construirDocumento(d.form, numero),
      // Del reporte DIAN: el CUFE identifica la factura electrónica (duplicados) y el origen
      // dice de dónde salió. La plantilla propia no los trae.
      ...(d.cufe ? { cufe: d.cufe, origen: 'dian' } : {}),
      items: d.items.map((it) => ({ ...it })),
    };
```

- [ ] **Step 5: Modificar `documentosService.js`**

Agregar import:

```js
import { registrarTercerosNuevos } from './nuevoDocumento.js';
```

(fusionarlo con el import existente de `./nuevoDocumento.js`: `import { construirDocumento, registrarTercerosNuevos, siguienteNumero } from './nuevoDocumento.js';`)

Reemplazar `importarDocumentos`:

```js
/**
 * Importación: crea como borradores las facturas "nuevo" de la vista previa. Con backend pasa a
 * ser un POST con el lote, que devuelve los documentos creados (con sus números).
 * @param {object[]} documentos los de `analizarImportacion`/`analizarDian` (solo entran los 'nuevo')
 * @param {object[]} existentes los del catálogo (para los números, que con backend asigna el servidor)
 * @param {Array<{ id: string, razonSocial: string }>} [terceros] terceros a crear antes (reporte DIAN)
 * @returns {Promise<{ documentos: object[], tercerosCreados: number }>}
 */
export const importarDocumentos = (documentos, existentes, terceros = []) => simularLatencia(() => {
  const tercerosCreados = registrarTercerosNuevos(terceros);
  return { documentos: construirImportados(documentos, existentes), tercerosCreados };
});
```

- [ ] **Step 6: Adaptar el único consumidor del retorno** — `ImportarDocumentosModal.jsx`, en `handleImportar`:

```js
      const { documentos: nuevos, tercerosCreados } = await importarDocumentos(docs, existentes);
      onImportar(nuevos, { tercerosCreados });
```

(El paso de `terceros` se agrega en Task 6. `CatalogoDocumentos.handleImportar(nuevos)` ignora el 2.º argumento hasta Task 6.)

- [ ] **Step 7: Correr tests y lint**

Run: `npm test`
Expected: todo PASS.

Run: `npx eslint src/hooks/DocumentosPorPagar src/Components/DocumentosPorPagar/ImportarDocumentosModal`
Expected: sin errores.

- [ ] **Step 8: Commit**

```bash
git add src/hooks/DocumentosPorPagar/predeterminadosTercero.js src/hooks/DocumentosPorPagar/importar.js src/hooks/DocumentosPorPagar/documentosService.js src/hooks/DocumentosPorPagar/__tests__/predeterminadosTercero.test.mjs src/hooks/DocumentosPorPagar/__tests__/importar.test.mjs src/Components/DocumentosPorPagar/ImportarDocumentosModal/ImportarDocumentosModal.jsx
git commit -m "feat: predeterminados por tercero, CUFE en importados e importar registra terceros

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: `importarDian.js` — detección y análisis del reporte

**Files:**
- Create: `src/hooks/DocumentosPorPagar/importarDian.js`
- Test: `src/hooks/DocumentosPorPagar/__tests__/importarDian.test.mjs`

**Interfaces:**
- Consumes: `normalizar`, `aTexto`, `parsearFecha`, `parsearNumero` (importar.js); `calcularTotales`, `redondear` (calculos.js); `sumarDias` (formato.js); `construirItem`, `itemInicial` (itemDocumento.js); `PLAZO_DEFECTO`, `aplicarTercero`, `buscarTercero`, `claveDocumento`, `formularioInicial` (nuevoDocumento.js); `predeterminadosDe` (Task 3); `construirImportados` (para el test de integración).
- Produces:
  - `COLUMNAS_DIAN: Array<{ key, label, req }>`
  - `LOTE_VACIO = { idSede: '', cCosto: '', concepto: '', cuenta: '', codGasto: '' }`
  - `loteCompleto(lote): boolean`
  - `esReporteDian(hojas): boolean`
  - `analizarDian(hojas, existentes, lote = LOTE_VACIO)` →
    ```
    { error: string | null,
      documentos: Array<{ clave, idTercero, razonSocial, tipoDoc, noDocumento, fecha, vence, form,
        nItems, items, pctsDelTercero: [], fila: { hoja, n }, total, totalDian, estado:
        'nuevo' | 'duplicado' | 'error' | 'nota-credito', errores: string[], numeroExistente,
        cufe, terceroNuevo: boolean, origenValores: 'tercero' | 'lote' | null, notas: string[] }>,
      hojaPrincipal: string,
      ignoradas: { emitidas: number, eventos: number, otros: number, total: number },
      necesitanLote: number,
      tercerosNuevos: Array<{ id, razonSocial }> }
    ```
    Con `error`, solo `{ error, documentos: [] }`.

- [ ] **Step 1: Escribir los tests que fallan** — `src/hooks/DocumentosPorPagar/__tests__/importarDian.test.mjs`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { DOCUMENTOS } from '../mockCatalogo.js';
import { calcularTotales } from '../calculos.js';
import { construirImportados } from '../importar.js';
import { PLAZO_DEFECTO } from '../nuevoDocumento.js';
import {
  COLUMNAS_DIAN, LOTE_VACIO, analizarDian, esReporteDian, loteCompleto,
} from '../importarDian.js';

// Reporte como lo entrega leerXlsx: una hoja, la 1.ª fila son los títulos (con columnas
// que el importador no usa, como en el real). Filas sintéticas, no datos de la muestra.
const HOJA = 'Rp_Doc_20261201_1910';
const TITULOS = [
  'Tipo de documento', 'CUFE/CUDE', 'Folio', 'Prefijo', 'Divisa', 'Forma de Pago', 'Medio de Pago',
  'Fecha Emisión', 'Fecha Recepción', 'NIT Emisor', 'Nombre Emisor', 'NIT Receptor', 'Nombre Receptor',
  'IVA', 'ICA', 'INC', 'Rete IVA', 'Total', 'Estado', 'Grupo',
];
const fila = (p = {}) => {
  const v = {
    'Tipo de documento': 'Factura electrónica', 'CUFE/CUDE': 'cufe-1', Folio: '205122', Prefijo: 'SCP',
    Divisa: 'COP', 'Forma de Pago': '2', 'Medio de Pago': 'ZZZ', 'Fecha Emisión': '15-11-2026',
    'Fecha Recepción': '2026-11-15T10:00:00', 'NIT Emisor': '811009788', 'Nombre Emisor': 'PROVEEDOR UNO S.A.S.  ',
    'NIT Receptor': '901000000', 'Nombre Receptor': 'EMPRESA', IVA: 0, ICA: 0, INC: 0, 'Rete IVA': 0,
    Total: 100000, Estado: 'Aprobado con notificación', Grupo: 'Recibido', ...p,
  };
  return TITULOS.map((t) => v[t]);
};
const reporte = (filas) => [{ nombre: HOJA, filas: [TITULOS, ...filas] }];
const LOTE = { idSede: '01', cCosto: '01', concepto: 'Honorarios', cuenta: '900049238PLUSCO', codGasto: '1053503' };
const analizar = (filas, lote = LOTE, existentes = DOCUMENTOS) => analizarDian(reporte(filas), existentes, lote);
// 811009788 tiene predeterminados (predeterminadosTercero.js) y no está en el catálogo de terceros.
const SIN_PRED = '700000001';

test('esReporteDian reconoce el reporte por sus columnas y no la plantilla', () => {
  assert.equal(esReporteDian(reporte([])), true);
  assert.equal(esReporteDian([{ nombre: 'Encabezado', filas: [['Id sede', 'Fecha']] }]), false);
  assert.equal(esReporteDian([{ nombre: 'Hoja1', filas: [] }]), false);
});

test('COLUMNAS_DIAN nombra las columnas obligatorias que faltan', () => {
  const sinTotal = [{ nombre: HOJA, filas: [TITULOS.filter((t) => t !== 'Estado')] }];
  assert.equal(esReporteDian(sinTotal), true);
  assert.match(analizarDian(sinTotal, [], LOTE).error, /Faltan columnas.*Estado/);
  assert.ok(COLUMNAS_DIAN.some((c) => c.key === 'cufe' && c.req));
});

test('solo las facturas recibidas son candidatas; las demás se cuentan o se muestran', () => {
  const r = analizar([
    fila(),
    fila({ 'CUFE/CUDE': 'c2', Grupo: 'Emitido', 'Tipo de documento': 'Documento soporte con no obligados' }),
    fila({ 'CUFE/CUDE': 'c3', Grupo: 'Emitido' }),
    fila({ 'CUFE/CUDE': 'c4', 'Tipo de documento': 'Application response', Prefijo: '', Folio: 'RB018602', Total: 0, Estado: 'Aprobado' }),
    fila({ 'CUFE/CUDE': 'c5', 'Tipo de documento': 'Nota de crédito electrónica', Prefijo: '', Folio: 'NC22', Total: 29100 }),
    fila({ 'CUFE/CUDE': 'c6', 'Tipo de documento': 'Nota débito electrónica' }),
    TITULOS.map(() => ''),
  ]);
  assert.equal(r.error, null);
  assert.deepEqual(r.ignoradas, { emitidas: 2, eventos: 1, otros: 1, total: 4 });
  assert.deepEqual(r.documentos.map((d) => [d.estado, d.noDocumento]), [['nuevo', 'SCP205122'], ['nota-credito', 'NC22']]);
  const nc = r.documentos[1];
  assert.equal(nc.total, 29100);
  assert.equal(nc.tipoDoc, 'Nota crédito');
  assert.equal(r.hojaPrincipal, HOJA);
});

test('un reporte sin facturas ni notas recibidas es un error', () => {
  assert.match(analizar([fila({ Grupo: 'Emitido' })]).error, /no tiene facturas recibidas/);
});

test('encabezado: tercero, N° documento, fechas y vencimiento', () => {
  const [credito, contado] = analizar([
    fila({ 'NIT Emisor': SIN_PRED, 'Nombre Emisor': ' PROVEEDOR DOS  ' }),
    fila({ 'CUFE/CUDE': 'c2', Folio: '9', 'Forma de Pago': '1' }),
  ]).documentos;
  assert.equal(credito.idTercero, SIN_PRED);
  assert.equal(credito.razonSocial, 'PROVEEDOR DOS');
  assert.equal(credito.noDocumento, 'SCP205122');
  assert.equal(credito.fecha, '2026-11-15');
  assert.equal(credito.form.fecha, '2026-11-15');
  assert.equal(credito.form.tipoDoc, 'Factura');
  assert.equal(credito.vence, PLAZO_DEFECTO === 30 ? '2026-12-15' : credito.vence);
  assert.equal(contado.vence, '2026-11-15');
});

test('el vencimiento a crédito usa el plazo del tercero del catálogo', () => {
  // 860005114 (Gases industriales) tiene 45 días en nuevoDocumento.js.
  const [d] = analizar([fila({ 'NIT Emisor': '860005114' })]).documentos;
  assert.equal(d.vence, '2026-12-30');
  assert.equal(d.razonSocial, 'GASES INDUSTRIALES DE COLOMBIA S.A.');
  assert.equal(d.terceroNuevo, false);
});

test('errores de la fila: forma de pago, estado, divisa, fecha, total, IVA', () => {
  const r = analizar([
    fila({ 'Forma de Pago': '3' }),
    fila({ 'CUFE/CUDE': 'c2', Estado: 'Rechazado' }),
    fila({ 'CUFE/CUDE': 'c3', Divisa: 'USD' }),
    fila({ 'CUFE/CUDE': 'c4', 'Fecha Emisión': '31-02-2026' }),
    fila({ 'CUFE/CUDE': 'c5', Total: 0 }),
    fila({ 'CUFE/CUDE': 'c6', IVA: -5 }),
    fila({ 'CUFE/CUDE': 'c7', 'NIT Emisor': '', Folio: '' }),
  ]);
  const errs = r.documentos.map((d) => [d.estado, d.errores.join(' | ')]);
  assert.ok(errs.every(([e]) => e === 'error'));
  assert.match(errs[0][1], new RegExp(`^${HOJA}, fila 2: Forma de Pago "3" no válida`));
  assert.match(errs[1][1], /Estado "Rechazado" no aceptado/);
  assert.match(errs[2][1], /Divisa "USD" no soportada/);
  assert.match(errs[3][1], /Fecha Emisión "31-02-2026" no es una fecha válida/);
  assert.match(errs[4][1], /Total "0" debe ser un número mayor que cero/);
  assert.match(errs[5][1], /IVA "-5" no es un valor válido/);
  assert.match(errs[6][1], /falta NIT Emisor.*falta Folio/);
  assert.ok(r.documentos.every((d) => d.items.length === 0 && d.form === null));
});

test('ítems: solo gravado, solo no gravado y mixto; IVA y total cuadran con la DIAN', () => {
  const [gravado, noGravado, mixto, conInc] = analizar([
    fila({ IVA: 23750, Total: 148750 }),
    fila({ 'CUFE/CUDE': 'c2', Folio: '2', IVA: 0, Total: 34600 }),
    fila({ 'CUFE/CUDE': 'c3', Folio: '3', IVA: 8054.86, Total: 271746 }),
    fila({ 'CUFE/CUDE': 'c4', Folio: '4', IVA: 0, INC: 79.1, Total: 1067.1 }),
  ]).documentos;

  assert.deepEqual(gravado.items.map((i) => [i.valorNeto, i.ivaPct]), [[125000, 19]]);
  assert.deepEqual(noGravado.items.map((i) => [i.valorNeto, i.ivaPct]), [[34600, 0]]);
  assert.deepEqual(mixto.items.map((i) => [i.valorNeto, i.ivaPct]), [[42394, 19], [221297.14, 0]]);
  assert.deepEqual(conInc.items.map((i) => [i.valorNeto, i.ivaPct]), [[1067.1, 0]]);

  for (const [d, iva, total] of [[gravado, 23750, 148750], [mixto, 8054.86, 271746]]) {
    const t = calcularTotales(d.items);
    assert.equal(t.iva, iva);
    assert.equal(Math.round((t.neto + t.iva) * 100) / 100, total);
  }
  assert.equal(mixto.nItems, 2);
  assert.equal(mixto.items[0].detalle, 'Según factura DIAN SCP3 (gravado 19 %)');
  assert.equal(mixto.items[1].detalle, 'Según factura DIAN SCP3 (no gravado)');
  assert.equal(mixto.items[0].codGasto, '1053503');
  assert.equal(mixto.totalDian, 271746);
  assert.equal(mixto.total, calcularTotales(mixto.items).total);
});

test('IVA mayor que el 19 % del resto es un error', () => {
  const [d] = analizar([fila({ IVA: 50000, Total: 100000 })]).documentos;
  assert.equal(d.estado, 'error');
  assert.match(d.errores[0], /el IVA no corresponde a una tarifa del 19 % o menor/);
});

test('valores: predeterminados del tercero o del lote; lote incompleto deja sin ítems', () => {
  const filas = [fila(), fila({ 'CUFE/CUDE': 'c2', 'NIT Emisor': SIN_PRED })];
  const [conPred, conLote] = analizar(filas).documentos;
  assert.equal(conPred.origenValores, 'tercero');
  assert.equal(conPred.form.concepto, 'Diversos Administrativos');
  assert.equal(conLote.origenValores, 'lote');
  assert.equal(conLote.form.concepto, 'Honorarios');
  assert.equal(conLote.form.cuenta, '900049238PLUSCO');
  assert.equal(conLote.items[0].cCosto, '01');

  const sinLote = analizar(filas, LOTE_VACIO);
  assert.equal(sinLote.necesitanLote, 1);
  assert.equal(sinLote.documentos[0].items.length, 1);
  assert.equal(sinLote.documentos[1].estado, 'nuevo');
  assert.equal(sinLote.documentos[1].items.length, 0);
  assert.equal(analizar(filas).necesitanLote, 1);
  assert.equal(loteCompleto(LOTE), true);
  assert.equal(loteCompleto({ ...LOTE, cuenta: '' }), false);
});

test('duplicados: por CUFE, por tercero + N° documento y CUFE repetido en el archivo', () => {
  const existentes = [
    { numero: '0000000100', idTercero: '811009788', noDocumento: 'SCP205122' },
    { numero: '0000000101', idTercero: '1', noDocumento: 'X', cufe: 'CUFE-YA' },
  ];
  const r = analizar([
    fila(),
    fila({ 'CUFE/CUDE': 'cufe-ya', Folio: '77' }),
    fila({ 'CUFE/CUDE': 'nuevo-1', Folio: '78' }),
    fila({ 'CUFE/CUDE': 'nuevo-1', Folio: '79' }),
  ], LOTE, existentes);
  assert.deepEqual(r.documentos.map((d) => [d.estado, d.numeroExistente]), [
    ['duplicado', '0000000100'], ['duplicado', '0000000101'], ['nuevo', null], ['error', null],
  ]);
  assert.match(r.documentos[3].errores[0], /fila 5: el CUFE ya está en la fila 4/);
});

test('terceros nuevos: se marcan, se listan sin repetir y llevan su nota', () => {
  const r = analizar([
    fila({ 'NIT Emisor': SIN_PRED, 'Nombre Emisor': 'PROVEEDOR DOS ' }),
    fila({ 'CUFE/CUDE': 'c2', Folio: '2', 'NIT Emisor': SIN_PRED, 'Nombre Emisor': 'PROVEEDOR DOS' }),
    fila({ 'CUFE/CUDE': 'c3', Folio: '3', 'NIT Emisor': '860005114' }),
  ]);
  assert.deepEqual(r.documentos.map((d) => d.terceroNuevo), [true, true, false]);
  assert.deepEqual(r.tercerosNuevos, [{ id: SIN_PRED, razonSocial: 'PROVEEDOR DOS' }]);
  assert.ok(r.documentos[0].notas.some((n) => /Se crea el tercero/.test(n)));
  assert.ok(r.documentos[0].notas.some((n) => /valores del lote/.test(n)));
  assert.ok(!r.documentos[2].notas.some((n) => /Se crea el tercero/.test(n)));
});

test('los "nuevo" se construyen como borradores con CUFE', () => {
  const r = analizar([fila({ IVA: 23750, Total: 148750 })]);
  const [b] = construirImportados(r.documentos, DOCUMENTOS);
  assert.equal(b.estado, 'borrador');
  assert.equal(b.cufe, 'cufe-1');
  assert.equal(b.origen, 'dian');
  assert.equal(b.noDocumento, 'SCP205122');
  assert.equal(b.items.length, 1);
  assert.equal(b.razonSocial, 'PROVEEDOR UNO S.A.S.');
});
```

Nota para el implementador: en "encabezado", el `PLAZO_DEFECTO === 30 ? …` es solo un guardia; `PLAZO_DEFECTO` vale 30 hoy (`nuevoDocumento.js`), así que la aserción es `'2026-12-15'`.

- [ ] **Step 2: Correr y verificar que falla**

Run: `node --test src/hooks/DocumentosPorPagar/__tests__/importarDian.test.mjs`
Expected: FAIL — `Cannot find module '../importarDian.js'`.

- [ ] **Step 3: Implementar `importarDian.js`**

```js
// Importación del reporte de documentos electrónicos de la DIAN (portal DIAN → documentos
// recibidos/emitidos, .xlsx de una hoja) — lógica pura, probada en __tests__/importarDian.test.mjs.
// Spec: docs/superpowers/specs/2026-12-23-importar-reporte-dian-design.md.
//
// Solo entran las facturas electrónicas RECIBIDAS. Cada una se arma con las mismas funciones
// que los formularios y devuelve el mismo shape de documento que analizarImportacion, así la
// vista previa, el CSV de errores y construirImportados sirven igual. El reporte trae solo
// totales: los ítems se calculan (gravado al 19 % = IVA ÷ 0,19; no gravado = el resto, con el
// INC) y lo que falta (sede, centro de costo, concepto, cuenta, gasto) sale de los
// predeterminados del tercero o, si no tiene, del lote elegido en el modal.
// La base gravada redondeada × 19 % vuelve siempre al IVA exacto (error < medio centavo), así
// que el IVA y el total antes de retenciones cuadran con la DIAN.

import { calcularTotales, redondear } from './calculos.js';
import { sumarDias } from './formato.js';
import { aTexto, normalizar, parsearFecha, parsearNumero } from './importar.js';
import { construirItem, itemInicial } from './itemDocumento.js';
import {
  PLAZO_DEFECTO, aplicarTercero, buscarTercero, claveDocumento, formularioInicial,
} from './nuevoDocumento.js';
import { predeterminadosDe } from './predeterminadosTercero.js';

/** Columnas del reporte que se usan (las demás se ignoran). */
export const COLUMNAS_DIAN = [
  { key: 'tipo', label: 'Tipo de documento', req: true },
  { key: 'cufe', label: 'CUFE/CUDE', req: true },
  { key: 'folio', label: 'Folio', req: true },
  { key: 'prefijo', label: 'Prefijo', req: true },
  { key: 'divisa', label: 'Divisa', req: false },
  { key: 'formaPago', label: 'Forma de Pago', req: true },
  { key: 'fechaEmision', label: 'Fecha Emisión', req: true },
  { key: 'nitEmisor', label: 'NIT Emisor', req: true },
  { key: 'nombreEmisor', label: 'Nombre Emisor', req: true },
  { key: 'iva', label: 'IVA', req: true },
  { key: 'inc', label: 'INC', req: true },
  { key: 'total', label: 'Total', req: true },
  { key: 'estado', label: 'Estado', req: true },
  { key: 'grupo', label: 'Grupo', req: true },
];
// Con estas en la 1.ª fila, la hoja es un reporte DIAN (aunque le falte alguna otra).
const MARCA = ['cufe', 'nitEmisor', 'prefijo', 'folio', 'grupo', 'total'];

const TIPO_FACTURA = 'facturaelectronica';
const TIPO_NOTA_CREDITO = 'notadecreditoelectronica';
const TIPO_EVENTO = 'applicationresponse';
const ESTADOS_ACEPTADOS = ['aprobado', 'aprobadoconnotificacion'];
const TARIFA_GRAVADA = 19;

/** Valores del lote: para las facturas cuyo tercero no tiene predeterminados. */
export const LOTE_VACIO = { idSede: '', cCosto: '', concepto: '', cuenta: '', codGasto: '' };

/** @param {Partial<typeof LOTE_VACIO> | null | undefined} lote */
export const loteCompleto = (lote) => Object.keys(LOTE_VACIO).every((k) => String(lote?.[k] ?? '').trim() !== '');

function indicesDe(titulos) {
  const indices = {};
  (titulos ?? []).forEach((h, i) => {
    const c = COLUMNAS_DIAN.find((col) => normalizar(col.label) === normalizar(h));
    if (c && indices[c.key] === undefined) indices[c.key] = i;
  });
  return indices;
}

const hojaDian = (hojas) => hojas.find((h) => {
  const indices = indicesDe(h.filas[0]);
  return MARCA.every((k) => indices[k] !== undefined);
}) ?? null;

/** ¿Es el reporte de documentos de la DIAN? (por las columnas de su 1.ª fila) */
export const esReporteDian = (hojas) => hojaDian(hojas) !== null;

/** Ítems de la factura a partir de sus totales (ver comentario del módulo). */
function itemsDe({ idTercero, noDocumento, iva, totalDian, valores }) {
  const baseGravada = iva > 0 ? redondear(iva / (TARIFA_GRAVADA / 100)) : 0;
  const noGravado = redondear(totalDian - iva - baseGravada);
  const partes = [];
  if (baseGravada > 0) partes.push({ neto: baseGravada, tipoIva: '02', etiqueta: `gravado ${TARIFA_GRAVADA} %` });
  if (noGravado > 0.01) partes.push({ neto: noGravado, tipoIva: '00', etiqueta: 'no gravado' });
  return partes.map((p, i) => {
    // itemInicial trae del tercero los tipos de retefuente/reteica/reteiva; el IVA lo fija la parte.
    const form = {
      ...itemInicial({ idTercero, sede: valores.idSede, cCosto: valores.cCosto }),
      codGasto: valores.codGasto,
      valorNeto: String(p.neto),
      tipoIva: p.tipoIva,
    };
    return { ...construirItem(form, i + 1), detalle: `Según factura DIAN ${noDocumento} (${p.etiqueta})` };
  });
}

/**
 * Analiza el reporte DIAN contra el catálogo actual, sin modificar nada.
 * @param {Array<{ nombre: string, filas: unknown[][] }>} hojas salida de leerXlsx
 * @param {Array<{ numero: string, idTercero: string, noDocumento: string, cufe?: string }>} existentes
 * @param {typeof LOTE_VACIO} [lote]
 */
export function analizarDian(hojas, existentes, lote = LOTE_VACIO) {
  const hoja = hojaDian(hojas);
  if (!hoja) return { error: 'El archivo no es un reporte de documentos de la DIAN.', documentos: [] };
  const indices = indicesDe(hoja.filas[0]);
  const faltan = COLUMNAS_DIAN.filter((c) => c.req && indices[c.key] === undefined).map((c) => c.label);
  if (faltan.length) return { error: `Faltan columnas en el reporte de la DIAN: ${faltan.join(', ')}.`, documentos: [] };

  const porCufe = new Map(existentes.filter((d) => d.cufe).map((d) => [String(d.cufe).trim().toLowerCase(), d.numero]));
  const porClave = new Map(existentes.map((d) => [claveDocumento(d.idTercero, d.noDocumento), d.numero]));
  const cufesDelArchivo = new Map(); // cufe → fila donde apareció primero
  const ignoradas = { emitidas: 0, eventos: 0, otros: 0 };
  const lotePuesto = loteCompleto(lote);
  const documentos = [];

  hoja.filas.slice(1).forEach((celdas, i) => {
    const nFila = i + 2;
    const celda = (k) => (indices[k] === undefined ? '' : celdas[indices[k]] ?? '');
    const texto = (k) => aTexto(celda(k));
    if (COLUMNAS_DIAN.every((c) => texto(c.key) === '')) return;

    const grupo = normalizar(texto('grupo'));
    const tipo = normalizar(texto('tipo'));
    if (grupo === 'emitido') { ignoradas.emitidas += 1; return; }
    if (tipo === TIPO_EVENTO) { ignoradas.eventos += 1; return; }
    if (grupo !== 'recibido' || (tipo !== TIPO_FACTURA && tipo !== TIPO_NOTA_CREDITO)) { ignoradas.otros += 1; return; }

    const idTercero = texto('nitEmisor');
    const folio = texto('folio');
    const noDocumento = `${texto('prefijo')}${folio}`;
    const tercero = idTercero ? buscarTercero(idTercero) : null;
    const razonSocial = tercero?.razonSocial ?? texto('nombreEmisor');
    const cufe = texto('cufe');
    const fechaDoc = parsearFecha(celda('fechaEmision')) ?? '';
    const totalDian = parsearNumero(celda('total'));
    const comun = {
      clave: `${hoja.nombre}:${nFila}`,
      idTercero,
      razonSocial,
      noDocumento,
      fecha: fechaDoc,
      fila: { hoja: hoja.nombre, n: nFila },
      cufe,
      pctsDelTercero: [],
      numeroExistente: null,
    };

    // Nota crédito: se muestra con su valor, nunca se importa (no dice a qué factura afecta).
    if (tipo === TIPO_NOTA_CREDITO) {
      documentos.push({
        ...comun, tipoDoc: 'Nota crédito', vence: '', form: null, nItems: 0, items: [],
        total: totalDian ?? 0, totalDian: totalDian ?? 0, estado: 'nota-credito', errores: [],
        terceroNuevo: false, origenValores: null, notas: [],
      });
      return;
    }

    const errores = [];
    const err = (msg) => errores.push(`${hoja.nombre}, fila ${nFila}: ${msg}`);
    if (!idTercero) err('falta NIT Emisor.');
    if (!folio) err('falta Folio.');
    if (!cufe) err('falta CUFE/CUDE.');
    const claveCufe = cufe.toLowerCase();
    if (cufe && cufesDelArchivo.has(claveCufe)) err(`el CUFE ya está en la fila ${cufesDelArchivo.get(claveCufe)}.`);
    else if (cufe) cufesDelArchivo.set(claveCufe, nFila);
    if (!fechaDoc) err(`Fecha Emisión "${texto('fechaEmision')}" no es una fecha válida.`);
    if (totalDian === null || totalDian <= 0) err(`Total "${texto('total')}" debe ser un número mayor que cero.`);
    const monto = (k, label) => {
      if (!texto(k)) return 0;
      const n = parsearNumero(celda(k));
      if (n === null || n < 0) { err(`${label} "${texto(k)}" no es un valor válido.`); return 0; }
      return n;
    };
    const iva = monto('iva', 'IVA');
    monto('inc', 'INC'); // el INC va dentro del no gravado: solo se valida
    if (!ESTADOS_ACEPTADOS.includes(normalizar(texto('estado')))) err(`Estado "${texto('estado')}" no aceptado (Aprobado, Aprobado con notificación).`);
    if (texto('divisa') && normalizar(texto('divisa')) !== 'cop') err(`Divisa "${texto('divisa')}" no soportada: solo COP.`);
    const formaPago = texto('formaPago');
    if (formaPago !== '1' && formaPago !== '2') err(`Forma de Pago "${formaPago}" no válida (1 = contado, 2 = crédito).`);
    if (totalDian !== null && totalDian > 0 && redondear(totalDian - iva - (iva > 0 ? redondear(iva / (TARIFA_GRAVADA / 100)) : 0)) < -0.01) {
      err(`el IVA no corresponde a una tarifa del ${TARIFA_GRAVADA} % o menor.`);
    }

    let vence = '';
    if (fechaDoc && formaPago === '1') vence = fechaDoc;
    if (fechaDoc && formaPago === '2') vence = sumarDias(fechaDoc, tercero?.plazoDias ?? PLAZO_DEFECTO);

    const pred = predeterminadosDe(idTercero);
    const origenValores = pred ? 'tercero' : 'lote';
    const valores = pred ?? lote;
    const terceroNuevo = Boolean(idTercero) && !tercero;
    const conErrores = errores.length > 0;

    let form = null;
    let items = [];
    if (!conErrores) {
      form = {
        ...aplicarTercero(formularioInicial(fechaDoc), idTercero),
        razonSocial,
        razonSocialRtn: razonSocial,
        idSede: valores.idSede,
        cCosto: valores.cCosto,
        concepto: valores.concepto,
        cuenta: valores.cuenta,
        tipoDoc: 'Factura',
        noDocumento,
        fecha: fechaDoc,
        fechaDoc,
        vence,
        venceManual: true,
      };
      if (pred || lotePuesto) items = itemsDe({ idTercero, noDocumento, iva, totalDian, valores });
    }

    const numeroExistente = conErrores ? null
      : (porCufe.get(claveCufe) ?? porClave.get(claveDocumento(idTercero, noDocumento)) ?? null);
    let estado = 'nuevo';
    if (conErrores) estado = 'error';
    else if (numeroExistente) estado = 'duplicado';

    const notas = [];
    if (terceroNuevo) notas.push('Se crea el tercero con el NIT y el nombre de la DIAN, sin datos tributarios: sus retenciones salen en 0.');
    notas.push(`Sede, centro de costo, concepto, cuenta y gasto: ${pred ? 'predeterminados del tercero' : 'valores del lote'}.`);

    documentos.push({
      ...comun,
      tipoDoc: 'Factura',
      vence,
      form,
      nItems: items.length,
      items,
      total: items.length ? calcularTotales(items).total : (totalDian ?? 0),
      totalDian: totalDian ?? 0,
      estado,
      errores,
      numeroExistente,
      terceroNuevo,
      origenValores,
      notas,
    });
  });

  if (!documentos.length) return { error: 'El reporte no tiene facturas recibidas.', documentos: [] };

  const nuevos = documentos.filter((d) => d.estado === 'nuevo');
  const tercerosNuevos = [];
  for (const d of nuevos) {
    if (d.terceroNuevo && !tercerosNuevos.some((t) => t.id === d.idTercero)) {
      tercerosNuevos.push({ id: d.idTercero, razonSocial: d.razonSocial });
    }
  }
  return {
    error: null,
    documentos,
    hojaPrincipal: hoja.nombre,
    ignoradas: { ...ignoradas, total: ignoradas.emitidas + ignoradas.eventos + ignoradas.otros },
    necesitanLote: nuevos.filter((d) => d.origenValores === 'lote').length,
    tercerosNuevos,
  };
}
```

Notas para el implementador:
- `razonSocial` de la DIAN se recorta en `aTexto` (ya hace `trim()`), por eso `'PROVEEDOR DOS '` → `'PROVEEDOR DOS'`.
- `necesitanLote` cuenta los `nuevo` sin predeterminados **aunque el lote esté completo** (el modal lo usa para mostrar el grupo del lote y su conteo).
- En "Ítems … mixto": 8054,86 ÷ 0,19 = 42393,9999… → 42394,00; resto = 271746 − 8054,86 − 42394 = 221297,14.

- [ ] **Step 4: Correr y verificar que pasa**

Run: `node --test src/hooks/DocumentosPorPagar/__tests__/importarDian.test.mjs`
Expected: 13 tests PASS. Si falla un número, revisar contra la nota de arriba antes de tocar la aserción.

- [ ] **Step 5: Correr todo + lint**

Run: `npm test` → todo PASS.
Run: `npx eslint src/hooks/DocumentosPorPagar` → sin errores.

- [ ] **Step 6: Comprobar con la muestra real (sin versionarla)** — script temporal fuera del repo:

```bash
cat > "$TMPDIR/probar-dian.mjs" <<'EOF'
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const raiz = process.argv[2];
const { leerXlsx } = await import(pathToFileURL(`${raiz}/src/hooks/DocumentosPorPagar/leerXlsx.js`).href);
const { analizarDian } = await import(pathToFileURL(`${raiz}/src/hooks/DocumentosPorPagar/importarDian.js`).href);
const hojas = await leerXlsx(readFileSync(`${raiz}/docs/Assets/documento-dian.xlsx`));
const r = analizarDian(hojas, [], { idSede: '01', cCosto: '01', concepto: 'Honorarios', cuenta: '900049238PLUSCO', codGasto: '1053503' });
const cuenta = (e) => r.documentos.filter((d) => d.estado === e).length;
console.log({ error: r.error, nuevo: cuenta('nuevo'), error_: cuenta('error'), nc: cuenta('nota-credito'), ignoradas: r.ignoradas, terceros: r.tercerosNuevos.length, necesitanLote: r.necesitanLote });
console.log(r.documentos.filter((d) => d.estado === 'error').slice(0, 5).map((d) => d.errores));
EOF
node "$TMPDIR/probar-dian.mjs" "$(pwd)"
```

Expected (según el análisis previo del archivo): `error: null`, `nuevo + error_ = 424`, `nc: 18`, `ignoradas: { emitidas: 69, eventos: 25, otros: 0, total: 94 }`. Revisar los errores que salgan: si alguno es un caso legítimo no previsto (p. ej. un formato de fecha distinto), parar y reportarlo en vez de forzar el código.

- [ ] **Step 7: Commit**

```bash
git add src/hooks/DocumentosPorPagar/importarDian.js src/hooks/DocumentosPorPagar/__tests__/importarDian.test.mjs
git commit -m "feat: análisis del reporte de documentos DIAN como facturas por pagar

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Componente `ValoresLoteDian`

**Files:**
- Create: `src/Components/DocumentosPorPagar/ValoresLoteDian/ValoresLoteDian.jsx`
- Create: `src/Components/DocumentosPorPagar/ValoresLoteDian/ValoresLoteDian.css`

**Interfaces:**
- Consumes: `LOTE_VACIO` (Task 4) por forma; `SEDE_FORM_OPTIONS`, `CONCEPTO_OPTIONS`, `CUENTA_OPTIONS` (nuevoDocumento), `GASTOS` (itemDocumento), `C_COSTOS` (mockCatalogo); `FormSelect`.
- Produces: `<ValoresLoteDian lote={…} onChange={(lote) => …} cantidad={n} disabled={bool} />` — `onChange` recibe el lote completo nuevo.

- [ ] **Step 1: Crear el componente**

```jsx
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
// vez para todo el lote; luego cada borrador se puede corregir. `.fp-section-title` y
// `.form-field` en ../shared/shared.css.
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
```

- [ ] **Step 2: Verificar que `.form-field` existe en la feature**

Run: `grep -n "\.form-field" src/Components/DocumentosPorPagar/shared/shared.css`
Si no hay resultado, en el Step 3 agregar `display:flex;flex-direction:column;gap:4px;` a `.vld .form-field` en el CSS propio (no tocar `shared.css`).

- [ ] **Step 3: Crear `ValoresLoteDian.css`**

```css
/* .fp-section-title (y .form-field, si existe) en ../shared/shared.css. */
.vld{border:1px solid var(--border);border-radius:var(--radius);background:var(--surface);padding:12px 16px;}
.vld-title{margin:0;font-size:var(--fs-base);font-weight:var(--fw-semibold);color:var(--ink-900);}
.vld-hint{margin:4px 0 12px;font-size:var(--fs-sm);color:var(--ink-500);}
.vld-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;}
.vld-grid > :last-child{grid-column:1 / -1;}
@media (max-width:1024px){.vld-grid{grid-template-columns:repeat(2,minmax(0,1fr));}}
```

(+ `.vld .form-field{display:flex;flex-direction:column;gap:4px;}` solo si el Step 2 no lo encontró.)

- [ ] **Step 4: Lint**

Run: `npx eslint src/Components/DocumentosPorPagar/ValoresLoteDian`
Expected: sin errores. (Se ve en pantalla en Task 6.)

- [ ] **Step 5: Commit**

```bash
git add src/Components/DocumentosPorPagar/ValoresLoteDian
git commit -m "feat: valores del lote para importar el reporte DIAN

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Modal Importar con reporte DIAN + Implementación

**Files:**
- Modify: `src/Components/DocumentosPorPagar/ImportarDocumentosModal/ImportarDocumentosModal.jsx`
- Modify: `src/Components/DocumentosPorPagar/ImportarDocumentosModal/ImportarDocumentosModal.css`
- Modify: `src/Components/DocumentosPorPagar/CatalogoDocumentos/CatalogoDocumentos.jsx` (`handleImportar` ~línea 307, `<ImportarDocumentosModal>` ~línea 488)

**Interfaces:**
- Consumes: `esReporteDian`, `analizarDian`, `LOTE_VACIO`, `loteCompleto` (Task 4); `ValoresLoteDian` (Task 5); `importarDocumentos(docs, existentes, terceros)` → `{ documentos, tercerosCreados }` (Task 3).
- Produces: `<ImportarDocumentosModal existentes onClose onImportar formatos={['plantilla'] | ['plantilla','dian']} />`; `onImportar(nuevos, { tercerosCreados })`.

- [ ] **Step 1: Estado del archivo = hojas + formato; el análisis se recalcula con el lote**

Imports nuevos:

```jsx
import { useMemo } from 'react'; // fusionar con el import existente de 'react'
import ValoresLoteDian from '@/Components/DocumentosPorPagar/ValoresLoteDian/ValoresLoteDian';
import {
  LOTE_VACIO, analizarDian, esReporteDian, loteCompleto,
} from '@/hooks/DocumentosPorPagar/importarDian';
```

Reemplazar `analizarArchivo` por:

```jsx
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
```

En el componente:

```jsx
export default function ImportarDocumentosModal({ existentes, onClose, onImportar, formatos = ['plantilla'] }) {
  const aceptaDian = formatos.includes('dian');
  const [archivo, setArchivo] = useState(null); // { nombre, hojas?, formato?, error? }
  const [lote, setLote] = useState(LOTE_VACIO);
```

`leer`:

```jsx
  async function leer(file) {
    if (!file) return;
    setFiltro(null);
    setAbiertos(new Set());
    setLote(LOTE_VACIO);
    setArchivo({ nombre: file.name, ...(await leerArchivo(file, aceptaDian)) });
  }
```

`resultado` (reemplaza `const resultado = archivo?.resultado;`):

```jsx
  const esDian = archivo?.formato === 'dian';
  const resultado = useMemo(() => {
    if (!archivo) return null;
    if (archivo.error) return { error: archivo.error, documentos: [] };
    return esDian ? analizarDian(archivo.hojas, existentes, lote) : analizarImportacion(archivo.hojas, existentes);
  }, [archivo, esDian, existentes, lote]);
```

`conVistaPrevia` (está declarado antes que `resultado`): moverlo **debajo** de `resultado` y cambiarlo a `const conVistaPrevia = Boolean(resultado && !resultado.error);`. Mover también `pedirCerrar` y su `useEffect` debajo (dependen de `conVistaPrevia`).

- [ ] **Step 2: Bloqueo por lote y confirmación**

Debajo de `const total = …`:

```jsx
  const faltaLote = Boolean(esDian && resultado?.necesitanLote > 0 && !loteCompleto(lote));
  const notasCredito = docs?.filter((d) => d.estado === 'nota-credito') ?? [];
  const totalNotas = notasCredito.reduce((s, d) => s + d.total, 0);
  const hojaPrincipal = resultado?.hojaPrincipal ?? 'Encabezado';
```

`handleImportar`:

```jsx
      const { documentos: nuevos, tercerosCreados } = await importarDocumentos(docs, existentes, resultado.tercerosNuevos ?? []);
      onImportar(nuevos, { tercerosCreados });
```

Botón Importar del pie:

```jsx
            <Button
              icon={LuUpload}
              onClick={handleImportar}
              disabled={nNuevos === 0 || faltaLote}
              title={faltaLote ? 'Elige los valores para las facturas sin valores predeterminados.' : undefined}
              loading={importando}
            >
```

(Si `Button` no reenvía `title` al `<button>`, verificarlo en `src/Components/Button/Button.jsx`; si no lo hace, envolver el botón en `<span title={…}>`.)

- [ ] **Step 3: Textos del paso 1 y del header según `formatos`**

- `ModalHeader subtitle`: `aceptaDian ? 'Crea borradores desde la plantilla de Excel o el reporte de documentos de la DIAN.' : 'Crea borradores desde la plantilla de Excel: encabezado y detalle.'`
- `.imd-drop-hint`: `aceptaDian ? 'Plantilla de Excel o reporte de documentos de la DIAN (.xlsx)' : 'Formato permitido: Excel (.xlsx)'`
- En `.imd-ayuda`, dentro del `<details>`, agregar tras el `<p>` existente (solo si `aceptaDian`):

```jsx
                {aceptaDian && (
                  <p>
                    También puedes subir el <strong>reporte de documentos de la DIAN</strong> tal como se descarga del
                    portal: se importan las facturas electrónicas recibidas, con sus ítems calculados del IVA y el total.
                  </p>
                )}
```

y que el `<summary>` diga `aceptaDian ? '¿Qué archivos puedo subir?' : '¿Cómo se llena la plantilla?'`.

- [ ] **Step 4: Lote, resumen de ignoradas y 4.ª tarjeta**

Debajo del bloque `{errorImportar && …}` y antes de `<ul className="imd-resumen">`:

```jsx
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
```

Tarjetas: `{['nuevo', 'duplicado', 'error'].map(…)` → `{(esDian ? ['nuevo', 'duplicado', 'error', 'nota-credito'] : ['nuevo', 'duplicado', 'error']).map(…)`; en el objeto de etiquetas agregar `'nota-credito': 'notas crédito (no se importan)'`; y junto al bloque del total de `nuevo`:

```jsx
                    {e === 'nota-credito' && notasCredito.length > 0 && (
                      <span className="imd-resumen-total">
                        Valor <strong>{formatMoneda(totalNotas)}</strong>
                      </span>
                    )}
```

El aviso de filtro dice "facturas": cambiar a `Mostrando {filasVisibles.length} de {filas.length} {esDian ? 'documentos' : 'facturas'}.`

- [ ] **Step 5: Filas de la tabla**

- `ESTADO_FILA`: agregar `'nota-credito': { tone: 'neutral', label: 'Nota crédito: no se importa' }`.
- `th` Fila: `title={\`Fila del Excel (hoja ${hojaPrincipal})\`}`.
- Celda Fila: `{d.fila.hoja !== 'Encabezado' && …}` → `{d.fila.hoja !== hojaPrincipal && …}`.
- `desplegable`: `d.estado === 'nuevo' && d.items.length > 0`.
- `clases`: `d.estado !== 'nuevo' && 'imd-row-omitida imd-row-con-detalle'` → `d.estado !== 'nuevo' && d.estado !== 'nota-credito' && 'imd-row-omitida imd-row-con-detalle'`, más `d.estado === 'nota-credito' && 'imd-row-omitida'`.
- Columna Resultado:

```jsx
                        <td>
                          <div className="imd-resultado">
                            {ESTADO_FILA[d.estado] && (
                              <Badge tone={ESTADO_FILA[d.estado].tone}>{ESTADO_FILA[d.estado].label}</Badge>
                            )}
                            {d.estado === 'nuevo' && d.terceroNuevo && <Badge tone="info">Tercero nuevo</Badge>}
                          </div>
                        </td>
```

- Fila desplegada, debajo de `<PctsDelTercero …/>`:

```jsx
                            {d.notas?.length > 0 && (
                              <ul className="imd-notas">
                                {d.notas.map((n) => <li key={n}>{n}</li>)}
                              </ul>
                            )}
```

- Para un `nuevo` sin ítems (lote incompleto), agregar tras el bloque `{d.estado === 'duplicado' && …}`:

```jsx
                      {d.estado === 'nuevo' && d.items.length === 0 && (
                        <tr className="imd-row-detalle">
                          <td colSpan={9}>Elige los valores del lote para calcular sus ítems.</td>
                        </tr>
                      )}
```

- [ ] **Step 6: CSS** — agregar a `ImportarDocumentosModal.css`:

```css
.imd-ignoradas{margin:0;font-size:var(--fs-sm);color:var(--ink-500);}
.imd-res-nota-credito.activo{background:var(--gray-bg);border-color:var(--ink-400);}
.imd-res-nota-credito .imd-resumen-n{color:var(--ink-700);}
.imd-resultado{display:flex;flex-wrap:wrap;gap:4px;}
.imd-notas{margin:8px 0 0;padding-left:18px;font-size:var(--fs-sm);color:var(--ink-500);}
```

Revisar que `.imd-resumen` reparte bien 4 tarjetas (si usa `grid-template-columns:repeat(3,…)`, pasarlo a `repeat(auto-fit,minmax(180px,1fr))`). Verificar en el CSS que `--status-info-bg`/`--status-info-fg` (los usa `<Badge tone="info">`) existen en el `:root` de Documentos por pagar: `grep -rn "status-info" src/Components/DocumentosPorPagar src/app/contabilidad`. Si no están, agregarlos al `:root` de la feature con los mismos valores que en otra feature que los tenga (`grep -rn "\-\-status-info-bg" src --include=*.css | head -3`), también en su variante de tema oscuro si la feature la tiene.

- [ ] **Step 7: `CatalogoDocumentos.jsx`**

```jsx
  // Borradores importados (plantilla o reporte DIAN): quedan primero en la lista, sin filtros.
  function handleImportar(nuevos, { tercerosCreados = 0 } = {}) {
    setCreados((c) => [...nuevos, ...c]);
    setFiltros(FILTROS_INICIALES);
    setPage(1);
    setSeleccionadoId(nuevos[0]?.numero ?? null);
    setImportarAbierto(false);
    const facturas = nuevos.length === 1 ? 'Se importó 1 factura como borrador' : `Se importaron ${nuevos.length} facturas como borrador`;
    const terceros = tercerosCreados === 0 ? '' : (tercerosCreados === 1 ? ' y se creó 1 tercero' : ` y se crearon ${tercerosCreados} terceros`);
    toast(`${facturas}${terceros}.`);
  }
```

Y en el render:

```jsx
        <ImportarDocumentosModal
          existentes={todos}
          formatos={vacio ? ['plantilla', 'dian'] : ['plantilla']}
          onClose={() => setImportarAbierto(false)}
          onImportar={handleImportar}
        />
```

- [ ] **Step 8: Lint + tests**

Run: `npx eslint src/Components/DocumentosPorPagar` → sin errores.
Run: `npm test` → todo PASS.

- [ ] **Step 9: Probar en el navegador** (la memoria del proyecto: un `curl 200` no basta; React Compiler puede romper en runtime)

1. `npm run dev` (en background) y abrir `http://localhost:3000/contabilidad/documentos-por-pagar/implementacion`.
2. Importar → subir `docs/Assets/documento-dian.xlsx`. Verificar: aparece el grupo del lote con su conteo; la línea "94 filas no son facturas recibidas (69 emitidas por la empresa, 25 eventos): no se importan."; 4 tarjetas, "notas crédito" = 18; el botón Importar deshabilitado hasta completar los 5 selects; filas de DISTRACOM/F2X/Cooperativa con ítems sin depender del lote; badge "Tercero nuevo"; desplegar una factura con IVA muestra 2 ítems (gravado/no gravado) y las notas; filtrar por notas crédito.
3. Completar el lote → Importar → toast "Se importaron N facturas como borrador y se crearon M terceros."; abrir un borrador importado ("Ver detalle") y "Editar encabezado": el tercero creado se muestra con su nombre (no "No existe un tercero").
4. Subir la plantilla (`public/plantillas/plantilla-documentos-por-pagar.xlsx` llenada o el fixture `src/hooks/DocumentosPorPagar/__tests__/fixtures/importacion.xlsx`): flujo de siempre, sin grupo de lote ni 4.ª tarjeta.
5. En `/contabilidad/documentos-por-pagar/catalogo`, subir el reporte DIAN: error "El archivo no tiene la hoja "Encabezado"…" (Catálogo no acepta DIAN).
6. Consola del navegador sin errores. Si hay Playwright disponible, automatizar 2–3 con capturas; si no, hacerlo a mano y reportar lo visto.

- [ ] **Step 10: Commit**

```bash
git add src/Components/DocumentosPorPagar/ImportarDocumentosModal src/Components/DocumentosPorPagar/CatalogoDocumentos/CatalogoDocumentos.jsx
git commit -m "feat: importar el reporte de documentos DIAN desde Implementación

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

(Si el Step 6 agregó tokens a un `:root`, sumar ese CSS al `git add`. **Ojo**: `CatalogoDocumentos.jsx` y `ImportarDocumentosModal.*` pueden tener cambios previos sin commitear del usuario — antes de `git add`, `git diff` esos archivos; si hay hunks que no son de esta tarea, avisar al usuario en vez de commitearlos.)

---

### Task 7: Documentación

**Files:**
- Modify: `AGENTS.md` (sección "# Contabilidad → Documentos por pagar", tras el bullet de **Importar**)
- Modify: `docs/superpowers/specs/2026-12-23-importar-reporte-dian-design.md`

- [ ] **Step 1: Agregar a `AGENTS.md`**, como bullet hermano a continuación del bullet "**Importar**" (después de su sub-bullet "**Plantilla**"):

```markdown
- **Importar reporte DIAN** (solo en **Implementación**; `importarDian.js`, con tests): el modal Importar
  de esa ruta (`formatos={['plantilla','dian']}`) reconoce el reporte de documentos que se descarga del
  portal de la DIAN por sus columnas (`esReporteDian`) y lo traduce al mismo shape de documento que la
  plantilla. Solo entran las **facturas electrónicas recibidas**; las notas crédito se muestran (4.ª
  tarjeta) y nunca se importan (el reporte no dice a qué factura afectan); lo emitido y los eventos solo
  se cuentan. Ítems calculados de los totales: **gravado 19 %** (base = IVA ÷ 0,19) + **no gravado** (el
  resto, con el INC): IVA y total antes de retenciones cuadran con la DIAN; una factura al 5 % queda con
  la base gravada mal repartida (aceptado). Retenciones del tercero. Sede, centro de costo, concepto,
  cuenta y gasto: `predeterminadosTercero.js` (mock por NIT) o el lote (`ValoresLoteDian`, obligatorio si
  alguna factura lo necesita). Fecha contable = fecha de emisión; vence = contado (Forma de Pago 1) o +
  plazo del tercero (2). Duplicado por **CUFE** (se guarda como `cufe`, con `origen: 'dian'`, sin
  mostrarse) o tercero + N° documento (prefijo + folio). Un NIT que no existe **crea un tercero mínimo**
  al confirmar (`tercerosStore.js`, en memoria; `buscarTercero`/`tercerosSelector()` lo ven) con datos
  tributarios por defecto (retenciones en 0). `leerXlsx.js` acepta XML con prefijo (`<x:row>`), como lo
  exporta la DIAN. Spec: `docs/superpowers/specs/2026-12-23-importar-reporte-dian-design.md`.
```

- [ ] **Step 2: Corregir la spec** según "Ajustes a la spec que hace este plan":
  - §4: borrar el bullet "**Cuadre**" y agregar en su lugar: "La base redondeada × 19 % siempre vuelve al IVA exacto (error < medio centavo): no hace falta aviso de redondeo."
  - §8: quitar "nota de redondeo si la hay" de la fila desplegada.
  - §9: `analizarDian(hojas, existentes, lote)` (sin `hoy`); reemplazar `construirImportadosDian` por "`construirImportados` (existente) conserva `cufe`/`origen`"; `TERCEROS_SELECTOR` → "`tercerosSelector()` (nuevo; lo usan los selectores de Documentos por pagar)"; `importarDocumentos` devuelve `{ documentos, tercerosCreados }`.
  - §10: quitar "redondeo" de la lista de pruebas de ítems.

- [ ] **Step 3: Verificación final**

Run: `npm test` → todo PASS.
Run: `npx eslint src/hooks/DocumentosPorPagar src/Components/DocumentosPorPagar` → sin errores.

- [ ] **Step 4: Commit**

```bash
git add docs/superpowers/specs/2026-12-23-importar-reporte-dian-design.md
git commit -m "docs: importar reporte DIAN en AGENTS.md y ajustes de la spec

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

`AGENTS.md` tiene cambios previos sin commitear del usuario: **no** hacer `git add AGENTS.md` a ciegas. Mostrar `git diff AGENTS.md`; si solo está el bullet nuevo, agregarlo al commit; si hay otros cambios, dejarlo sin commitear y avisar al usuario.
