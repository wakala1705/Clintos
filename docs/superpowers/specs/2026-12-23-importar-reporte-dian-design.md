# Importar el reporte de documentos de la DIAN — Diseño

Fecha: 2026-12-23
Módulo: Contabilidad → Documentos por pagar → **Implementación**

## Problema

La carga inicial de facturas por pagar (ruta Implementación) solo acepta la plantilla
propia de Excel (hojas Encabezado + Detalle). La empresa ya tiene, sin digitar nada, el
**reporte de documentos electrónicos que descarga del portal de la DIAN**: una fila por
documento con CUFE, emisor, receptor, fechas, IVA y total. Importarlo directamente ahorra
transcribir a la plantilla cientos de facturas por mes.

### El archivo (muestra analizada: `docs/Assets/documento-dian.xlsx`, no se versiona)

- Una hoja (`Rp_Doc_AAAAMMDD_HHMM`), una tabla de 32 columnas, una fila por documento.
- Columnas: Tipo de documento, CUFE/CUDE, Folio, Prefijo, Divisa, Forma de Pago, Medio de
  Pago, Fecha Emisión (`DD-MM-AAAA`), Fecha Recepción (ISO con hora), NIT Emisor, Nombre
  Emisor, NIT Receptor, Nombre Receptor, IVA, ICA, IC, INC, Timbre, INC Bolsas, IN Carbono,
  IN Combustibles, IC Datos, ICL, INPP, IBUA, ICUI, Rete IVA, Rete Renta, Rete ICA, Total,
  Estado, Grupo.
- Tipos presentes: Factura electrónica, Nota de crédito electrónica, Documento soporte con no
  obligados, Nota de ajuste del documento soporte, Application response.
- Grupo: `Recibido` (la empresa es receptora) o `Emitido` (la empresa es emisora).
- Solo IVA e INC traen valores; retenciones y demás impuestos vienen en 0 (las retenciones las
  practica el comprador, no las reporta el emisor).
- Particularidades: el nombre del receptor varía (13 grafías de la misma empresa) → usar NIT;
  nombres de emisor con espacios al final; notas crédito y eventos sin prefijo (el número
  completo va en Folio); totales de notas crédito en positivo; NIT/folio como texto.
- **El XML usa prefijo de namespace** (`<x:sheet>`, `<x:row>`, `<x:c>`, `<x:si>`, típico de
  OpenXML SDK). `leerXlsx.js` hoy devuelve cero hojas para este archivo.

## Decisiones

| Tema | Decisión |
|---|---|
| Qué produce | Borradores con ítems automáticos calculados de los totales, listos para revisar y contabilizar |
| Dónde | Solo en **Implementación**; su modal Importar acepta plantilla y reporte DIAN y **detecta el formato**. Catálogo no cambia (solo plantilla) |
| Valores que la DIAN no trae (sede, centro de costo, concepto, cuenta, gasto) | Predeterminados **por tercero**; si el tercero no los tiene, los **del lote** elegidos una vez en el modal |
| NIT emisor que no es tercero registrado | **Se crea un tercero mínimo** (NIT + nombre DIAN, datos tributarios por defecto) |
| Notas crédito recibidas | **Se muestran en la vista previa, no se importan** (el reporte no dice a qué factura afectan) |
| Cómo se arma el IVA | **Gravado 19 % + no gravado** (hasta 2 ítems): IVA y total antes de retenciones cuadran con la DIAN |
| Fecha contable | La **fecha de emisión** (es carga de un período ya cerrado) |
| CUFE | Se guarda en la factura y se usa para duplicados; **no se muestra en la UI** |

## Diseño

### 1. Lectura y detección

- **`leerXlsx.js`** tolera un prefijo de namespace opcional en todas sus expresiones
  regulares de elementos (`workbook`/`sheet`, `Relationship`, `si`/`t`/`r`, `row`, `c`/`v`/`is`).
  Sin prefijo se comporta igual que hoy.
- **`esReporteDian(hojas)`**: verdadero si alguna hoja tiene en su fila 1 (comparando por
  nombre normalizado, sin tildes ni mayúsculas) las columnas `CUFE/CUDE`, `NIT Emisor`,
  `Prefijo`, `Folio`, `Grupo` y `Total`. Se usa la primera hoja que cumpla.
- En Implementación, el modal decide así: reporte DIAN → `analizarDian`; hojas Encabezado y
  Detalle → `analizarImportacion` (como hoy); ninguno → error "El archivo no es la plantilla
  ni un reporte de documentos de la DIAN." En Catálogo el modal no prueba el formato DIAN.
- Columnas por nombre, en cualquier orden. Si falta alguna de las que se usan (Tipo de
  documento, CUFE/CUDE, Folio, Prefijo, Forma de Pago, Fecha Emisión, NIT Emisor, Nombre
  Emisor, IVA, INC, Total, Estado, Grupo), error de archivo que la nombra.

### 2. Qué filas entran

| Fila | Tratamiento |
|---|---|
| Grupo `Recibido` + Tipo `Factura electrónica` | Candidata a importar |
| Grupo `Recibido` + Tipo `Nota de crédito electrónica` | Documento con estado `nota-credito`: visible, nunca se importa |
| Grupo `Emitido` (cualquier tipo) | Ignorada; cuenta en el resumen "emitidas por la empresa" |
| Tipo `Application response` | Ignorada; cuenta en el resumen "eventos" |
| Cualquier otro tipo recibido | Ignorado; cuenta en el resumen como "otros" |

- Resumen: "N filas no son facturas recibidas (X emitidas por la empresa, Y eventos[, Z otros])".
  Solo se muestra si N > 0.
- Estado aceptado: `Aprobado` y `Aprobado con notificación`. Otro estado → error de la factura.
- Divisa distinta de vacía o `COP` → error de la factura.

### 3. Encabezado de cada factura

Se arma con las mismas funciones que el formulario (`formularioInicial` → `aplicarTercero` →
`construirDocumento`), así un importado queda igual que uno creado a mano.

| Campo | Sale de |
|---|---|
| `idTercero` | NIT Emisor, recortado |
| `razonSocial` | La del catálogo de terceros; si el tercero es nuevo, Nombre Emisor recortado |
| `tipoDoc` | `Factura` |
| `noDocumento` | `Prefijo` + `Folio` sin separador (`SCP205122`); sin prefijo, solo `Folio` |
| `fechaDoc` | Fecha Emisión (`parsearFecha`, ya acepta `DD-MM-AAAA`) |
| `fecha` (contable) | Fecha Emisión |
| `vence` | Forma de Pago `1` (contado) → `fechaDoc`; `2` (crédito) → `fechaDoc` + `plazoDias` del tercero (tercero nuevo: `PLAZO_DEFECTO`, 30). Otro valor o vacío → error |
| `idSede`, `cCosto`, `concepto`, `cuenta` | Predeterminados del tercero, o los del lote |
| `pagoElectronico` | `false` (Medio de Pago no se usa) |
| `cufe` (nuevo) | CUFE/CUDE |
| `origen` (nuevo) | `'dian'` |

Errores de la factura: NIT vacío, folio vacío, fecha inválida, total no numérico o ≤ 0,
IVA/INC no numéricos o negativos.

### 4. Ítems

Con `itemInicial` → `aplicarTerceroItem` → `construirItem` (retefuente, reteica y reteiva
salen del tercero, como al agregar un ítem a mano):

- **Gravado** (solo si IVA > 0): `valorNeto = round2(IVA / 0.19)`, `ivaPct = 19`.
- **No gravado** (solo si el residuo > 0): `valorNeto = residuo = round2(Total − IVA − base gravada)`, `ivaPct = 0`.
  Incluye el INC (no es descontable y el modelo de ítem no tiene INC).
- **Tolerancia** (`TOLERANCIA_BASE = 1` peso): la DIAN redondea el IVA (a veces por línea), así que
  IVA ÷ 0,19 puede desviarse del resto por centavos. Con IVA > 0 e INC = 0, un residuo de hasta ±1 se
  toma como redondeo: la factura es 100 % gravada, base = Total − IVA y no gravado 0.
- Si el residuo es < −1 → error "el IVA no corresponde a una tarifa del 19 % o menor".
- Ambos: `codGasto` y `cCosto` de los predeterminados o del lote; `detalle` =
  `Según factura DIAN <noDocumento> (gravado 19 %)` / `(no gravado)`.
- **Cuadre**: si el IVA recalculado desde los ítems difiere de `round2(IVA DIAN)`, la fila lleva la
  nota "IVA calculado X; la DIAN reporta Y (diferencia de redondeo)." (no bloquea). En ese caso
  neto + IVA puede diferir del total de la DIAN por esos mismos centavos.
- Limitación aceptada: una factura al 5 % queda como base 19 % + no gravado; IVA y total son
  correctos, la base gravada no.
- El "Total a pagar" resultante = Total DIAN − retenciones del tercero.

### 5. Valores predeterminados y lote

- **`predeterminadosTercero.js`** (mock, indexado por NIT): `{ idSede, cCosto, concepto,
  cuenta, codGasto }`, todos de los catálogos existentes (`SEDE_FORM_OPTIONS`, `C_COSTOS`,
  `CONCEPTO_OPTIONS`, `CUENTA_OPTIONS`, `GASTOS`). Incluye entradas para algunos NIT de la
  muestra para que la demo muestre ambos casos. Con backend se reemplaza ese archivo.
- **Lote** (`ValoresLoteDian`): grupo "Para las facturas sin valores predeterminados" con 5
  `FormSelect` (sede, centro de costo, concepto, cuenta, gasto) y el conteo de facturas que los
  usan. Solo se muestra si alguna factura importable los necesita. Arranca vacío (resaltado
  ámbar de obligatorio).
- `analizarDian` recibe `lote` y se recalcula al cambiarlo (es pura). Con el lote incompleto,
  las facturas que lo necesitan siguen en `nuevo` pero sin ítems calculados, y "Importar N
  facturas" queda deshabilitado con el motivo en el `title`.

### 6. Terceros nuevos

- **`tercerosStore.js`**: terceros creados en la sesión, en memoria, inmutable (mismo patrón
  que `anticiposStore`). `registrarTerceros([{ id, razonSocial }])` los agrega con
  `DATOS_TRIBUTARIOS_DEFECTO` y `plazoDias: PLAZO_DEFECTO`; ignora ids ya existentes.
- `buscarTercero` y `tercerosSelector()` consultan el catálogo y luego el store, así el
  borrador importado se abre y edita después.
- En la vista previa el tercero no se crea: la factura lleva `terceroNuevo: true`. Se registra
  al **confirmar**, antes de las facturas.

### 7. Duplicados

- "Ya existe" si coincide el **CUFE** con el de una factura del catálogo, o **NIT +
  N° documento** (`claveDocumento`, la misma de Nuevo documento e Importar).
- CUFE repetido dentro del archivo → error en la 2.ª aparición ("ya está en la fila N").
- Nunca se pisa nada del catálogo.

### 8. Vista previa (reusa `ImportarDocumentosModal`)

- Paso 1 en Implementación: "Sube la plantilla de Excel o el reporte de documentos de la DIAN
  (.xlsx)". El enlace a la plantilla sigue igual.
- Encima de las tarjetas: grupo de lote (si aplica) y la línea de resumen de filas ignoradas.
- Tarjetas-filtro: Con errores, Ya existen, Se importan y una 4.ª **"Notas crédito (n)"** con
  su valor total. Mismo comportamiento (`aria-pressed`, 2.º clic vuelve a todas, sin filas →
  deshabilitada).
- Orden de revisión: error, duplicado, nuevo, nota-crédito.
- Columna Resultado (solo excepciones): "Con errores", "Ya existe", "Nota crédito: no se
  importa", y `info` **"Tercero nuevo"** (no impide importar).
- Columna Fila: fila de la hoja del reporte (`fila: { hoja: <nombre de la hoja>, n }`).
- Fila desplegada: ítems calculados (`ItemsTable`), origen de los valores ("Predeterminados del
  tercero" / "Valores del lote"), nota de tercero nuevo ("Se crea con NIT y nombre de la DIAN,
  sin datos tributarios: sus retenciones salen en 0") y la nota de diferencia de redondeo del IVA si la hay.
- "Descargar errores": `erroresACsv` sin cambios.
- Confirmar: `importarDocumentos` (asíncrono, `simularLatencia`) registra terceros nuevos y
  luego las facturas como borrador. Toast: "Se importaron N facturas como borrador" + " y se
  crearon M terceros" si M > 0. Estado Importando, error con reintento y confirmación al cerrar,
  igual que hoy.

### 9. Código

| Archivo | Cambio |
|---|---|
| `src/hooks/DocumentosPorPagar/leerXlsx.js` | Prefijo de namespace opcional |
| `src/hooks/DocumentosPorPagar/importarDian.js` (nuevo) | `esReporteDian`, `analizarDian(hojas, existentes, lote)`. Devuelve el mismo shape de documento que `analizarImportacion` + `terceroNuevo`, `notas`, `origenValores`, `cufe` y el estado `'nota-credito'`; más `ignoradas` (conteos por motivo + `total`), `hojaPrincipal`, `tercerosNuevos` y `necesitanLote` |
| `src/hooks/DocumentosPorPagar/predeterminadosTercero.js` (nuevo) | Mock por NIT |
| `src/hooks/DocumentosPorPagar/tercerosStore.js` (nuevo) | Terceros de la sesión |
| `src/hooks/DocumentosPorPagar/nuevoDocumento.js` | `buscarTercero` consulta el store; `tercerosSelector()` (nuevo; lo usan los selectores de Documentos por pagar); `construirDocumento` conserva `cufe`/`origen` si vienen |
| `src/hooks/DocumentosPorPagar/importar.js` | `ordenarParaRevision` conoce `nota-credito`; `totalAImportar` la excluye; `construirImportados` (existente) conserva `cufe`/`origen` |
| `src/hooks/DocumentosPorPagar/documentosService.js` | `importarDocumentos` acepta terceros a registrar y devuelve `{ documentos, tercerosCreados }` |
| `src/Components/DocumentosPorPagar/ImportarDocumentosModal/` | Prop `formatos` (`['plantilla']` por defecto); detección; 4.ª tarjeta; badges; lote; resumen |
| `src/Components/DocumentosPorPagar/ValoresLoteDian/` (nuevo) | Los 5 `FormSelect` del lote |
| `src/Components/DocumentosPorPagar/CatalogoDocumentos/CatalogoDocumentos.jsx` | `formatos={['plantilla','dian']}` cuando `vacio`; toast con terceros creados |
| `AGENTS.md` | Sección "Importar reporte DIAN" dentro de Documentos por pagar |

### 10. Pruebas (`node --test`, filas sintéticas; los datos reales de la muestra no van a los tests)

- `leerXlsx`: .xlsx mínimo con prefijo `x:` (hojas, sharedStrings, celdas numéricas y de texto).
- `esReporteDian`: reporte, plantilla, archivo cualquiera.
- Filtro de filas: recibidas, emitidas, eventos, notas crédito, otros; resumen de ignoradas;
  estado desconocido y divisa no COP → error.
- Encabezado: N° documento con/sin prefijo; vence contado, crédito con plazo del tercero y con
  `PLAZO_DEFECTO`; forma de pago inválida → error; nombre recortado.
- Ítems: solo gravado, solo no gravado, mixto, con INC, redondeo del IVA (tolerancia y nota), no gravado negativo → error.
- Duplicados: por CUFE, por NIT + N° documento, CUFE repetido en el archivo.
- Valores: predeterminados del tercero vs lote; lote incompleto → `necesitanLote` y sin ítems.
- `tercerosStore` + `buscarTercero` con un tercero creado; registrar uno ya existente no lo duplica.
- `ordenarParaRevision` / `totalAImportar` con `nota-credito`.

## Fuera de alcance

- Importar notas crédito (o restarlas de su factura).
- Usar Medio de Pago.
- Mostrar el CUFE en la UI.
- Importar el reporte DIAN desde la ruta Catálogo.
- Documentos soporte y lo emitido por la empresa.
- Completar datos tributarios del tercero mínimo (es de otro módulo).
