<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Component organization

Never create loose/floating `.jsx` or `.css` files. Everything lives in a
predictable, nested location:

- **All reusable components live under `src/Components/`.** Nothing that
  qualifies as a component (anything that isn't a Next.js route file —
  `page.js(x)`, `layout.js(x)`, `loading`, `error`, `not-found`, `route`,
  `template`) belongs inline in `src/app/**`. Use the `@/*` path alias
  (`@/Components/...`, maps to `./src/*`) to import them.
- **Feature grouping**: components for one feature/route live under a feature
  folder named after that route, e.g. `src/Components/HistoriaClinica/`.
  Sub-groupings (like `modals/` or `pedidos/`) are lowercase subfolders inside
  the feature folder, mirroring how the old inline `components/` tree was laid
  out.
- **App-wide components** (used by 2+ routes, like `Sidebar`) live directly
  under `src/Components/<ComponentName>/`, not nested inside a single
  feature's folder. Derive per-route state (active links, open groups, etc.)
  from `usePathname()` instead of hardcoding it per page.
- **One component = one folder.** Every `.jsx` component gets its own folder
  named after the component, containing exactly `ComponentName.jsx` +
  `ComponentName.css`, e.g. `src/Components/HistoriaClinica/PatientBanner/PatientBanner.jsx`
  and `PatientBanner.css`. The component imports its own CSS file
  (`import './ComponentName.css'`).
- **Shared/cross-cutting styles**: when 2+ components in a feature genuinely
  reuse the same rules (buttons, modal scaffolding, filter bars, tabs, tables,
  popovers...), put those rules once in `<Feature>/shared/shared.css` instead
  of duplicating them into every component's own CSS file. Import
  `shared.css` once from the route's `page.jsx` (not from each component) so
  there's a single source of truth and no import-order surprises. A
  component's own CSS file should contain only the rules unique to that
  component — add a one-line comment pointing to `shared.css` when a class it
  uses is actually styled there.
- **Route files stay in `src/app/...`** per Next.js convention. A route's
  `page.jsx` may keep a small, page-scoped CSS file alongside it (e.g.
  `src/app/historia-clinica/historia-clinica.css`) for markup that belongs to
  the page shell itself and isn't an extracted component (e.g. the outer
  card/tabs wrapper).

Before splitting styles for a new/changed component: check whether a rule is
only ever used by that one component (goes in its own `.css`) or reused by
others (goes in `shared.css`) — don't guess, grep the other components in the
same feature folder first.

# Modales

Todo modal del proyecto usa un único header homologado — no reinventar
`.modal-header`/botón de cerrar por feature. Antes de esto había 13
variantes estructurales distintas repartidas en 8 features (paddings,
radios del botón cerrar, y hasta su color de hover divergían sin querer
entre features — ver bitácora de homologación de modales para el detalle).

- **Componente**: `@/Components/ModalHeader/ModalHeader` — úsalo para la fila
  de título+cerrar de todo modal nuevo, sin excepción.
  ```jsx
  <ModalHeader
    icon={LuTriangleAlert}         // opcional — omití el prop si el modal no necesita ícono
    tone="warning"                 // neutral (default) | primary | warning | danger
    title="Suspender tratamiento"
    titleId="suspend-modal-title"  // opcional, para aria-labelledby del modal
    subtitle="Turno mañana · 07:00–15:00" // opcional, línea secundaria bajo el título
    onClose={onClose}
    closeLabel="Cerrar formulario" // opcional, default "Cerrar"
    trailing={<span className="badge">Confirmado</span>} // opcional, entre título y botón cerrar
    closeId="admin-modal-close"    // solo para modales legacy-imperativos, ver abajo
    autoFocusClose                 // opcional, foco inicial en el botón cerrar
  />
  ```
- **Spec fija** (no se overridea por feature): padding `16px 24px`; heading
  siempre `<h3>` (nunca un `<div>`) en `--fs-lg`/`--fw-semibold`; ícono
  opcional en círculo 34px con 4 tonos semánticos; botón cerrar `30px` de
  lado / radio `8px` con hover `var(--gray-bg)` (nunca un hex hardcodeado
  tipo `#f3f5f9`).
- **Solo consume tokens, no los define**: `ModalHeader.css` lee
  `--gray-bg`/`--border`/`--primary`/`--primary-50`/`--amber-bg`/`--amber-fg`/
  `--red-bg`/`--red`/`--ink-500`/`--ink-700`/`--ink-900` del `:root` de la
  feature donde se monta — por eso funciona igual en cualquier ruta sin que
  el componente sepa dónde está montado. **Toda feature nueva debe declarar
  estos tokens en su propio `:root`** (mismo criterio de duplicación por
  feature que el resto de tokens de color, ver "Component organization"
  arriba) — a SolicitudConsumo le faltaba `--gray-bg` y el hover del botón
  cerrar quedaba sin efecto visible hasta que se agregó.
- **Modales legacy-imperativos** (los que abre/cierra `legacy-app.js` vía
  `document.getElementById(...).addEventListener(...)` en vez de un
  `onClose` de React, ver "Hooks / logic organization" abajo): pasales
  `closeId` para que el botón conserve el id que ese script escucha.
- **Fuera de este componente** (son otro tipo de elemento, no un header de
  modal clásico — no los fuerces al patrón de arriba): diálogos de
  confirmación centrados sin fila de header (ver `.nc-discard-modal` en
  `NuevaCitaFlow.jsx`) y los rails de wizard (`.wizard-rail-header`/
  `.wizard-main-header`, son navegación de pasos, no el título de un
  diálogo).

# Selects de formulario

Ningún `<select>` nativo dentro de un `.form-field` (formularios de modal,
filtros de header, popovers "Más filtros") — el `<select>` del navegador no
respeta el estilo del proyecto (tipografía, radios, dropdown). Usar siempre
`@/Components/FormSelect/FormSelect` en su lugar, sin excepción para
controles nuevos.

```jsx
<div className="form-field">
  <label htmlFor="cba-fp-piso" className="fp-section-title">Piso</label>
  <FormSelect
    id="cba-fp-piso"
    value={draft.piso}
    onChange={(v) => setDraft((d) => ({ ...d, piso: v }))}
    options={PISOS}           // [{ value, label }, ...] — mismo shape que las opciones de <select>
    placeholder="Selecciona una opción" // opcional
    disabled={false}          // opcional
  />
</div>
```

- **Por qué un componente propio y no CSS sobre el `<select>` nativo**: el
  dropdown nativo no se puede re-estilizar de forma consistente entre
  navegadores (padding de las opciones, radios, sombra) — `FormSelect`
  reemplaza el `<select>` por un trigger + listbox propios (mismo criterio
  que `AreaSelector.jsx`: estado local `open`, cierre por click-afuera/
  Escape) que sí toma los tokens del proyecto.
- **`onChange` recibe el value directo**, no un evento — a diferencia del
  `<select>` nativo (`onChange={(v) => ...}`, nunca
  `onChange={(e) => ... e.target.value}`).
- El trigger se porta con `position:fixed` (vía `createPortal` a
  `document.body`) para no romper el `overflow-y:auto` de un `.modal-body`
  — no hace falta nada especial al usarlo dentro de un modal, ya lo resuelve
  el componente.
- **Dentro de un popover con su propio cierre por click-afuera** (patrón
  `filter-popover-wrap`: `document.addEventListener('mousedown', ...)` +
  `rootRef.current.contains(e.target)`, ver `CamasFiltrosPopover.jsx`): ese
  listener también hay que blindarlo con
  `if (e.target.closest('.form-select-dropdown')) return;` al principio del
  handler. Sin eso, un click en una opción de `FormSelect` no cuenta como
  "adentro" — su listbox está en `document.body`, no en el DOM del popover —
  y el popover se cierra en el `mousedown` (antes de que el `click` de la
  opción llegue a disparar `onChange`), o sea: el filtro nunca se aplica,
  solo parece que el dropdown "no deja elegir". Bug real encontrado al migrar
  `CamasFiltrosPopover` — cualquier otro popover de la lista de abajo lo va a
  repetir si se migra sin este chequeo.
- **Migración incremental**: varios `FiltrosPopover` de Gestión de Camas
  (`AuditoriaFiltrosPopover`, `ConfiguracionFiltrosPopover`,
  `InconsistenciasFiltrosPopover`, `MasFiltrosPopover`) todavía usan
  `<select>` nativo — quedan pendientes de migrar, no son el estándar a
  seguir para código nuevo. Los selects de paginación ("X por página") no
  entran en esta regla: son un control de página, no un campo de formulario.

# Barra de filtros de listado

Toda card con tabla/listado principal (Panel General → pacientes, Tareas,
Centro de Alertas...) usa **una sola fila** de toolbar — nunca 2 bloques
separados (uno para tabs/chips rápidos, otro para el resto de los filtros).
Encargo explícito tras encontrar que Centro de Alertas había divergido a 2
filas (`.alert-list-tabs` arriba + `.filter-bar` abajo) mientras el resto del
proyecto (`PatientsPanel.jsx`, referencia canónica) ya usaba 1 sola fila.

- **Orden de izquierda a derecha, fijo**: buscador (`.search-field`) primero,
  después `.filter-spacer` (empuja todo lo demás a la derecha), después los
  chips rápidos de estado/categoría (`@/Components/SegmentedFilterBar/SegmentedFilterBar`,
  no un `chip-group` armado a mano — ver `PatientsPanel.jsx`), después el
  resto de los filtros (`FilterDropdown`/`AreaSelector`/selects propios,
  agrupados en `.filter-cluster` si son varios), y al final, si corresponde,
  el botón "Limpiar filtros" (solo cuando `hayFiltrosActivos`).
- Todo esto vive en un único `<div className="filter-bar ...">` — la clase
  del toolbar-por-feature (ej. `.alert-list-toolbar`, `.pg-patients-toolbar`)
  solo overridea `.search-field{width:...}` y, si hace falta, el wrap de
  `.filter-cluster`; nunca redefine `display:flex`/`gap` (ya vienen de
  `.filter-bar` en `shared.css`, mismo criterio que el resto de tokens
  compartidos por feature).
- Con muchos controles (Centro de Alertas: tabs + 4 filtros + búsqueda) la
  fila envuelve en `flex-wrap:wrap` en vez de forzar un segundo bloque fijo
  — es una fila más densa, no una excepción al patrón de una sola fila.

# Hooks / logic organization

All non-visual logic (custom hooks, imperative init/controller modules like
`legacy-app.js`, anything that isn't JSX) lives under a single centralized
`src/hooks/` folder — never inline next to a route in `src/app/**`.

- **One module = one folder**, named after the feature/route it belongs to,
  matching the same name used under `src/Components/` (e.g.
  `src/hooks/HistoriaClinica/` pairs with `src/Components/HistoriaClinica/`).
- Files inside that folder keep their existing name/exports (e.g.
  `src/hooks/HistoriaClinica/legacy-app.js` exporting `initHistoriaClinica`) —
  don't rename on move unless asked.
- Import via the `@/*` alias: `@/hooks/<Module>/<file>`.
- If a module needs multiple logic files (several hooks, helpers, etc.), they
  all nest inside that same module folder — never as loose files directly
  under `src/hooks/`.

# Tipografía

Todo diseño/componente nuevo debe ajustarse a este sistema tipográfico único
— no introducir una tipografía, un `font-size` en px suelto, ni una escala
paralela.

- **Familia**: `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI",
  Helvetica, Arial, sans-serif, "Segoe UI Emoji", "Segoe UI Symbol"`. Definida
  en el `body` de `src/app/globals.css` (carga en toda ruta vía `layout.js`)
  y repetida en el `body{}` de cada feature de nivel superior — mismo
  criterio de duplicación por feature que los tokens de color (ver
  "Component organization" arriba). Al crear una feature nueva, copia ese
  mismo stack en su propio `body{font-family:...}`; nunca una tipografía
  distinta (`Inter`, `Manrope`, etc.) aunque una referencia de diseño la
  pida — tradúcela a este stack.
- **Escala de `font-size`** (8 pasos, tokens `--fs-*`): a diferencia de los
  tokens de color, esta escala **no se duplica por feature** — vive una sola
  vez en el `:root` de `src/app/globals.css`, porque no tiene variante de
  tema oscuro/alto contraste y ese archivo ya carga en toda ruta.

  | Token | Valor | Uso |
  |---|---|---|
  | `--fs-xs` | 11px | badges/contadores mínimos, etiquetas uppercase, meta |
  | `--fs-sm` | 12px | texto secundario, hints, captions |
  | `--fs-base` | 14px | **base**: botones, inputs, labels, tabla, párrafos, `body` |
  | `--fs-lg` | 16px | CTAs primarios, valor destacado pequeño |
  | `--fs-xl` | 18px | subtítulos de sección, headers de panel/wizard |
  | `--fs-2xl` | 20px | `h1` de página |
  | `--fs-3xl` | 24px | valores de KPI grandes, hero |
  | `--fs-4xl` | 28px | heading principal (el más grande del proyecto) |

  Cualquier `font-size` nuevo toma el token más cercano de esta tabla
  (`font-size:var(--fs-base)`, nunca `font-size:14px`) — no crear un paso
  intermedio nuevo; la jerarquía adicional dentro de un mismo tamaño se logra
  con `font-weight`/color.
- **Escala de `font-weight`** (4 pasos, tokens `--fw-*`): mismo criterio de
  no-duplicación por feature que `--fs-*` — vive una sola vez en el `:root`
  de `src/app/globals.css`. El peso lo determina el **rol** del texto, no su
  tamaño: un mismo `--fs-base` puede llevar cualquiera de estos 4 según sea
  cuerpo, dato con énfasis, label o heading.

  | Token | Valor | Uso |
  |---|---|---|
  | `--fw-regular` | 400 | texto de cuerpo plano, labels sin énfasis |
  | `--fw-medium` | 500 | texto de cuerpo con énfasis (nombres, valores de tabla, botones secundarios, tabs activos) |
  | `--fw-semibold` | 600 | **todo título/heading** (página, sección, card, panel, modal), labels de formulario, badges/chips, botones |
  | `--fw-bold` | 700 | valores KPI grandes, cifras destacadas — nunca headings |

  Cualquier `font-weight` nuevo toma uno de estos 4 tokens
  (`font-weight:var(--fw-semibold)`, nunca `font-weight:600`) — no usar
  `bold`/`normal` ni pesos intermedios (300/800/900).

  **Títulos siempre en `--fw-semibold`, nunca `--fw-bold`**: el `h1`/`h2`/`h3`
  o clase `*-title`/`*-header h*` de una página, sección, card, panel o modal
  usa `--fw-semibold` sin importar su `font-size` (un `h1` en `--fs-2xl` pesa
  igual que un `title` de card en `--fs-lg` — la jerarquía visual la da el
  tamaño, no el peso). `--fw-bold` queda reservado para cifras/valores
  destacados (KPIs, resultados numéricos) que necesitan distinguirse de los
  títulos que los rodean, no para headings en sí.

# Azul de texto

El azul de marca como **texto o ícono** usa `--primary-text` / `--primary-text-strong` (en `globals.css`, no
se duplican por feature), no `--primary`/`--primary-dark`: en claro valen lo mismo; en oscuro pasan a un azul
claro, porque los de marca casi no se leen. `--primary`/`--primary-dark` quedan para fondos y bordes (el texto
blanco del botón primario depende de ellos: no aclararlos en oscuro). Migrado: Documentos por pagar,
Comprobantes de egreso y los compartidos `Tabs`, `Button`, `DropdownPanel`, `DropdownMenu`, `ModalHeader` y
`DatePicker`. El CSS propio de los demás módulos sigue pendiente.

# Encabezados de tabla

Hay **dos variantes** de encabezado, cada una con sus tokens en el `:root` de
`globals.css` (no se duplican por feature: sus colores son alias de
`--ink-700`/`--ink-500`, que ya cambian con el tema). Nunca escribir los
valores a mano — consumir el token.

| | Principal | Secundaria |
|---|---|---|
| Se usa en | el `<th>` de una `<table>` | el encabezado de una lista/grid hecha con `<div>` (modales de selección y catálogos: `.afp-row-head`, `.cam-row-head`, `.bdg-row-head`, `.ome-header-row`...) |
| `font-size` | `var(--th-fs)` (= `--fs-sm`) | `var(--th-secondary-fs)` (= `--fs-xs`) |
| `font-weight` | `var(--th-fw)` (= `--fw-semibold`) | `var(--th-secondary-fw)` (= `--fw-semibold`) |
| `color` | `var(--th-color)` (= `--ink-700`) | `var(--th-secondary-color)` (= `--ink-500`) |
| `text-transform` | ninguno (sentence case) | `var(--th-secondary-tt)` (= `uppercase`) |
| `letter-spacing` | ninguno | `var(--th-secondary-ls)` (= `.02em`) |

Una tabla nueva usa la principal; la secundaria es solo para los encabezados
de lista de segundo plano. No mezclar: un `<th>` no lleva mayúsculas. Antes de
homologarlo, 2 de ~40 tablas (`CargosModal`, `SeleccionarProgramacionModal`)
habían divergido a uppercase por su cuenta, y los ~23 encabezados de lista
repetían el mismo bloque a mano con `--fw-bold` y tres `letter-spacing`
distintos (`.02em`/`.03em`/`.04em`).

Las **etiquetas de campo** y los **títulos de sección** en mayúsculas
(`.fp-section-title`, `.cm-field-label`, `.filter-label`...) no son
encabezados de tabla: quedan fuera de estos tokens.

- **Fondo**: `background:var(--table-header-bg)` (nunca `var(--bg)` directo).
- **Borde**: `border-bottom:1px solid var(--border)`; sin sombra.
- **Sticky**: `position:sticky; top:0; z-index:var(--z-sticky)` (token global,
  no un `z-index:1`/`2` suelto). Un thead de 2 niveles pone el 2º nivel en
  `top:var(--th-row-height)`, no en un px hardcodeado. La columna fija que
  cruza con el thead sube a `calc(var(--z-sticky) + 1)`.
- **Padding horizontal del `th` = el del `td` de esa misma tabla**, para que el
  texto del encabezado quede alineado con el de sus celdas. El vertical sí
  puede diferir (el encabezado es más alto que una fila densa).
- **Columnas numéricas**: el `<th>` lleva la misma clase de alineación que sus
  celdas (`mig-num`, `col-right`, `cm-num`...). Un `<th>` sin ella deja el
  encabezado a la izquierda de números alineados a la derecha.
- **Color de rol** (`--primary-dark`, `--red`) no va en un encabezado: `--red` se
  reserva para error/peligro.

# Botones

Primer paso de un design system de botones — hoy son solo variables, no un
componente `<Button>` (ver "Component organization" para cuándo llega ese
paso). El proyecto tiene 55+ archivos con clases `.btn*` propias y ya
divergen entre sí (`GestionEnfermeria/shared.css` define 6 variantes +
tamaño `sm`; `GestionCamas.css` solo 2) — mismo tipo de deriva que ya pasó
con los headers de modal antes de `ModalHeader` (ver sección "Modales").
Estos tokens fijan los valores estructurales para que la migración
incremental de esos `.btn*` converja a un único set, en vez de que cada
feature seguir inventando los suyos.

- **Escala de estructura de botón** (tokens `--btn-*`): mismo criterio de
  no-duplicación por feature que `--fs-*`/`--fw-*`/`--bp-*` — vive una sola
  vez en el `:root` de `src/app/globals.css`, porque no tiene variante de
  tema oscuro/alto contraste.

  | Token | Valor | Uso |
  |---|---|---|
  | `--btn-radius` | 8px | radio del botón. Independiente de `--radius` (el genérico de cards/inputs/chips por feature) para que no arrastren cambios entre sí. |
  | `--btn-border-width` | 1px | grosor de borde (`.btn-outline`/`.btn-secondary` lo usan con color; `.btn-primary`/`.btn-danger` con `border-color:transparent`). |
  | `--btn-gap` | 8px | separación ícono↔texto, tamaño base. |
  | `--btn-gap-sm` | 6px | ídem, tamaño `sm`. |
  | `--btn-padding` | 8px 16px | padding del botón, tamaño base. |
  | `--btn-padding-sm` | 8px 12px | ídem, tamaño `sm`. |
  | `--btn-icon-size` | 18px | tamaño del ícono dentro del botón, tamaño base. |
  | `--btn-icon-size-sm` | 15px | ídem, tamaño `sm`. |
  | `--btn-disabled-opacity` | .45 | opacity de `.btn[disabled]`. |
  | `--btn-focus-outline` | 2px | grosor del outline en `:focus-visible`. |
  | `--btn-focus-offset` | 2px | offset del outline en `:focus-visible`. |
  | `--btn-transition` | `background .15s, border-color .15s, color .15s, opacity .15s` | transición estándar de todos los estados del botón. |

- **Los colores de rol no están acá**: `--primary`/`--primary-dark`/
  `--primary-50`/`--red`/`--amber-bg`/`--amber-fg`/`--surface`/`--border`/
  `--ink-700` siguen siendo tokens de color por feature (ver "Component
  organization") — `--btn-*` cubre solo estructura (tamaño, espaciado,
  radio, estados), no color.
- **Migración de CSS existente a estos tokens: hecha.** Los `.btn*` de
  `GestionCamas.css`, `GestionCamasConfiguracion.css`,
  `GestionEnfermeria/shared.css`, `HistoriaClinica/shared.css`,
  `SolicitudConsumo/shared.css`, `Vacunacion.css`, `Admisiones.css`,
  `FichaPaciente.css`, `ListaPacientes.css` y `ProgramarCita.css` ya
  consumen `var(--btn-*)` en vez de sus valores hardcodeados.
- **Divergencias reales encontradas al migrar (no forzadas a un solo
  valor — eso cambiaría la apariencia actual, es decisión para cuando se
  construya el componente)**: `outline-offset` en `:focus-visible` es
  `1px` en `Vacunacion`/`Admisiones`/`FichaPaciente`/`ListaPacientes`/
  `ProgramarCita` pero `2px` (= `--btn-focus-offset`) en
  `HistoriaClinica`/`GestionEnfermeria`/`SolicitudConsumo`/`GestionCamas`;
  el ícono de `SolicitudConsumo/shared.css` es `17px` en vez de `18px`;
  `.fp-actions .btn`/`.sel-actions .btn` (`GestionEnfermeria`) y
  `.fp-actions .btn` (`ListaPacientes/FiltersRow`) usan
  `padding:7px 14px`, ni el tamaño base ni `sm`; `.btn-programar`
  (`OrdenesMedicasPanel`) usa `padding:6px var(--space-3)`. Código nuevo
  no debe copiar estos valores sueltos — son deuda pendiente, no el
  estándar.
- **Componente**: `@/Components/Button/Button` — úsalo para botones nuevos
  en vez de escribir `<button className="btn btn-primary">` a mano.

  ```jsx
  <Button
    variant="primary"    // primary (default) | secondary | outline | tinted | warning-outline | danger | danger-outline
    size="base"           // base (default) | sm
    type="button"         // button (default) | submit | reset
    icon={LuPlus}          // opcional, componente de ícono (react-icons/lu o lucide-react)
    disabled={false}
    loading={false}      // opcional — acción en curso: spinner en vez del ícono, deshabilitado y aria-busy
    onClick={...}
    className="cb-limpiar-filtros-btn" // opcional, one-off extra sobre las clases del componente
  >
    Texto del botón
  </Button>
  ```

  - **`loading`** es el estado de un botón que espera al servidor (ej. "Guardar" →
    `loading={guardando}` y texto "Guardando…"; el texto lo pone quien lo usa). No
    se atenúa como `disabled`: está ocupado, no no-disponible. Usarlo en vez de un
    `LuLoaderCircle` + clase de giro propia por feature, o de un modal de carga para
    esperas cortas. Primer uso: los formularios de encabezado de Documentos por
    pagar, Comprobantes de egreso y Anticipos (crear es asíncrono vía
    `@/hooks/SimularLatencia/simularLatencia`, que reemplazará el fetch real) y
    "Importar N facturas" de Documentos por pagar.

  - **Por qué CSS Modules y no una clase global `.btn` como el resto del
    proyecto** (excepción deliberada a "Component organization" de
    arriba): 9 features ya definen su propio `.btn`/`.btn-primary` global
    — si `Button.jsx` también definiera esas clases global, colisionaría
    con la del feature donde se monta según el orden de carga de cada
    hoja (mismo bug ya documentado de `.content`). `Button.module.css`
    evita esto por completo: sus clases quedan con hash único.
  - **Resuelve las divergencias listadas arriba** con un valor canónico
    fijo: `outline-offset` siempre `--btn-focus-offset` (2px), ícono
    siempre `--btn-icon-size`, `.secondary:hover` siempre
    `var(--bg)`/`var(--ink-400)` (nunca hex hardcodeado). `.warning-outline`/
    `.danger`/`.danger-outline` sí llevan 2-3 valores hex fijos en
    `Button.module.css` (comentados ahí) porque hoy ninguna feature define
    un tinte de borde ámbar ni un `--red-dark` — son placeholders hasta que
    ese token exista, no una excepción a "nunca hardcodear" sino la falta
    de un token que crear en un esfuerzo aparte.
  - **Migración incremental de `className="btn btn-primary"` a `<Button>`**
    (no es requisito para código nuevo, que ya debe usar `<Button>` directo):
    - **Hecha**: `Admisiones`, `FichaPaciente`, `Vacunacion` (incluye
      `RegistrarVacunacionModal`), `ListaPacientes`, `ProgramarCita`. En
      cada una, una vez migrados todos los call sites de la feature, se
      borró el bloque `.btn`/`.btn-primary`/etc. muerto de su CSS — si una
      de estas features vuelve a tener un `.btn` hardcodeado, es una
      regresión, no una reintroducción válida.
    - **Hecha**: `GestionCamas` (53 archivos, 115 botones, sus 9 sub-rutas
      — dashboard, Reservas, Limpieza, Mantenimiento, Auditoría,
      Configuración, Integridad, Indicadores, Resumen). Dado su tamaño se
      delegó a 4 subagentes en background trabajando en paralelo sobre
      subconjuntos de archivos sin solape, ninguno tocando el bloque `.btn`
      base de `GestionCamas.css` hasta que los 4 terminaran; verificado
      cero `className="btn"` restante y borrado el bloque `.btn`/
      `.btn-primary`/`.btn-secondary`/`.btn-outline`/`.btn-sm` muerto
      (y la regla ya inerte `.cb-header .btn .icon`) al final. ESLint
      limpio sobre todo el árbol tras el cleanup.
    - **Hecha**: `GestionEnfermeria` (31 archivos, 3 subagentes en background
      en paralelo sin solape de archivos, mismo patrón que `GestionCamas`).
      Un caso no migrado y dejado así a propósito:
      `PanelGeneral/AlertsPanel.jsx` usa `<Link className="btn btn-secondary">`
      para navegar a `/gestion-enfermeria/alertas` — es un link, no un
      `<button>`, y `Button` no renderiza anchors (sin precedente en el
      proyecto para un modo "as link"), así que no puede reemplazarlo. Por
      eso `GestionEnfermeria/shared/shared.css` conserva un bloque `.btn`
      base + `.btn-secondary` reducido (se borraron `.btn-primary`/
      `.btn-outline`/`.btn-tinted`/`.btn-warning-outline`/`.btn-danger`/
      `.btn-sm`, sin más consumidores) — no es deuda pendiente, es el único
      caso real de un `.btn` fuera de un `<button>` en el proyecto.
    - **Pendiente**: las 2 `shared.css` grandes que quedan:
      `HistoriaClinica/shared.css`, `SolicitudConsumo/shared.css` — quedan
      por decidir cuando se retome.
    - **Gotcha recurrente a repetir en cada migración pendiente**: un
      selector contextual `.wrapper .btn{...}` (flex/width/padding) dejaba
      de aplicar apenas el botón pasaba a `<Button>`, porque ya no lleva la
      clase global `.btn` — hay que grepear `.btn` en el CSS de cada
      archivo tocado *antes* de migrar y arreglar el selector (por
      elemento si `.wrapper` no tiene otro `<button>` adentro, por clase
      explícita si sí — ver ejemplos en `AdmisionesTable.css`,
      `VacToolbar.css`, `PatientsTable.css`, `DetalleCitaModal.css`).

# Badges

Antes de este componente, el proyecto tenía el mismo tipo de deriva ya
documentada para Botones/Modales: 5 definiciones distintas de una clase
`.badge` genérica (Facturación, asignación de citas, NuevaCita,
PatientBanner, SolicitudConsumo) con padding/font-size propios y nombres de
tono distintos para el mismo concepto (`danger/warn/success/neutral` vs
`status-active/inactive/suspendido` vs `amber/green/neutral` vs
`eps/neutral`), más ~30 componentes `*Badge`/`-badge` de un solo uso
(`EstadoCamaBadge`, `TriageBadge`, `EstadoCirugiaBadge`...) que sí ya
convergían en los mismos colores mediante tokens (auditoría completa: los
hex sueltos que duplicaban un token existente ya se homologaron a
`var(--red-bg)`/`var(--green-bg)`/`var(--gray-bg)`/`var(--amber)` antes de
construir el componente).

- **Componente**: `@/Components/Badge/Badge` — úsalo para badges nuevos en
  vez de escribir `<span className="badge tono">` a mano.

  ```jsx
  <Badge
    tone="neutral"   // neutral (default) | danger | warn | success | info
    dot              // opcional — punto de color antes del texto, reemplaza .estado-badge
    className="..."  // opcional, one-off extra sobre las clases del componente
  >
    Texto
  </Badge>
  ```

- **Estructura fija**: `padding:4px 10px`, `font-size:var(--fs-xs)`,
  `font-weight:var(--fw-semibold)`, `border-radius:20px` — el valor que ya
  dominaba en más features (asignación de citas, NuevaCita, PatientBanner,
  GestionEnfermeria/`.estado-badge`, ProgramarCita/`.pc-estado-badge`), no
  el de Facturación (`2px 8px`, la definición más chica).
- **`success` usa `#0d7a3d` para el texto, no `var(--green)`**: es la
  convención ya establecida en 30+ archivos del proyecto para texto/ícono
  sobre `--green-bg` (contraste sobre un fondo claro) — Facturación hoy usa
  `var(--green)` en su `.badge.success` y se oscurecerá un poco el día que
  migre a este componente.
- **El punto (`dot`) no es `currentColor`**: replica la convención ya
  existente en `.estado-badge`, donde el punto usa un color más saturado
  que el texto en `warn` (`var(--amber)`, no el `--amber-fg` mate del
  texto) y en `neutral` (`var(--ink-400)`, no el `--gray-fg` del texto).
  `danger`/`success` sí coinciden texto=punto porque ya eran iguales en el
  código migrado.
- **CSS Modules y no clases globales** (mismo motivo que `Button`, ver
  "Botones" arriba): ya hay 5 `.badge` globales definidos por distintas
  features — una clase global de este componente colisionaría con ellas.
- **Dependencia de tokens a vigilar** (mismo contrato que `ModalHeader`):
  el componente asume `--status-info-bg`/`--status-info-fg` (tone="info")
  y `--amber` (color del punto en `dot` + tone="warn") ya declarados en el
  `:root` de la feature donde se monta. Hoy `--status-info-bg`/`fg` solo
  existe en 6 de las 15 features y `--amber` en 4 de 15 — si `tone="info"`
  o `dot` no se ve en una feature nueva, el fix es agregar el token
  faltante ahí (mismo bug que ya pasó una vez con `ModalHeader`/`--gray-bg`
  en SolicitudConsumo), no tocar `Badge.module.css`.
- **Migración de `className="badge tono"`/`.estado-badge` a `<Badge>`:
  - **Hecha**: `Facturacion` (`FacturaRow`, `FacturasGridClasica`,
    `FacturaDetalleModalClasico`) — primera migrada, piloto del
    componente. Gotcha encontrado (mismo tipo que ya documentado para
    `Button`): el selector contextual
    `.fvcd-field .badge{align-self:flex-start;}` dejaba de aplicar al
    perder `.badge` como clase global — se resolvió pasando
    `className="fvcd-badge"` explícito al `<Badge>`.
    `PatientBanner` (único consumo: `statusBadge` en
    `asignacion-citas/page.jsx`) — de paso se simplificó `ESTADO_TONE` para
    emitir directamente los nombres de tono de `<Badge>`
    (`success`/`neutral`/`warn`) en vez de traducirlos con un
    `status-${tone}` intermedio. `SolicitudConsumo`
    (`ReposicionesCard`, `DetalleModal`) — `rep.estado.cls` no es solo
    estilo: `DetalleModal.jsx` también lo usa como flag de negocio
    (`rep.estado.cls === 'amber'` decidía si mostrar "Cancelar Pedido");
    se renombró el valor a `'warn'` en el mock (`solicitud-consumo.jsx`) y
    se actualizó ese check junto con el render. En los 3, se borró el
    bloque `.badge`/tonos muerto de su CSS tras migrar todos sus call
    sites. `Admisiones` (`PreIngresoModal`), `FichaPaciente` (`FichaHeader`),
    `ListaPacientes` (`PatientsTable`, tabla + tarjetas mobile) y
    `GestionEnfermeria` (`AtencionEnfermeria`, único consumo de
    `.badge.status-active` — no tenía regla base en light mode, solo un
    override de dark mode ya muerto que se borró de `shared.css` al migrar).
    Los primeros tres consumían `.estado-badge` de `NuevaCitaFlow.css`
    (activo/inactivo/suspendido → success/neutral/warn); a
    `Admisiones.css` le faltaba el token `--amber` (solo tenía
    `--amber-bg`/`--amber-fg`) para el punto de `tone="warn"` — mismo bug ya
    documentado para `ModalHeader`/`--gray-bg`, se agregó ahí. `NuevaCitaFlow.css`
    no se tocó: `FichaPaciente`/`ListaPacientes` siguen montando
    `<NuevaCitaFlow/>` para sus flujos de "Agendar/Agregar paciente", que
    siguen usando `.estado-badge` desde el módulo imperativo (ver bloqueada
    abajo).
    El contador estático `#servicios-count` de `asignacion-citas/page.jsx`
    (fuera de `renderAgenda()`, solo su texto lo actualiza el módulo
    imperativo vía `id`) también se migró a `<Badge tone="neutral" id=.../>` —
    no así las filas de agenda en sí, ver bloqueada abajo.
  - **Bloqueada (no es un `<Badge>` de React)**: `asignación de citas` y
    `NuevaCita` arman su `.badge`/`.estado-badge` dentro de
    `renderAgenda()`/equivalente en módulos imperativos
    (`hooks/AsignacionCitas/legacy-app.js`, `hooks/NuevaCita/
    legacy-nueva-cita.js`, ver "Hooks / logic organization"), que
    construyen la **fila completa de la tabla como string** (`onclick`
    inline llamando funciones colgadas de `window`, ej.
    `seleccionarCita`/`toggleRowMenu`) e insertan con
    `tbody.innerHTML = ...` — no hay árbol de React en ningún punto de esa
    fila donde insertar `<Badge>` sin convertir antes la tabla entera a
    React (selección, menú contextual y todo). Sus valores de color ya se
    homologaron a los tokens correctos en la auditoría previa; migrar de
    verdad a `<Badge>` es un refactor de arquitectura de esa pantalla
    (innerHTML imperativo → React), decisión aparte y más grande, no
    parte de esta migración de badges — evaluado y pospuesto
    explícitamente (2026-09-03).
  - Los ~30 componentes `*Badge` de un solo uso (con sus propios estados
    de dominio: camas, cirugías, triage...) tampoco son parte de esta
    migración — son otro sistema, con más de 4-5 tonos cada uno, y no
    deben forzarse a la API de `<Badge>` genérico.

# Banner de paciente

Todo banner de identidad de paciente usa `@/Components/PatientBanner/PatientBanner`
con una variante — no armar la fila 2 a mano por pantalla ni un banner propio
(CargosModal tenía uno hecho a mano con la misma estructura; se migró).

```jsx
<PatientBanner
  variant="hospitalizacion"   // hospitalizacion | consulta-externa | citas | cargos | (sin variant = base)
  patient={patient}           // shape de getHospitalizadoData/getAtencionData
  context={{ cita: '08:30' }} // opcional — valores de la fila 2 que no son del paciente
/>
```

| Variante | Pantallas | Fila 2 | Abre |
|---|---|---|---|
| `hospitalizacion` | HC Hospitalización, Atención de enfermería | N° Admisión · Fecha ingreso · Cama · Médico tratante · Diagnóstico | contraído |
| `consulta-externa` | HC Consulta externa | Cita · Servicio · Tipo cita | contraído |
| `citas` | Asignación de citas | Ciudad · Teléfono · Citas futuras (+ select Régimen, estado, Historial) | expandido |
| `cargos` | CargosModal (Admisiones) | N° Admisión · Fecha ingreso · Cama · Id. Afiliado · Régimen · N° Contrato · ID Contrato (+ Activo) | expandido |
| base | Historial quirúrgico | set de Cargos, solo los campos que vengan en `patient` | expandido |

- **Las variantes viven en `@/hooks/PatientBanner/variants.js`** (datos, no
  JSX — ver "Hooks / logic organization"): `fields: [{ key, label, mask? }]`
  + `defaultCollapsed`. Cada `key` se busca en `context` y luego en
  `patient`; un campo sin valor se omite. Nueva variante = nueva entrada ahí,
  no un `secondRow` armado en la pantalla.
- **Lo interactivo no es parte de la variante** (depende de callbacks de la
  pantalla): `leadingSelect`, `secondRowButton`, `statusBadge`, `onClose`,
  `empty`. `secondRow` queda como extensión libre para casos puntuales.
- **Props opt-in de UI** (sin ellas el banner no cambia; hoy los usa la hoja
  de gasto quirúrgico):
  - `ocultarVerMas` (bool): no renderiza "Ver más" ni `PatientDetailModal`.
  - `toggleLabel` (string): el chevron de expandir pasa a botón texto+chevron
    y el de contraer dice "Ocultar <texto>"; ≥44px en táctil.
  - `privacyLabel` (string): texto del `aria-label`/`title` del ojo
    ("Mostrar datos del paciente" al estar oculto) y etiqueta "Ocultar
    nombre"/"Mostrar nombre" visible solo en ≥1025px (no solo "Ocultar", para
    no confundirse con "Ocultar <toggleLabel>"); con éste o `toggleLabel` la
    fila 1 envuelve (clase `pb-labeled`).
- **Nunca leer el banner por su texto visible** desde código imperativo: el
  ojo enmascara nombre/documento y los campos cambian de lugar. El valor real
  está en `data-patient-name`/`data-patient-doc` del contenedor (así lo leen
  los modales de `legacy-app.js` de Enfermería — antes mostraban "CC
  Femenino" por leer `.patient-meta .pm-item b`).
- Fuera de alcance (no son banners): la cabecera de página de `FichaHeader` y
  la tarjeta de paciente de `PreIngresoModal`.

# Chips de filtro

Antes de este componente había 8 copias de `.chip-filter` global
(Facturacion, GestionCamas, GestionEnfermeria, GestionTurnos,
HistoriaClinicaHospitalizacion, InsumosFarmacia, ProgramacionSalaCirugias,
Vacunacion), con divergencias entre sí: `font-size` `--fs-sm` vs `--fs-base`,
padding `6px`/`7px 12px`/`--space-2`, hover en hex suelto (`#f3f5f9`/
`#d7dce6`) vs `--gray-bg`/`--bg`, y el activo del segmented con o sin borde.
Mismo tipo de deriva ya documentado para Botones/Badges.

- **Componente**: `@/Components/ChipFilter/ChipFilter` — úsalo para todo chip
  de filtro nuevo en vez de `<button className="chip-filter">`.

  ```jsx
  <ChipFilter
    active={value === o.value}
    variant="default"   // default | segmented (dentro de un .chip-group.segmented)
    size="base"          // base (default) | sm (chips de filtros activos, más densos)
    count={12}           // opcional — se muestra como "(12)" tras el texto
    removable            // opcional — X al final (filtro activo que se quita con click)
    role="tab" aria-selected={...} onClick={...} // el resto de props pasan al <button>
  >
    Pendientes
  </ChipFilter>
  ```

- **Spec fija**: `--fs-base` + `--fw-medium` (pasó de `--fw-semibold` a
  `--fw-medium` por encargo explícito, 2026-09-24), padding
  `--space-2 --space-3`, radio `20px`; hover `var(--gray-bg)` (nunca hex);
  activo con los tokens `--interactive-selected-*`. `sm` = `--fs-sm` +
  `6px --space-3`. El segmented activo lleva borde `var(--border)` (el valor
  de 4 de las 7 copias). **Alto del segmented: 36px** en total (chip de 28px +
  3px de padding + 1px de borde del contenedor `.chip-group.segmented`), igual
  que el resto de controles de una barra de filtros — lo fija el chip, no el
  contenedor, así vale para todas las features sin tocar sus copias del
  contenedor.
- **El contenedor no es parte del componente**: `.chip-group` y
  `.chip-group.segmented` siguen siendo clases globales por feature (el
  layout/píldora que agrupa los chips); solo el chip es CSS Module.
- **CSS Modules** por el mismo motivo que `Button`/`Badge`: una clase global
  colisionaría con las copias de `.chip-filter` que todavía existen.
- **Migración hecha**: `SegmentedFilterBar` y `FilterDropdown` (app-wide, cubren
  Panel General, Bed Board, Alertas, Tareas, Turnos, HC Hospitalización,
  Insumos, Facturación), `FiltrosActivosChips` (Facturación, `size="sm"
  removable`), los 4 FiltrosPopover de GestionCamas, `PosponerAlertaModal`,
  `DateRangeChips`, `TaskListPanel` y `VacToolbar`. Borrado el `.chip-filter`
  muerto de Facturacion, GestionTurnos, HistoriaClinicaHospitalizacion,
  InsumosFarmacia, ProgramacionSalaCirugias y Vacunacion — reintroducirlo ahí
  es una regresión. Vacunación pasó de mostrar el conteo como `12` a `(12)`,
  como el resto.
- **Bloqueada / fuera de alcance** (conservan `.chip-filter` global):
  - `GestionEnfermeria` — Medicamentos, Órdenes médicas, Pedidos
    (Solicitudes/Recepción/Devoluciones) y `PedidoModal`: `legacy-app.js`
    los consulta con `querySelectorAll('.chip-filter')` y alterna `.active`
    con `classList` (mismo bloqueo que `<Badge>` en asignación de citas).
  - `GestionCamasIndicadores` — los `<span className="chip-filter active">`
    de "Filtros:" son etiquetas de solo lectura, no botones.

# Pestañas

Pestañas que cambian el contenido de un panel (no filtran una lista) usan
`@/Components/Tabs/Tabs`, no `ChipFilter` en un `chip-group`. Estilo plano tipo
panel de VS Code: texto, divisor fino entre pestañas, la activa "elevada"
(`--surface`, `--primary-dark`) fundida con la línea de la fila (`--bg` +
borde inferior) y 12px de espacio hasta el contenido.

```jsx
<Tabs
  tabs={[{ value: 'items', label: 'Ítems', count: 3 }]}  // count opcional → "(3)"
  value={tab}
  onChange={setTab}            // recibe el value directo, no un evento
  ariaLabel="Detalle del documento"
  trailing={<Button size="sm">Nuevo</Button>} // opcional, acción a la derecha, fuera del tablist
/>
<div role="tabpanel">…</div>   // el panel lo pinta quien usa Tabs
```

- Solo consume tokens de la feature (`--bg`/`--surface`/`--gray-bg`/`--border`/
  `--primary`/`--primary-dark`/`--ink-500`/`--ink-900`); toda feature que lo monte
  debe declararlos en su `:root`.
- Teclado: ←/→/Inicio/Fin cambian de pestaña (roving tabindex), saltando las deshabilitadas.
- Pestaña deshabilitada: `{ disabled: true, hint: 'por qué' }` (atenuada, `aria-disabled`, el
  motivo en el `title`; usa además `--ink-400`). Primer uso: los pagos de una factura en borrador.
- Usos: `ComprobanteDetalle` (con `trailing`) y `DocumentoDetalle`. Los chips de
  filtro (`ChipFilter`/`SegmentedFilterBar`) siguen siendo para filtrar listados.

# Dropdowns

La auditoría (2026-09-24) encontró 52 dropdowns en 3 familias —menús de
acciones, listas de selección y popovers con contenido— con la misma deriva
ya documentada para Botones/Badges: 6 sombras, 7 formas de z-index (incluidos
`20`/`150`/`400` a mano), 3 tamaños de ícono, `--fw-semibold` vs
`--fw-medium`, hover en hex suelto (`#f3f5f9`), 11 ítems sin
`:focus-visible` y **~17 copias casi idénticas de un menú "⋯"** (una por
feature, cada una con su lógica de apertura). Los que iban `position:absolute`
dentro de una tabla con scroll quedaban recortados en las últimas filas.

- **Tokens** (`--dropdown-*`, en el `:root` de `globals.css`, no se duplican
  por feature — solo estructura, sin variante de tema):

  | Token | Valor | Uso |
  |---|---|---|
  | `--dropdown-radius` | 8px | radio del contenedor |
  | `--dropdown-shadow` | `0 8px 24px rgba(16,24,39,.16)` | sombra del contenedor |
  | `--dropdown-padding` | 6px | padding del contenedor |
  | `--dropdown-min-width` | 180px | ancho mínimo |
  | `--dropdown-item-padding` | 8px 10px | padding del ítem |
  | `--dropdown-item-radius` | 7px | radio del ítem |
  | `--dropdown-item-gap` | 10px | ícono↔texto |
  | `--dropdown-icon-size` | 16px | ícono del ítem |
  | `--dropdown-trigger-size` | 28px | botón "⋯" |
  | `--dropdown-trigger-radius` | 7px | radio del botón "⋯" |
  | `--dropdown-trigger-icon-size` | 17px | ícono del botón "⋯" |

  Colores desde los tokens de la feature: fondo `--surface-modal` (un tono
  sobre `--surface` en dark, así no se ve "hundido" dentro de un modal),
  hover `--bg`, ítem en `--fw-medium` (es texto con énfasis, no un título —
  ver "Tipografía"), ícono `--ink-500`.

- **Apariencia única: `@/Components/DropdownPanel/DropdownPanel.module.css`**
  — el panel y sus ítems/opciones viven UNA sola vez ahí y lo importan
  tanto `DropdownMenu` como cada lista de selección (un CSS Module se puede
  importar desde varios componentes). Clases: `panel`, `item`, `icon`,
  `selected` + `check` (opción elegida), `highlighted` (resaltada por
  teclado vía `aria-activedescendant`, cuando el foco real no llega a la
  opción), `danger`/`warn`, `divider`, `groupLabel`, `empty`.

  ```jsx
  import panel from '@/Components/DropdownPanel/DropdownPanel.module.css';

  <ul className={`form-select-dropdown ${panel.panel}`} role="listbox">
    <button
      role="option"
      aria-selected={o.value === value}
      className={[panel.item, o.value === value && panel.selected, i === activeIndex && panel.highlighted].filter(Boolean).join(' ')}
    >
      {o.label}
      {o.value === value && <LuCheck className={panel.check} aria-hidden="true" />}
    </button>
  </ul>
  ```

  El CSS propio de cada componente queda **solo con posición** (absolute/
  fixed, top/left/right, z-index, ancho, max-height) y lo que sea exclusivo
  de su opción (subtítulo de Typeahead, chip de código CIE, atajo de
  teclado, checkbox). Mantener su clase de posición junto a la de
  `panel` (ej. `.form-select-dropdown`): los popovers de filtros la usan en
  `e.target.closest('.form-select-dropdown')` (ver "Selects de formulario").
  Buscar opciones desde JS por `role`, nunca por clase (las de
  `DropdownPanel` llevan hash) — pasó en el `scrollIntoView` de FormSelect.

- **Opción seleccionada, un solo tratamiento**: fondo `--primary-50` +
  texto `--primary-dark` + ✓ (`panel.check`) a la derecha, mismo peso que
  el resto (la selección la marcan color y ✓, no la negrita). Antes había 5
  tratamientos distintos. Excepción: multi-selección con checkbox
  (`TipoFacturaFilter`) — el checkbox ya marca el estado.

- **Componente**: `@/Components/DropdownMenu/DropdownMenu` — todo menú de
  acciones nuevo ("⋯" de fila, menú de card) lo usa; nunca un
  `*RowActionsMenu` propio con su CSS.

  ```jsx
  <DropdownMenu
    label={`Más acciones para ${paciente}`}  // aria-label del botón y del menú
    size="base"                              // base (28px, default) | sm (22px, espacios muy apretados)
    emptyLabel="Sin acciones disponibles"    // opcional, si `items` viene vacío
    items={[
      { id: 'ver', label: 'Ver detalle', icon: LuEye, onSelect: onVer },
      { id: 'reprogramar', label: 'Reprogramar', icon: LuCalendarClock, onSelect, disabled: true },
      { id: 'no-realizada', label: 'Marcar como no realizada', icon: LuCircleSlash, onSelect, tone: 'warn', dividerBefore: true },
      { id: 'cancelar', label: 'Cancelar', icon: LuBan, onSelect, tone: 'danger' },
    ]}
  />
  ```

  - Siempre portado a `document.body` con `position:fixed` y
    `z-index:calc(var(--z-modal) + 1)`: no lo recorta ningún `overflow`
    (tablas, `.cb-card`) y funciona igual dentro de un modal. Se abre hacia
    arriba si no entra abajo y sigue al botón en scroll/resize.
  - Corta la propagación de click/doble click/teclado del botón y del menú
    (casi todos viven en filas clicables) — el componente que lo monta no
    necesita un wrapper con `stopPropagation`.
  - Teclado: al abrir, foco en el primer ítem; ↑/↓/Home/End (saltando
    deshabilitados); Escape cierra y devuelve el foco al botón.
  - **Tono `danger`** para acciones que borran/anulan/cancelan/desactivan;
    `warn` para las que marcan algo como fallido. No usar el tono como
    decoración.
  - **CSS Module** (mismo motivo que `Button`/`Badge`/`ChipFilter`).
  - **Gotcha al migrar** (mismo que Botones): un selector contextual sobre
    la clase vieja del botón (`.wrapper .xx-menu-btn{...}`) deja de aplicar.
    Pasó en `BedCard` (achicaba el "⋯" a 22px → ahora `size="sm"`) y en los
    botones 👁 "Ver detalle" de `BedTable`/Mantenimiento, que reusaban la
    clase del botón del menú (sus reglas se movieron a `BedTable.css`/
    `GestionCamasMantenimiento.css`). Grepear la clase vieja en todo `src/`
    antes de borrar el CSS del menú.

- **Migración — primera tanda (menús de acciones): hecha.** HC
  Hospitalización, Enfermería (Panel General, Tareas), Admisiones
  (`RowMoreMenu`, también en Enfermería → Pacientes), Lista de Pacientes,
  Vacunación, Tipos de turno, Facturación (grilla clásica), Insumos
  (`MovimientoRowMenu`, `LoteRowMenu` dentro de `AlistarPedidoModal`),
  Gestión de Camas (`BedActionsMenu` en tabla/tarjetas/Bed Board,
  Limpieza, Mantenimiento, Reservas, Integridad) y Solicitud de Consumo
  (`ReposicionesCard`). Cada wrapper conserva su nombre, props e ítems;
  su CSS propio se borró — reintroducir un `.xx-row-menu-dropdown` es una
  regresión.
- **Migración — segunda tanda (listas de selección y menús de botón):
  hecha.** A `DropdownPanel`: `FormSelect`, `AreaSelector`,
  `SearchFieldSelect`, `Typeahead`, `SearchableSelect`, `DiagnosticoField`,
  `TipoFacturaFilter`, `QuickAssignMenu`, `LayoutSwitcher`,
  `RangoDropdown`/`RowHeightDropdown`/`NuevaCitaDropdown` (Programar cita),
  `VistaDropdown`/`ProgramarCirugiaDropdown`/`SlotAccionesMenu` (Sala de
  cirugías), `UserMenu`, Exportar ×2 (Camas) y `ViewSettingsMenu` ×2 (solo
  panel/ítem/título — sus toggles son controles propios). A `DropdownMenu`:
  `CirugiaCardMenu` (`size="sm"` + `onOpenChange` para mantener visible el
  "⋯" que la tarjeta solo muestra en hover). De paso: `SearchableSelect`/
  `DiagnosticoField` pasaron de `z-index:var(--z-sticky)` (podían quedar
  bajo un encabezado sticky) a `--z-popover`; el hover del trigger de
  `AreaSelector` dejó los hex `#f3f5f9`/`#d7dce6`.
- **Bloqueados (no son React)**: el "⋯" de asignación de citas y de
  `NuevaCitaFlow` (`.row-menu-btn`/`.context-menu`) y el de Medicamentos
  (`.med-menu-btn`) los arma `legacy-app.js`/`legacy-nueva-cita.js` como
  string — mismo bloqueo que `<Badge>` en asignación de citas.
- **Fuera de alcance**: los popovers con contenido (`.filter-popover`,
  `DosePopover`, `TurnoCellPopover`, popover de alergias del banner) — son
  paneles con formularios, no listas de opciones, y ya eran consistentes
  entre sí. `AccionesMegaMenu` (Admisiones) y `HamburgerMenu` (Topbar)
  tampoco: son megamenús de navegación con submenús en cascada y su propio
  estado "submenú abierto", no un dropdown de una lista.

# Selector de fecha

Ningún `<input type="date">` nuevo: el del navegador no respeta la tipografía,
los radios ni el dropdown del proyecto (mismo criterio que los selects, ver
"Selects de formulario"). Usar `@/Components/DatePicker/DatePicker`.

```jsx
<DatePicker
  value={fecha}                 // 'YYYY-MM-DD' (nunca un Date)
  onChange={(iso) => ...}       // recibe el 'YYYY-MM-DD' directo, no un evento
  ariaLabel="Ir a una fecha"    // nombre accesible del disparador
  triggerClassName="mi-label"   // opcional — dimensiona el disparador en su contexto
  min="2026-01-01" max="2026-12-31" // opcionales — los días fuera de rango se deshabilitan
  clearable                     // opcional — "Limpiar" en el pie (campos opcionales y filtros)
  required                      // opcional — resaltado ámbar mientras está vacío (como FormSelect)
  invalid={!!error}             // opcional — borde de error (el mensaje va aparte)
  size="sm"                     // opcional — disparador bajo (--input-sm) para popovers y filtros
>
  Hoy · mié 30 sep 2026         // opcional — contenido del disparador (por defecto DD/MM/AAAA)
</DatePicker>
```

- **Panel flotante**: calendario mensual de 6 filas fijas (no cambia de alto
  entre meses), semanas que arrancan en lunes, botón "Hoy". Se porta a
  `document.body` con `position:fixed` (como `FormSelect`) y se abre arriba si
  no entra abajo. Apariencia del panel desde `DropdownPanel.module.css`.
- **Teclado**: al abrir el foco va al día elegido; ←/→ ±1 día, ↑/↓ ±1 semana,
  Inicio/Fin = lunes/domingo, RePág/AvPág ±1 mes, Enter/Espacio elige, Escape
  cierra y devuelve el foco al disparador.
- **Táctil**: días y flechas de 44px con `(max-width:1024px), (pointer:coarse)`.
- **Lógica pura** en `@/hooks/DatePicker/fechas.js` (con tests en `__tests__/`);
  el componente no usa `new Date()` en el render (la fecha de "hoy" se toma al abrir).
- **Dentro de un popover con cierre por click-afuera** (`filter-popover-wrap`):
  el calendario vive en `document.body`, así que ese listener también hay que
  blindarlo con `if (e.target.closest('.dp-panel')) return;` al principio del
  handler (mismo caso que `.form-select-dropdown`, ver "Selects de formulario").
  Sin eso, elegir un día cierra el popover antes de aplicar la fecha.
- **Migrado**: Canastas de cirugía, Facturación, Gestión de Camas, Vacunación
  (incluye Esquema de vacunación) y Admisiones. Las celdas compactas de una
  tabla pasan `triggerClassName` (ver `.vac-date-input.dp-trigger` en
  EsquemaVacunacion.css) y ocultan el ícono.
- **Pendiente de migrar** (siguen con `<input type="date">` nativo): Gestión de
  Enfermería (Medicamentos, Órdenes, Pedidos, Alertas, Tareas, Signos vitales),
  Historia Clínica (plantilla Crecimiento T2), Trazabilidad y Programación sala
  de cirugías (wizard, urgencias, reprogramar, devoluciones, revisión). Los
  `<input type="datetime-local">` (Reservar/Trasladar cama, wizard de cirugía)
  necesitan además hora: este componente solo elige fecha.

# Responsive / Breakpoints

El proyecto es desktop-first y hoy tiene un piso duro de ~1024–1440px (cada
feature define `.app{min-width:...}`). Se está extendiendo el soporte hacia
tablet (min. 768px de ancho) de forma incremental — este es el contrato de
breakpoints único que hay que usar en ese trabajo, para no repetir el caos
actual de valores sueltos (`600/640/720/900/1100/1280/1600px` dispersos sin
coordinar entre componentes).

| Token | Valor | Significado |
|---|---|---|
| `--bp-tablet` | 768px | Piso mínimo soportado. Por debajo de esto (teléfono) la app no está en scope todavía. |
| `--bp-desktop` | 1024px | Techo del rango tablet. Debajo de este ancho aplican las adaptaciones tablet (sidebar colapsado, tablas/grillas reflowadas); en o por encima, la experiencia desktop actual queda intacta. |
| `--bp-wide` | 1440px | Piso de pantallas que necesitan espacio extra (grillas densas tipo `asignacion-citas`), ya usado ahí de forma ad-hoc — formalizado para no inventar un valor nuevo la próxima vez que haga falta. |

Los tres están declarados en el `:root` de `src/app/globals.css` (no se
duplican por feature — mismo criterio que `--fs-*`/`--fw-*`: no tienen
variante de tema oscuro/alto contraste). Sirven para que JS los lea en
runtime vía `getComputedStyle`, pero **no son usables dentro de la condición
de un `@media`** — CSS no permite custom properties ahí y el proyecto no
corre ningún plugin de "custom media". Por eso, dentro de un `@media` hay que
repetir el valor numérico literal (`@media (max-width:1024px)`), pero siempre
uno de estos tres — nunca un breakpoint intermedio nuevo. Si una pantalla
necesita un ajuste que no encaja en ninguno de los tres, es señal de que el
componente necesita un patrón de layout distinto (ver plan de fases), no un
cuarto breakpoint.

Los `@media` ya existentes en componentes individuales con valores fuera de
esta tabla (720/900/1100/1280px, etc.) quedan pendientes de migrar a este
contrato en las fases siguientes del trabajo de responsive — no son el
estándar a seguir para código nuevo.

# Icons

Work the whole project with Lucide icons — never hand-write inline `<svg>`
markup for an icon.

- The Lucide set is used via the `react-icons` package (already installed),
  importing from its `lu` subpath: `import { LuSearch } from 'react-icons/lu';`.
- Exception: real brand/logo marks (e.g. the "clintos" wordmark symbol in
  `Sidebar.jsx`) are not icons and stay as raw SVG.
- Pass `className` (e.g. `"icon"`, `"icon chev"`) the same way plain `<svg>`
  elements did — sizing is controlled by the existing CSS `.icon` rules, not
  by the `size` prop. Only pass `strokeWidth` when a specific instance needs
  to override the default (2).
- When adding a new icon, pick the closest matching `Lu*` component instead of
  pasting a raw SVG path — check `node_modules/react-icons/lu/index.mjs` (or
  lucide.dev) for the exact name.
- Exception: `react-icons` lags behind Lucide's own release (as of `lu`
  v5.7.0, it's missing icons that already exist on lucide.dev — confirmed for
  `mars`/`venus`, used as the gender icons in `BedCard.jsx`). When a needed
  icon exists on lucide.dev but not in `node_modules/react-icons/lu/index.mjs`,
  fall back to the official `lucide-react` package instead of hand-drawing
  SVG or picking an unrelated `Lu*` icon — import by its plain PascalCase name
  (`import { Mars } from 'lucide-react'`, no `Lu` prefix). Prefer `react-icons/lu`
  whenever the icon is available there; only reach for `lucide-react` for the
  specific icons missing from it.

# Buscador

Todo buscador nuevo usa `@/Components/SearchField/SearchField`, no un
`<div className="search-field">` armado a mano. Antes había ~16 copias de
`.search-field` global (una por feature, con alturas `--input-sm`/`--input-md`,
paddings y anchos propios) y ~20 cajas `.xx-search` de modales de catálogo.

```jsx
<SearchField
  value={query}
  onChange={setQuery}          // recibe el valor directo, no un evento
  placeholder="Buscar paciente"
  ariaLabel="Buscar paciente"  // opcional, default = placeholder
  size="md"                    // md (default) | sm
  clearable                    // default true — X al final cuando hay texto
  fields={OPTIONS}             // opcional — [{ value, label }], muestra "Buscar por"
  field={campo}
  onChangeField={setCampo}
  className="mi-ancho"         // el ancho lo pone el contexto; el componente solo fija estructura
/>
```

- **Spec fija**: contenedor con el borde (no el input), `--input-md`
  (`sm` = `--input-sm`), `--radius`, fondo `--surface`, ancho de input 180px
  (se estira con `className`). Foco único vía `:focus-within`: borde
  `--border` + outline 2px `--primary`, igual para input, selector de campo y X.
- **CSS Module** (mismo motivo que `Button`/`Badge`): las `.search-field`
  globales de cada feature chocarían.
- **Migración**:
  - **Hecha**: Admisiones (también Enfermería → Pacientes, que reusa
    `AdmisionesToolbar`), Salidas asistenciales y las barras de listado/modales
    que usaban `.search-field` global (Vacunación, Facturación, Gestión de
    Turnos/Camas, HC y HC Hospitalización, Lista de pacientes, Triage,
    Interconsulta, Insumos, Enfermería, Trazabilidad, Programación Sala de
    Cirugías, Solicitud de Consumo). Cada feature conserva una clase propia
    `<feature>-search` (`vac-search`, `ge-search`...) solo con el ancho, que se
    pasa por `className`; el `.search-field` global (y sus reglas
    `.icon`/`input`/foco) se borró de cada CSS — reintroducirlo es una regresión.
  - **Bloqueada**: los buscadores de Enfermería que lee `legacy-app.js` por id
    con input no controlado (Medicamentos, Órdenes médicas, Pedidos →
    Solicitudes/Recepción/Devoluciones, `CatalogModal`) conservan `.search-field`
    global en `GestionEnfermeria/shared/shared.css` (mismo bloqueo que
    `<Badge>`/`ChipFilter`). También `NuevaCitaFlow` (strings de
    `legacy-nueva-cita.js`).
  - **Hecha (fase 3)**: los modales de catálogo/picker (`AreaFuncionalPicker`,
    `BodegaPicker`, `SedePicker`, `FiltroPicker`, `AllModules`, `SelectorModal`,
    catálogos de Facturación, Programación Sala de Cirugías, Aseguradoras y
    Diagnósticos), `BuscarPacienteModal` e `HistorialCamaModal`. Su clase propia
    (`.afp-search`, `.cdm-search`...) quedó solo con layout (`flex`/`min-width`/
    `margin`), sin borde/altura/icono/input. `CatalogoServiciosAreaModal` pasó su
    selector de alcance a `fields`/`field`/`onChangeField`.
  - **Pendiente**: `ContractPanel` (Programar cita, input sin estado).
  - **Fuera de alcance**: `Typeahead`, `SearchableSelect`, `DiagnosticoField`,
    `InsumosBuscador` (tienen listbox/resultados propios).

# Pantalla de familiares

Ruta pública `/pantalla-familiares` (sin Sidebar/Topbar): lista a pantalla
completa, estilo tablero de aeropuerto, para proyectar en el televisor de la
sala de espera. Código en `@/Components/PantallaFamiliares/` y lógica en
`@/hooks/PantallaFamiliares/`.

- **Privacidad**: solo muestra **código** (el número de la cirugía), **nombre
  abreviado** ("Laura G."), **hora programada** y **estado** en palabras para una
  familia. Nunca diagnóstico, procedimiento, cirujano, documento ni sala. La
  derivación (alta/UCI/hospitalización) es un dato clínico: se muestra neutra
  ("Con el equipo médico"). Sin programadas ni canceladas/incumplidas; sí
  "Cirugía finalizada". Esas reglas viven en `familiares.js` con tests: no
  agregar campos a las filas sin revisarlas.
- **Estado**: sale de la `etapa` de la cirugía (la misma del Tablero del Panel
  general), así que mover una tarjeta ahí actualiza la pantalla. Se relee cada 5 s
  y rota de página cada 10 s si hay más de 7 filas.
- **Acceso**: sin clave, la ruta abre la lista directamente (se eliminó la
  clave DEMO `clintos2026` y su componente `AccesoClave`). La ruta es pública:
  con backend, decidir si necesita autenticación en el servidor.
- **Excepción a "Tipografía"**: usa una escala propia `--pf-fs-*` (clamp + vw)
  y un tema propio en `.pf-screen`, porque los `--fs-*` (máx. 28px) no se
  leen a varios metros. Familia y pesos siguen siendo los del proyecto.
- **Temas y demo**: la ruta del televisor es oscura (`tema="oscuro"`). Hay
  versión clara (`tema="claro"`, clase `.pf-tema-claro`, con colores de estado
  más oscuros para el contraste). La demo la abre desde el botón "Pantalla de
  familiares" del Panel general en `PantallaFamiliaresModal` (95% x 95%, clara).
  Sin pie con mensaje: el pie solo existe para los puntos de página.
- **Limitación**: el estado vive en memoria del navegador. Un televisor con su
  propio navegador no ve lo que el personal mueve en otro equipo hasta que haya
  backend; la fuente de datos es lo único que cambiaría.

# Agenda de cirujanos

Configuración independiente (menú hamburguesa → Cirugía → Configuración →
Agenda de cirujanos, ruta `/cirugia/configuracion/agenda-cirujanos`) que
define cuándo está disponible cada cirujano para que Programación de cirugía
solo le asigne cirugías dentro de esa disponibilidad. Código en
`@/Components/AgendaCirujanos/` y lógica en `@/hooks/AgendaCirujanos/`. Spec:
`docs/superpowers/specs/2026-10-14-agenda-cirujanos-design.md`.

- **Una sola ruta**: sin parámetro muestra el listado; `?cirujano=<idMedico>`
  abre el editor de ese cirujano (la página va envuelta en `Suspense` por
  `useSearchParams`). El `idMedico` es el del `MEDICOS_CATALOGO`.
- **Lógica pura y tests**: toda la regla (intervalos, disponibilidad efectiva =
  horario base + aperturas − bloqueos, conflictos, validaciones, estado de
  agenda) vive en módulos sin React ni `new Date()` y se prueba con
  `node --test` (`npm test`). Tipada con JSDoc + `// @ts-check`; el repo no
  tiene TypeScript, así que se verifica con
  `npx -y -p typescript tsc --allowJs --noEmit --strict --target es2022 --module esnext --moduleResolution bundler --skipLibCheck --lib es2022,dom $(ls src/hooks/AgendaCirujanos/*.js | grep -v useAgendaEditor)`.
- **Solo advierte**: un cambio de horario o una excepción que deje cirugías
  `programada`/`urgencia` (desde hoy) fuera de agenda muestra `ImpactoModal`
  con la lista y el motivo. Nunca cancela ni reprograma nada. El horario se
  guarda con botón; las excepciones al instante.
- **Datos**: `agendaCirujanosService.js` es la única puerta de la UI (todo
  `async`, store en memoria que se reemplaza, nunca se muta). Para conectar la
  API real basta reimplementar ese archivo. Los datos de ejemplo
  (`mockAgendaCirujanos.js`) se calculan relativos a `hoy`.
- **Sede**: `SEDES_CATALOGO` (Topbar) usa `'01'` = Norte y
  `mockCirugiaData.SEDES` usa `'02'` = Norte. El servicio resuelve la sede por
  **nombre**, en un solo lugar; no compares ids de sede entre ambos catálogos.
- **Vínculo con cirugías**: por nombre (`cirugia.cirujano === medico.nombre`),
  porque las cirugías no guardan id del cirujano. Con backend debe pasar a id.
- **Roles**: `permisos.js` aísla la regla (Programación edita a todos; un
  cirujano, solo a sí mismo). Hoy no hay identidad de usuario en la sesión:
  `USUARIO_ACTUAL` es un mock (`rol: 'programacion'`), sin UI para cambiarlo.
- **Estilos**: no declara su propio `:root`; `AgendaCirujanos.jsx` importa
  `ProgramacionSalaCirugias.css` y `shared/shared.css` (tokens, shell, toast,
  modales, `.filter-bar`) como las demás rutas de `/cirugia`, y solo agrega
  tokens `--ac-*` derivados (rayado, líneas de la grilla, bloqueos). Las reglas
  que repiten 2+ componentes van en `AgendaCirujanos/shared/shared.css`,
  importado una vez desde `page.jsx`.
- **`ToggleSwitch`** es ahora app-wide (`@/Components/ToggleSwitch/ToggleSwitch`);
  antes era local a Historia Clínica.
- **Límites conocidos**: la confirmación de "salir sin guardar" cubre el botón
  "volver" y `beforeunload`, pero no la navegación por el menú lateral o el
  breadcrumb (no hay precedente en el repo). Una urgencia fuera de 07:00–19:00
  siempre cuenta como fuera de agenda (la jornada configurable llega a las
  19:00). Las aperturas extra cuentan aunque el día caiga fuera de la vigencia.
- **Límites conocidos (revisión final)**: el botón Atrás del navegador
  (popstate de `?cirujano=` al listado) descarta el borrador sin confirmar,
  igual que el menú lateral y el breadcrumb. Desde un deep link `?cirujano=`
  se puede editar un cirujano de otra sede: `puedeEditarAgenda` ignora la sede
  (todavía no hay sede de usuario). En `agendaCirujanosService`, si la sede del
  cirujano no se resuelve por nombre en `mockCirugiaData.SEDES` (p. ej. "SEDE
  CENTRO" vs "Sede Central"), `listarCirugiasDeCirujano` devuelve `[]` (sin
  conflictos) y solo lee cirugías de la sede del catálogo del cirujano; con
  backend hay que unificar los ids de sede, fallar en vez de devolver `[]` y
  traer las cirugías de todas las sedes.
- **Fuera de alcance (pendiente)**: bloquear en el wizard de programación a un
  cirujano sin agenda vigente (salvo urgencias) y sombrear las zonas fuera de
  agenda en la vista "Médicos" de Programación.


# Sidebar

El sidebar entra **colapsado** (riel de íconos) en todo módulo; solo Inicio
(y Configuración) lo abren expandido. Le ahorra al usuario el click manual en
el chevron y deja el ancho para la tabla. Se resuelve en el `useEffect` del
componente raíz de cada ruta:

```jsx
useEffect(() => {
  const cleanup = initShellChrome({ startCollapsed: true });
  return cleanup;
}, []);
```

- **Toda ruta nueva** monta `initShellChrome({ startCollapsed: true })`; con
  `false` el sidebar entra expandido y solo se auto-colapsa por debajo de
  1024px (`SIDEBAR_AUTO_BREAKPOINT`). Está en `@/hooks/Shell/legacy-shell-chrome`.
- Sigue siendo un override suave: si el usuario lo expande a mano, esa
  elección manda hasta recargar la página.
- **Autorizaciones** (`/gestion-autorizaciones`) entra colapsado como el
  resto. Su ítem del sidebar se llama solo "Autorizaciones" (el título de la
  página y de la topbar siguen siendo "Gestor de autorizaciones"/"Gestión de
  autorizaciones") y va justo después de Finanzas.
- **Utilitarios** está oculto del sidebar (la ruta `/utilitarios` y su
  componente siguen existiendo, solo se quitó el ítem).

# Contabilidad → Documentos por pagar

Grupo "Contabilidad" (bajo Contable, en Sidebar y Home) con el subgrupo
"Documentos por pagar" y 5 rutas `/contabilidad/documentos-por-pagar/<slug>`.
La lista de secciones vive en `@/hooks/DocumentosPorPagar/secciones.js` (una
sola fuente para Sidebar, Home y rutas). Todas las rutas montan
`@/Components/DocumentosPorPagar/DocumentosPorPagar` con `slug`; solo
**Catálogo** (`catalogo`) e **Implementación** (`implementacion`) tienen contenido,
las otras 4 son cascarón.

- **Implementación**: el mismo `CatalogoDocumentos` con `vacio` (sin las facturas de
  ejemplo). Con el catálogo sin ninguna factura, `DocumentosTable` muestra el
  `estadoVacio` que le pasa la página ("Aún no hay facturas por pagar" + Importar /
  Nueva factura) en vez de "No hay facturas que coincidan con los filtros".

- **Catálogo**: maestro-detalle. Lista de facturas (`DocumentosTable`) con
  una sola fila de filtros (búsqueda, chips de estado, popover "Filtros"); al
  seleccionar una fila, el detalle (`DocumentoDetalle`) muestra pestañas
  Ítems / Comprobantes de egreso / Egreso de caja menor y la franja de totales.
  El detalle de abajo (modo Dividida) es **solo lectura**: los ítems se agregan,
  editan y eliminan en el modal de detalle (`DocumentoDetalleModal`), que abre el
  ojo "Ver detalle" en los **dos** modos, y también "Agregar ítem" del menú "⋯" de
  un borrador. Crear un documento abre ese modal en los dos modos. (Antes, en
  Dividida no había forma de agregarle ítems a un borrador: no reintroducirlo.)
- **Cambios del modal de detalle = pendientes hasta "Guardar"**: ítems y encabezado
  editados ahí van al borrador del modal; el aviso termina en "Guarda la factura
  para conservarlo." y el encabezado muestra el badge "Cambios sin guardar". Los
  mismos cambios desde el menú de la fila (sin modal abierto) se guardan al instante.
  (Se probó guardar todo al instante y quitar "Guardar"; se revirtió a pedido: el
  botón guarda la cabecera. No volver a quitarlo.)
- **Modal de ítem** (`ItemDocumentoModal`): título "Agregar ítem"/"Editar ítem";
  tercero en un solo campo con selector, como en Nuevo documento. Con cambios, X/
  Cancelar/Escape piden confirmar (`DescartarDocumentoModal`); el clic fuera no cierra.
  El **tercero va primero** (de él salen los % del riel) y, ya elegido, se muestra como
  dato con "Cambiar" y los datos tributarios plegados; los códigos de solo lectura se
  muestran con su significado (`etiquetaNaturaleza`/`etiquetaContribuyente`…). El riel
  muestra Tarifa/Valor con signo (+/−), "%"/"$" dentro de Sobretasa/Descuento, el aviso
  de autorretenedor junto a Retefuente (deshabilitada) y el desglose Subtotal −
  Deducciones (`resumenValores`) antes del total. **"Agregar y crear otro"** (solo al
  agregar) guarda y vuelve a montar el modal con `itemSiguiente`: conserva sede, centro
  de costo, importación y tercero. Alto según el contenido (`.ai-modal-item`).
- **Sin duplicados**: Nuevo/Editar documento rechazan tercero + N° documento ya
  existentes (`documentoDuplicado`, con tests). La clave (`claveDocumento`) es la
  misma que usa Importar.
- **Orden del wizard Nueva/Editar factura**: paso 1 **Proveedor** (tercero, tipo y
  N° de documento, fechas del documento y anticipos), paso 2 **Contabilización** (sede,
  centro de costo, fecha, concepto, cuenta, observaciones). Va primero lo que se lee de
  la factura en la mano, y el duplicado se avisa en cuanto se escribe el N° (sin esperar
  a "Continuar"). Antes era al revés y el duplicado salía al final: no reintroducirlo.
  El paso 1 va en tres grupos con subtítulo (**Tercero**, **Documento del proveedor** a dos columnas,
  **Pago**). Los datos tributarios del tercero van plegados y con su significado (`etiquetaContribuyente`…).
  Anticipos es una franja que dice cuánto tiene disponible el tercero con "Aplicar anticipos" (o
  "Anticipos aplicados: X · Cambiar"), no un campo de dinero con lupa. "Pago electrónico" es un
  `ToggleSwitch` en Pago (estaba como casilla junto al N° de documento).
  El paso 2 arranca con un **resumen del paso 1** (tercero en su línea; documento, vence y anticipos;
  "Editar" vuelve al paso 1) y sigue en tres grupos: **Imputación** (sede, centro de costo), **Registro
  contable** ("Fecha contable", no "Fecha"; concepto; cuenta) e **Información adicional** (referencia,
  inicio depreciación, observaciones de 2 líneas, todos "(opcional)" vía `Campo opcional`), **plegada**
  para que el paso quepa sin scroll; se abre sola si alguno ya tiene valor (al editar) o Inicio depreciación
  tiene error. "Fecha contable" va sin texto de ayuda (se quitó para ganar alto). Los selectores con lupa
  (tercero, centro de costo) llevan el mismo ámbar de obligatorio vacío que `FormSelect`
  (`data-required-empty`).
- **Selección múltiple** (`seleccion.js`, con tests; mismo patrón que Comprobantes de
  egreso, cuya lógica de casillas reusa): casillas por fila y de página, Set que se
  conserva al paginar/filtrar, barra al pie con cantidad, valor total, "Imprimir (n)"
  (contabilizados con ítems, hoja imprimible directa) y "Contabilizar (n)" (borradores
  con ítems, con la misma confirmación que uno solo, que avisa cuántos se omiten).
  Como la selección sobrevive a filtros y páginas, la barra dice cuántas marcadas
  "no están a la vista" (`fueraDeVista`) y la confirmación de lote lista cada
  factura (número, tercero, total): no quitar ninguno de los dos avisos.
- **Búsqueda** (`filtros.js`, con tests): "Buscar por" arranca en **Número** (lo más
  habitual, a pedido); las opciones (Número, N° documento, Tercero = id o razón social,
  Sede, Concepto) acotan la búsqueda a ese campo (`textoDelCampo`), y **Todos los
  campos** va al final de la lista. (Se probó arrancar en Todos los campos y se volvió a
  Número a pedido.)
- **Vencidas y orden**: interruptor "Solo vencidas (n)" dentro del popover "Filtros"
  (`filtros.vencidos`, cuenta en el badge del botón). Fue un chip en la barra; se movió
  al popover a pedido. Ni una anulada ni una **pagada** (anticipos + pagos cubren el
  total) están vencidas, y la lista no les muestra "Vencida hace…". Los encabezados Vence y Total
  ordenan (`ordenarDocumentos`/`siguienteOrden`): Vence arranca por la más próxima,
  Total por la más grande; 2.º clic invierte, 3.º vuelve al orden del catálogo.
- **Términos**: la entidad se llama **factura** en toda la pantalla (botón "Nueva
  factura", toasts, modales, estados en femenino: Contabilizada/Anulada), aunque su
  tipo sea "Cuenta Cobro". "Documento" queda solo para el soporte del proveedor
  (campos "Tipo de documento", "N° de documento", "Fecha del documento") y para el
  grupo del menú "Documentos por pagar", que también tiene nómina y doc. equivalente.
  Los nombres de código (`DocumentosTable`, `documento`…) no se renombraron.
  "ítem" para las líneas (no "detalle"). Etiquetas completas, sin abreviaturas del
  sistema anterior ("Egreso contable", "Autorretenedor", "Categoría reteica",
  "Número inicial"…); en Agregar ítem se quitó "Redondeo 1.000" (fijo, no calculaba nada).
  El total de un ítem es **"Total a pagar"** (tabla, panel, modal de ítem y hoja
  imprimible), nunca "Total neto": para contabilidad "neto" es la base sin impuestos.
- **Saldo** (`estadoPago.js`, con tests): saldo = total − anticipos aplicados − pagos
  (comprobantes de egreso + caja menor); la columna Pago y "vencida" salen de ahí. La
  franja de totales del detalle se lee como fórmula en una fila: Neto + IVA − Retenciones
  (retefuente, reteica, reteiva y sobretasa en una cifra, desglose en tooltip; `retencionesDe`)
  − Descuento = Total − Anticipos aplicados − Pagado = Saldo por pagar (sin la parte del pago
  en anuladas). Signo solo si la cifra no es cero; los ceros, atenuados.
- **Modal de detalle** (`DocumentoDetalleModal`, borrador): el botón principal
  del pie es siempre **Contabilizar** (con cambios pendientes dice **"Guardar y contabilizar"**: contabiliza
  lo que se ve) y **Guardar** es `secondary-accent` (a pedido; antes Guardar era el principal con cambios).
  "Cambios sin guardar" va junto a ellos en el pie (no junto a la X); "Agregar ítem" no va en la banda (solo "Editar
  encabezado"): vive con la lista, debajo de la última fila y en el estado vacío. "Editar encabezado" (no "Editar"). La banda
  muestra Tercero con su Id y **Vence** (aviso rojo y vencimiento relativo, como la lista; los
  dos modos, vía `hoy`). La banda es una fila de **datos** (`.dpp-detalle-datos`, envuelven entre
  sí) + **acciones** (`.dpp-detalle-banda-accion`, fijas arriba a la derecha): un texto largo nunca
  baja las acciones. Tercero y concepto van en una línea con tope de 400px y "…" (`.dpp-detalle-corte`,
  completo en el `title`); el Id del tercero no se corta. Observaciones es un dato más de la fila
  (no una línea propia): llena lo que quede de su línea, en una línea con "…". Tabla de ítems: Gasto (con el detalle solo si difiere del gasto; "Sin impuestos" en vez de "—"),
  Centro de costo e "Impuestos y deducciones" (+ IVA / − deducciones). Cada fila se
  **despliega** (clic, chevron o Enter/Espacio; varias a la vez; con un solo ítem arranca abierta) con
  lo que la fila no muestra: impuestos y deducciones que no son cero (o "Sin impuestos ni deducciones")
  y datos contables. **Configuración de vista** (ícono a la derecha de las pestañas, solo en Ítems y
  con ítems; `VistaModoMenu` con `opciones`/`titulo`): "Filas desplegables" (default) o "Riel derecho"
  (panel con el ítem elegido, mismo contenido `DesgloseItem`), recordada entre visitas
  (`useVistaItems` en `vistaPrefs.js`). El riel ya no repite neto, impuestos ni total: están en la fila.
  **Sin ítems** (borrador, modal): el estado vacío dice qué hacer ("Agrega los ítems de la factura",
  nombra al tercero del que salen los %) y su "Agregar ítem" es primary, y la franja de totales no se muestra (todo sería 0,00). En modo Dividida
  el vacío solo describe. En un borrador, las pestañas de pagos van sin conteo y las pestañas Comprobantes de egreso y Egreso de caja menor van
  deshabilitadas ("Disponible al contabilizar").
- **Sede del ítem**: `construirItem` la guarda (`idSede`) y se ve en "Datos
  contables"; los ítems sin ella usan la sede de la factura.
- **Cálculo de impuestos por porcentaje** (`calculos.js`, con tests): IVA,
  retefuente, reteica y sobretasa sobre el valor neto; **reteiva sobre el IVA**;
  descuento en pesos; retefuente = 0 si el ítem es autorretenedor; total =
  neto + IVA − descuento − retenciones − sobretasa. Redondeo a centavos por
  concepto. La sobretasa se trata como retención (resta): confirmar con
  contabilidad.
- **Estados** (`estados.js`, con tests): borrador, contabilizado, anulado ("pagado"
  no es un estado: es la columna Pago, `estadoPago.js`). Solo `borrador` es editable.
  Salidas: un **borrador se elimina** (`EliminarDocumentoModal`, sale del catálogo y de
  la selección); una **contabilizada se anula** con motivo obligatorio
  (`AnularDocumentoModal`, guarda `anulacion: { motivo, fecha }`, queda en la lista
  atenuada y el detalle muestra la franja con el motivo), **solo si no tiene pagos**
  (comprobantes de egreso o caja menor: el ítem "Anular (tiene pagos)" sale
  deshabilitado). Anular libera sus anticipos (`sincronizarAplicacionesDocumentos`
  ignora las anuladas). En el pie del modal de detalle, Eliminar/Anular van a la
  izquierda (`.dpp-footer-izq`). Comprobantes de egreso lee el mismo
  almacén (ver "Conexión con Comprobantes de egreso"): una factura anulada deja de ofrecerse para pagar.
- **Imprimir va directo** al diálogo del sistema, sin ventana propia: "Imprimir" del menú "⋯" o del detalle
  imprime esa factura; el lote es "Imprimir (n)" de la selección múltiple. Se quitó la ventana "Impresión" con
  rango por número inicial/final, "Último impreso" (se perdía al recargar) y "Enviar por email" (no hacía nada):
  aquí se imprime factura por factura, no por consecutivo (decisión del usuario). No reintroducir el rango.
- **Enviar por correo** (contabilizadas con ítems: menú "⋯", pie del detalle y "Enviar por correo (n)" de la
  selección, todas en **un solo correo**): `EnviarCorreoModal` + `envioCorreo.js` (con tests). Aquí no va al tercero
  (la factura la mandó él): manda el registro contable a alguien interno. Para = contactos internos con un clic
  (`CONTACTOS_INTERNOS`, Tesorería/Auditoría, mock) + "Otros correos" escritos (chips, Enter/coma, validados);
  asunto propuesto editable, mensaje opcional y el PDF como dato. Con cambios, X/Cancelar/Escape piden confirmar.
  El envío es **simulado** (`simularLatencia`) y **no se registra** en la factura (decisión del usuario: solo el
  aviso). Con backend, `enviarFacturasPorCorreo` pasa a generar el PDF en el servidor y mandar el correo. Nunca como
  casilla dentro de Imprimir (se quitó por no hacer nada).
- **Exportar**: el botón se quitó del encabezado del Catálogo (a pedido). La
  lógica sigue en `exportar.js` (con tests) por si vuelve: CSV de los documentos
  filtrados, todas las páginas y columnas, UTF-8 con BOM, coma y todo entre comillas.
- **Importar** (`ImportarDocumentosModal` + `importar.js` + `leerXlsx.js`, con tests):
  la plantilla de Excel (`.xlsx`, ya no CSV) con dos hojas: **Encabezado** (una
  fila por documento, campos de Nuevo documento) y **Detalle** (una fila por ítem,
  campos de Agregar ítem), unidas por Id tercero + N° documento. Se arma con las
  mismas funciones que los formularios (`aplicarTercero`/`construirDocumento`,
  `itemInicial`/`construirItem`) y entra como **borrador**. Columnas por nombre
  en cualquier orden; fechas como fecha de Excel o `DD/MM/AAAA`; % de
  IVA/retenciones vacíos = los del tercero del ítem; si vienen, deben ser del
  catálogo. Errores con hoja y fila ("Detalle, fila 6: …"). Vista previa antes de
  confirmar: un documento que ya existe (mismo tercero y N° documento) o con algún
  error **se omite**; nunca se pisa el catálogo. La tabla va en orden de revisión
  (`ordenarParaRevision`: con errores, ya existen, se importan; estable dentro de cada grupo;
  los borradores se numeran igual en el orden del archivo) y la tarjeta "se importan" muestra
  el valor total que entra (`totalAImportar`). Antes los problemas quedaban al fondo del scroll.
  Las 3 tarjetas del resumen son **filtros** de la tabla (botones con `aria-pressed`; 2.º clic o
  "Ver todas" vuelve a todas; sin filas, deshabilitadas; elegir otro archivo lo limpia). Filtrar
  solo cambia lo que se ve: el botón sigue importando todas las "nuevo". Solo las excepciones
  llevan badge en la columna Resultado ("Ya existe", "Con errores"): se quitó "Se importa" de
  cada fila normal, tapaba a las que hay que revisar. No reintroducirlo. Las facturas que se
  importan se **despliegan** (clic, chevron o Enter/Espacio; varias a la vez) con sus ítems
  calculados (la tabla ancha de `ItemsTable`, con encabezado no sticky para no tapar el de la
  tabla principal) y una nota de qué % venían vacíos y se tomaron del tercero
  (`pctsDelTercero`, con tests): es lo único de los impuestos que la persona no escribió.
  Con errores, **"Descargar errores"** (junto a "Elegir otro archivo") baja un CSV con un error
  por fila: Hoja, Fila, Id tercero, N° documento, Tercero y Error (`erroresACsv`, con tests;
  mismo formato que exportar.js, ordenado por hoja y fila). Es CSV y no .xlsx porque no hay
  librería para escribir Excel (no agregarla para esto). Los que ya existen no van: no se corrigen.
  La columna **Fila** (junto al chevron) es la fila del Excel de cada factura (`fila: { hoja, n }`,
  con tests): la de Encabezado; un ítem sin factura sale de su 1.ª fila de Detalle y lo nombra.
  Importar es asíncrono (`importarDocumentos` en `documentosService.js`, vía `simularLatencia`;
  con backend, un POST con el lote): el botón pasa a "Importando N facturas…" (`loading`) y
  mientras tanto no se cierra (X, Cancelar, Escape, clic fuera) ni se cambia de archivo. Si
  falla, aviso arriba de las tarjetas y el modal queda igual para reintentar. Con una vista
  previa cargada, cerrar (X, Cancelar, Escape, clic fuera) pide confirmar con
  `DescartarDocumentoModal` ("¿Cerrar sin importar?", "Seguir revisando" / "Sí, cerrar" con X:
  props `seguirLabel`/`descartarLabel`/`descartarIcon`); sin archivo, o si no se pudo leer,
  cierra directo. En el paso 1, **la plantilla va primero pero como enlace** ("¿Primera vez?
  Descarga la plantilla de Excel", `.imd-plantilla`, sin caja ni botón) y **"Seleccionar archivo"
  es el único primary**, dentro de la zona para soltar: con la plantilla como botón outline (el
  único azul de la ventana) parecía la acción principal, y se baja una vez mientras que importar
  se repite. No volver a darle botón. La ayuda es una línea; cómo se llena la plantilla va
  plegado (`<details>` "¿Cómo se llena la plantilla?"). El botón "Importar N
  facturas" solo aparece con vista previa (sin archivo o ilegible, el pie es solo Cancelar); con
  vista previa y 0 importables se muestra deshabilitado, porque ahí el 0 informa.
  - **`leerXlsx.js`**: lector propio sin dependencias (ZIP con
    `DecompressionStream('deflate-raw')` + XML por regex); solo valores, no estilos.
    No agregar una librería de Excel para esto.
  - **Plantilla**: archivo estático `public/plantillas/plantilla-documentos-por-pagar.xlsx`,
    generado por `scripts/plantilla-documentos-por-pagar.mjs` desde
    `COLUMNAS_ENCABEZADO`/`COLUMNAS_DETALLE` (`npm i --no-save exceljs` y correrlo).
    Si cambian las columnas, regenerarla: `leerXlsx.test.mjs` falla si no coinciden.
    La Sede del ítem no está en la plantilla: se importa con la sede de la factura.
- **Importar reporte DIAN** (solo en **Implementación**; `importarDian.js`, con tests): el modal Importar
  de esa ruta (`formatos={['plantilla','dian']}`) reconoce el reporte de documentos que se descarga del
  portal de la DIAN por sus columnas (`esReporteDian`) y lo traduce al mismo shape de documento que la
  plantilla. Solo entran las **facturas electrónicas recibidas**; las notas crédito se muestran (4.ª
  tarjeta) y nunca se importan (el reporte no dice a qué factura afectan); lo emitido y los eventos solo
  se cuentan. Ítems calculados de los totales: **gravado 19 %** (base = IVA ÷ 0,19) + **no gravado** (el
  resto, con el INC). La DIAN redondea el IVA (a veces por línea): con IVA y sin INC, un residuo de hasta
  1 peso (`TOLERANCIA_BASE`) se toma como redondeo y la factura queda 100 % gravada (base = Total − IVA);
  un residuo negativo mayor es error, y si el IVA recalculado difiere del de la DIAN la fila lleva una
  nota (neto + IVA puede diferir del total por esos centavos; si había INC y no cupo como ítem, la nota lo dice). Una factura al 5 % queda con
  la base gravada mal repartida (aceptado). Retenciones del tercero. Sede, centro de costo, concepto,
  cuenta y gasto: `predeterminadosTercero.js` (mock por NIT) o el lote (`ValoresLoteDian`, obligatorio si
  alguna factura lo necesita). Fecha contable = fecha de emisión; vence = contado (Forma de Pago 1) o +
  plazo del tercero (2). Duplicado por **CUFE** (se guarda como `cufe`, con `origen: 'dian'`, sin
  mostrarse) o tercero + N° documento (prefijo + folio), también repetido dentro del mismo archivo. Un NIT que no existe **crea un tercero mínimo**
  al confirmar (`tercerosStore.js`, en `sessionStorage`; `buscarTercero`/`tercerosSelector()` lo ven) con datos
  tributarios por defecto (retenciones en 0). `leerXlsx.js` acepta XML con prefijo (`<x:row>`), como lo
  exporta la DIAN. Spec: `docs/superpowers/specs/2026-12-23-importar-reporte-dian-design.md`.
- **Topbar**: `pickers={false}` — Sede/Área funcional son del módulo asistencial.
- **Conexión con Comprobantes de egreso** (ida y vuelta; spec
  `docs/superpowers/specs/2026-12-28-facturas-comprobantes-conexion-design.md`):
  - Las facturas viven en `facturasStore.js` y los comprobantes en `comprobantesStore.js`, almacenes en
    `sessionStorage` hechos con `@/hooks/SessionStore/crearSessionStore.js` (igual que anticipos y terceros
    creados): se conservan al cambiar de ruta y con F5, se pierden al cerrar la pestaña. No volver a
    guardarlos en `useState` de la pantalla.
  - Las de Implementación llevan `pantalla: 'implementacion'` y no se ven en el Catálogo, pero sí se pagan.
    Numeración única; duplicados (tercero + N° documento, CUFE) solo dentro de cada pantalla.
  - **Los pagos se derivan** de los comprobantes contabilizados (`@/hooks/ContabilidadPagos/pagosFacturas.js`,
    con tests) y nunca se escriben en la factura (`sinPagosDerivados` al guardar). La UI lee siempre
    `useFacturasConPagos()`, nunca `DOCUMENTOS` ni `useFacturas()` a secas. Un comprobante en borrador no
    paga; el **ajuste no baja el saldo** hasta que contabilidad valide la fórmula.
- **Datos**: `mockCatalogo.js` (semilla de `facturasStore`). "Hoy" se fija una vez al montar
  (`hoyISO`) para "Solo del día" y vencidos; `filtros.js` no usa `Date`. Las facturas de ejemplo
  tienen las **fechas relativas a hoy** (`crearDocumentos(hoy)`, con tests): siempre hay vencidas, una que vence
  hoy, mañana o en pocos días, una del día y una del año anterior, y cada una vence con el plazo de su tercero.
 
  `DOCUMENTOS` (= `crearDocumentos(hoyISO())`) es la semilla del almacén. Los tests que comparan fechas usan `crearDocumentos(HOY)` con un HOY fijo, nunca `DOCUMENTOS`. Antes eran
  fechas fijas de dic. 2026 y con el tiempo todas salían vencidas: no volver a escribir fechas a mano.
- **Vencimiento sugerido** (Nueva factura, paso 1): fecha del documento + **plazo de crédito del tercero**
  (`plazoDias` en `TERCEROS`, mock en `PLAZO_POR_TERCERO`, `PLAZO_DEFECTO` = 30; 0 = de contado). Se llena solo
  al elegir el tercero y sigue a la fecha del documento hasta que el usuario elige otra fecha (`venceManual`); la
  ayuda dice de dónde sale y, si difiere, ofrece "Usar la sugerida". Al editar se respeta el vencimiento guardado.
  Importar no lo sugiere: "Fecha vence" sigue siendo obligatoria en la plantilla.


# Contable → Facturación → Facturas de venta

`/contabilidad/facturacion/facturas-de-venta` (`@/Components/FacturasVenta/`, lógica en
`@/hooks/FacturasVenta/`, con tests). Reemplaza el visor de facturas y notas del sistema anterior.

- **Solo consulta**: aquí no se crean facturas (decisión del usuario). Facturas, notas crédito y
  notas débito van en la **misma lista**. Las acciones del visor anterior (General, Contabilidad,
  Procesos, Exportación, Imprimir, Campañas) quedaron para después, a pedido.
- **Vista**: Lista por defecto (detalle en modal; a pedido) o Dividida (lista arriba, detalle abajo). Columnas
  poco usadas del visor anterior, ocultas y activables en "Configuración de vista".
- **Lista**: "Sin radicar" en ámbar con su antigüedad mientras haya saldo; bajo el saldo, por qué no es el
  total (`motivoSaldo`: pagada, abono, anulada con nota…); al pie, valor total y saldo por cobrar de lo
  filtrado. Fecha, Total y Saldo ordenan (`orden.js`; las notas, al final por saldo). Los filtros del
  popover aplicados se ven bajo la barra, cada uno con su X (`filtrosActivos`).
- **Detalle**: el estado de la DIAN va junto al título de la ventana (en Dividida, sin título, va en la
  banda con el número; prop `conTitulo`). El CUFE no se muestra: "Copiar CUFE" junto a ese estado. "Sin radicar · hace N días"
  en ámbar mientras haya saldo. Factura ↔ nota se enlazan (`onAbrir`). La ventana recorre la lista filtrada
  con Anterior/Siguiente (`vecinos`). La columna IVA solo sale si algún ítem tiene, y la remisión se
  muestra una vez en la banda si es la misma en todos los ítems (`remisionUnica`); si no, por ítem.
- **Menú "⋯"**: las 6 primeras opciones del menú del visor anterior (Factura, Detalle, Estado, Factura
  electrónica = "EFactura", Marcar, Impuestos) + Copiar CUFE. Solo Detalle y Copiar CUFE hacen algo; las
  demás van deshabilitadas hasta que el usuario defina qué hacen.
- **Saldo** (`calculos.js`): total ± notas − pagos. Una nota no tiene saldo ni radicación propios; en la
  suma del pie, la nota crédito resta. Neto + IVA − retenciones = Total: **por validar con contabilidad**.
- **DIAN**: validado = tiene CUFE (CUDE en las notas); sin él, "Sin enviar".
- **Datos**: `mockFacturasVenta.js`, con fechas relativas a hoy.

# Contabilidad → Comprobantes de egreso

`/contabilidad/comprobantes-de-egreso/pagos-cuentas-por-pagar` (`PagosCuentasPorPagar`).
Sigue los mismos criterios que Documentos por pagar. Estas decisiones salieron de una
auditoría heurística (2026-12-21); no revertirlas:

- **Imprimir no contabiliza.** Antes, imprimir pasaba a contabilizados todos los activos
  del rango, también al **cancelar** la impresión (`afterprint` no distingue una cosa de la
  otra) y aunque no tuvieran ítems. Ahora solo se imprimen comprobantes contabilizados y
  contabilizar es siempre explícito
  (`ConfirmarContabilizarModal`). "Imprimir" del menú va directo al diálogo del sistema (sin ventana de rango, igual que
  Documentos por pagar); el lote es "Exportar PDF" de lo marcado. **Enviar por correo** (contabilizados, menú y pie del
  detalle) va al correo del tercero como soporte del pago: **deshabilitado** hasta que haya backend (PDF en el
  servidor, correo del tercero en su ficha, registro de envíos con fecha, destinatario y estado). Diseño previsto:
  modal con Para (correo del tercero, editable), CC, asunto propuesto, mensaje opcional y el PDF adjunto; en lote,
  "Enviar por correo (n)" desde la selección, cada uno a su tercero, avisando los que no tienen correo.
- **Menú "⋯" de la fila = pie del modal de detalle**: un borrador muestra Editar y
  Contabilizar ("Contabilizar (sin ítems)", deshabilitado, si está vacío); uno
  contabilizado, solo Imprimir. En el pie, **Contabilizar** es el principal (con cambios
  pendientes dice **"Guardar y contabilizar"**) y **Guardar** es `secondary-accent`, como en el modal
  de detalle de una factura (a pedido). Vale también para el modal de detalle de Anticipos.
- **Modal de detalle** (`ComprobanteDetalle`; lógica en `detalleComprobante.js`, con tests): sirve para revisar el
  pago antes de contabilizarlo. La banda muestra Tercero, Concepto, Fecha, **Cuenta de desembolso, Tipo de operación**
  y, según el tipo, Cheque, **Cuenta destino** o Apertura de caja ("Sin registrar" en ámbar si falta). En la banda solo
  va "Editar encabezado"; **"Agregar documentos" y "Agregar liquidación" van con la lista** (debajo de la última fila), y
  "Agregar documentos" es primary solo con el comprobante vacío. "Cambios sin guardar" va en el pie, junto a Guardar.
  Cada fila dice qué se paga: documento del proveedor, concepto y vencimiento de la factura, y **"Queda por pagar"** con
  "Pago total"/"Abono", o "Supera el saldo" en rojo (el mismo caso que `problemasDePago` bloquea). El saldo de un
  borrador es el vigente de la factura; el de uno contabilizado, el que tenía antes de ese pago. El ajuste no lo baja.
  Cada documento por pagar se **despliega** (clic, chevron o Enter/Espacio; varios a la vez; en el modal, uno solo
  arranca abierto) con los ítems de su factura (`ItemsDocumento`), o con el detalle guardado (`detalleDocs`) si la
  factura no está en el catálogo. Por eso **no hay pestaña "Detalle documentos por pagar"**: no reintroducirla.
  Al quitar o cambiar un documento, su `detalleDocs` se va con él (`sinDetalleHuerfano`): ya no se podría ver. Las pestañas
  Facturas y Pagos a terceros solo aparecen si tienen datos, y la grilla no repite el nombre de la pestaña como título.
  La columna **Tipo** dice "Liquidación" o "Documento" (nunca LQ/DP, en ninguna ventana; en Aplicar anticipos, "Anticipo"/"Documento", no CE/DP) y **Ajuste** solo aparece si alguna fila lo tiene.
  **Vacío** (borrador, modal): "Agrega los documentos a pagar", nombra al tercero y ofrece las dos acciones; sin
  franja de totales (todo sería 0,00). En la vista dividida el vacío solo describe.
- **Un solo modelo de guardado**: el detalle de abajo (modo Dividida) es solo lectura. El ojo
  "Ver detalle" y "Nuevo comprobante" abren el modal de detalle en los **dos** modos. Antes,
  en Dividida no se podía contabilizar y los ítems se guardaban al instante.
- **Modal de ítem** (`DetalleDocPagarModal`): "Agregar ítem"/"Editar ítem" + "Guardar",
  como en Documentos por pagar. El clic fuera no lo cierra, y con cambios X/Cancelar/Escape
  piden confirmar (`DescartarDocumentoModal`).
- **Términos**: el estado `activo` se muestra **"Borrador"** (la clave no cambió). Las
  etiquetas van completas ("Cuenta por pagar", "Anticipos al proveedor", "N° documento por
  pagar", "Sede", "Tipo de ajuste"…). "Pro. Chq." y "Control CP" siguen abreviados porque
  todavía no se sabe qué significan.
- **Asistente Nuevo comprobante/anticipo** (3 pasos): **General** → **Pago** → **Resumen**.
  General arranca por el **tercero** (grupo "Tercero") y sigue con "Contabilización" (sede,
  dependencia, centro de costo, concepto, fecha, referencia): el tercero fue un paso propio,
  pero con un solo campo obligatorio no lo justificaba (a pedido). El tercero va primero para
  que el aviso de anticipos por aplicar salga antes de elegir cuenta y montos. El Resumen
  muestra todo lo cargado antes de guardar y tiene Observaciones. "Sede" se muestra siempre,
  aunque haya una sola (se probó ocultarla y se volvió a mostrar a pedido). Sin "Hora" (era la
  de apertura del formulario). "Dependencia" arranca vacía (antes "Citas"). El número dice
  "N° provisional" hasta guardar.
- **Pago: el tipo de operación decide los campos** (obligatorio; `aplicarTipoOperacion` limpia
  lo que deja de aplicar). Cheque → N° cheque (obligatorio) y postfechado; Transferencia o
  Consignación → **cuenta destino del tercero**; Efectivo → apertura de caja (antes estaba en
  General). No hay interruptor "Pago electrónico": se deduce (= Transferencia). Los
  comprobantes que no guardaban el tipo lo deducen al editarse (`tipoOperacionDe`).
- **Cuentas de los terceros** (`hooks/ComprobantesEgreso/cuentasTerceros.js`, mock con
  tests): el destino es una cuenta bancaria del tercero, no de la empresa (antes se podía
  pagar de una cuenta a sí misma). La principal se propone por defecto; al cambiar el tercero
  se cambia por la principal del nuevo. PAPELERIA Y SUMINISTROS EL SOL no tiene cuentas a
  propósito: muestra el aviso y no admite transferencia. Con backend, reemplazar ese archivo.
- **Un comprobante paga varios documentos** del mismo tercero (confirmado). En el modal de detalle,
  **"Agregar documentos"** abre el catálogo del tercero con **selección múltiple** (casillas, la
  marca sobrevive a la búsqueda, el pie suma los saldos) y agrega todos de una vez, cada uno por su
  saldo (`agregarDocumentos`, con tests); el que no se pague completo se edita después. **"Agregar
  liquidación"** abre **la misma ventana** con las liquidaciones del tercero (`clase="liquidacion"`, Tipo "Liquidación"; a
  pedido, antes era un formulario donde se digitaba todo). Salen de `mockLiquidaciones.js` (misma forma que una factura +
  `clase: 'LQ'`), su saldo descuenta lo pagado en comprobantes contabilizados (`useLiquidacionesConPagos`) y
  `problemasDePago` también las revisa al contabilizar. Al editar el ítem, solo se cambia el valor pago y el ajuste, como en
  un documento. La lupa del formulario sigue eligiendo uno solo.
  Antes cada documento costaba 5 pasos: no volver a un solo "Agregar ítem". Pendiente: un paso
  "Qué se paga" en el asistente con el mismo catálogo.
- **Al contabilizar se revisa de nuevo cada factura** (`problemasDePago`): si está en borrador, anulada o el
  pago supera su saldo vigente (p. ej. ya se pagó con otro comprobante), `ConfirmarContabilizarModal` la lista
  con el motivo y no deja contabilizar. El ejemplo `C0100086133` queda bloqueado a propósito hasta contabilizar
  la factura `0100075930`. Editar un ítem usa el saldo vigente de la factura, no el que tenía al agregarla.
- **Saldo del documento = el de Documentos por pagar** (`estadoPago`: total − anticipos aplicados −
  pagos con otros comprobantes y caja menor). Antes no restaba lo ya pagado: una factura pagada en
  parte dejaba pagar su total otra vez y "Queda por pagar" salía mal. "Valor pago" no puede pasarlo,
  el modal de ítem muestra "Pagado en otros comprobantes", y una factura sin saldo no se ofrece.
- **Número de ítem = el de la grilla** (`numeroEnGrilla`): la grilla numera seguidas liquidaciones y
  luego documentos; el modal de ítem y el aviso al guardar usan ese número, no el de su lista.
- **Totales**: cada etiqueta dice qué suma ("Pagado a documentos por pagar", "Ajustes a
  documentos por pagar", "Pagado a liquidaciones"). La pestaña Facturas no entra en ningún
  total, y la fórmula de "Total egreso" (`totales.js`) sigue **pendiente de validar con
  contabilidad**.


# Multiagendamiento

Programación recurrente de citas (varias fechas de un mismo servicio en un solo
flujo). **No tiene ruta propia**: es un wizard en modal sobre `/programar-cita`
(`MultiagendamientoModal`). Se entra por el chevron del split button
"Agendar cita" → "Multiagendamiento" (`NuevaCitaDropdown`), que abre el
buscador único de pacientes y luego el wizard; "Agendar cita" sigue siendo la
cita única (decisión de producto: son dos acciones distintas, la recurrencia
no es un modo dentro del wizard de Nueva cita). La consulta de una
programación creada es otro modal en la misma página,
`/programar-cita?programacion=<id>` (ej. `PRG-2026-0001`), y sobrevive a F5
(por eso `src/app/programar-cita/page.jsx` va envuelto en `Suspense`). Código en
`@/Components/Multiagendamiento/` y lógica en `@/hooks/Multiagendamiento/`; el
diseño de pasos y reglas está en el spec (su sección de "ruta propia" quedó
desactualizada por esto).

- **Mismo wizard que Nueva cita**: `@/Components/WizardModal/WizardModal` es la
  versión React del `wizard-modal` de `NuevaCitaFlow`. Usa sus mismas clases
  (riel con grupos y sub-pasos, stepper del grupo activo, "Paso X de N", pie,
  confirmación al descartar) leyendo `NuevaCita/NuevaCitaFlow.css`; su propio
  CSS solo agrega el overlay y el reset de `<button>`. Los grupos del riel
  (`BLOQUES` en `pasos.js`) son los de Nueva cita (Cobertura con 5 sub-pasos,
  Información de cita, Resumen) más Recurrencia y Disponibilidad. Las tablas
  `.mag-table` copian los valores de `.wiz-table-wrap`. Un wizard React nuevo
  usa `WizardModal`, no otro riel armado a mano.
- **Buscador de pacientes para un uso puntual**: `window.openPatientSearchFor(cb)`
  (`legacy-nueva-cita.js`) abre el mismo `.ps-modal` y entrega el paciente
  elegido, o el recién registrado con "Agregar paciente", a `cb` sin abrir el
  wizard de Nueva cita. Sirve para la misma página que ya usa el buscador para
  agendar. Dura una sola apertura; cerrarlo con la X/fondo lo cancela.
  `pacienteDeBuscador.js` traduce el registro del buscador (`eps`, `telefono`,
  sin `id`) al paciente del módulo (`id` derivado del documento).

- **Lógica pura y tests**: recurrencia, disponibilidad, formato, validaciones y
  store viven en módulos sin React ni `new Date()` (`npm test`). Tipados con
  JSDoc + `// @ts-check`; se verifican con
  `npx -y -p typescript tsc --allowJs --noEmit --strict --target es2022 --module esnext --moduleResolution bundler --skipLibCheck --lib es2022,dom src/hooks/Multiagendamiento/fechasISO.js src/hooks/Multiagendamiento/recurrencia.js src/hooks/Multiagendamiento/disponibilidad.js src/hooks/Multiagendamiento/formato.js src/hooks/Multiagendamiento/validaciones.js src/hooks/Multiagendamiento/programacionesStore.js src/hooks/Multiagendamiento/pasos.js src/hooks/Multiagendamiento/pacienteDeBuscador.js src/hooks/ProgramarCita/citasDeProgramaciones.js`.
- **Servicio**: `multiagendamientoService.js` es la única puerta de la UI; para
  conectar un backend real basta reimplementarlo.
- **Servicios por contrato y especialidad**: cada servicio del mock lleva
  `contratoIds` y `especialidadIds`, y `listarServicios(contratoId,
  especialidadId)` filtra por los dos (Fisioterapia solo ve "Terapia física
  integral", Medicina General su consulta de control). Un servicio nuevo
  necesita al menos una especialidad, o no aparece en ningún lado. El wizard
  de Nueva cita aplica la misma idea con su propio catálogo
  (`@/hooks/NuevaCita/serviciosNuevaCita.js`, con tests): un servicio sin
  `soloPara` es consulta de especialista y lo ven todas menos Medicina General
  y Fisioterapia; cambiar de especialidad descarta los servicios elegidos.
- **"Hoy" fijo**: `HOY_DEMO = '2026-12-10'`, para que los escenarios sean
  reproducibles.
- **Store**: `sessionStorage`, con idempotencia por clave (reintentar tras un
  error no duplica citas).
- **Escenarios de demo** (`DemoPanel`, "Escenario de demo"; no es producto):

  | Escenario | Solicitadas · disponibles · conflictos | Resultado |
  |---|---|---|
  | fija-comun | 8 · 8 · 0 | "Programación creada", 8 citas |
  | fija-por-dia | 14 · 7 · 7 | "creada parcialmente", 7 creadas / 7 omitidas |
  | auto-completa | 8 · 8 · 0 (22.DIC.2026 con Dr. Julián Torres) | "Programación creada" |
  | auto-parcial | 9 · 6 · 3 | "creada parcialmente" |
  | sin-disponibilidad | 4 · 0 · 4 | "Ninguna fecha disponible", Continuar deshabilitado |

  Los interruptores del panel simulan error de creación y cambio de
  disponibilidad al confirmar.
- **Selección de paciente: el modal único del proyecto** (`.ps-modal`,
  "Buscar afiliado"), vía `openPatientSearchFor` (ver arriba), no uno propio.
  Los inactivos ya salen deshabilitados en el modal. Había un
  `BuscarPacienteModal` propio: borrado, reintroducirlo es una regresión.
  Tampoco reintroducir la ruta `/programar-cita/multiagendamiento`, ni
  `Asistente`/`WizardShell` (reemplazados por `MultiagendamientoModal`/`WizardModal`).
- **Citas en la agenda**: las citas del store se pintan en la grilla de
  `/programar-cita` (vistas Por médico Día/Semana, Por especialidad y la lista
  de tablet) con un ícono `LuRepeat`. Las traduce
  `@/hooks/ProgramarCita/citasDeProgramaciones.js` (`citasParaGrilla`), el
  **único** lugar que cruza ids entre módulos: `PROFESIONAL_A_GRILLA`
  (`med-ana` → `d1`…). Un profesional nuevo en Multiagendamiento necesita su
  entrada ahí y su médico en `DOCTORS`, o sus citas no se ven. La grilla lee
  el store con `useCitasProgramadas` (`useSyncExternalStore` sobre
  `store.suscribir`/`store.instantanea`). Las fechas de la grilla se pasan con
  `isoDeFecha` (fecha local), nunca con `toISOString` (UTC).
- **Ver en agenda** (resultado y Consultar programación): lleva la grilla a la
  semana y al médico de la primera cita. El detalle de la cita enlaza a su
  programación.
- **Choques**: `multiagendamientoService` suma las citas del store a la agenda
  simulada ("Cita duplicada" si mismo paciente/fecha/servicio, "Profesional
  ocupado" si solapa). `confirmarProgramacion` excluye las citas de la
  programación de su misma clave, para que reintentar siga siendo idempotente.
  El panel de demo tiene "Borrar programaciones creadas" para volver a correr
  los escenarios (repetir uno sin borrar da "Cita duplicada").
- **Frecuencias** (`recurrencia.js`, con tests): **semanal** (cada N semanas,
  1–8, en los días marcados) y **mensual** (cada N meses, 1–12, un día fijo del
  mes, o el último día si el mes es más corto, o el 1.º–4.º/último día de la
  semana; solo horario común). **No hay diaria a propósito** (se probó y se
  quitó): "todos los días hábiles" es semanal lun–vie y "día de por medio" es
  semanal lun-mié-vie, con días fijos que le sirven más al paciente y cuadran
  con la agenda del profesional. Cada frecuencia guarda su propio intervalo
  (`intervaloSemanas`/`intervaloMeses`); `frecuencia` ausente (o desconocida)
  = semanal, así las programaciones guardadas antes siguen leyéndose.
- **Límites conocidos**: sin edición ni cancelación
  masiva de una programación; la deriva de revalidación es simulada;
  `USUARIO_ACTUAL` es un mock; el wizard legacy de Nueva cita sigue siendo
  imperativo y solo comparte con este módulo el diseño (`WizardModal` lee su
  CSS) y el buscador de pacientes. `reutilizada` (re-creación idempotente que
  devuelve la PRG anterior) no se muestra en la UI. El paciente en el riel es
  el mismo encabezado del wizard de Nueva cita (nombre + documento), no
  `PatientBanner`. Las citas de ejemplo de la grilla (`APPOINTMENTS`) y las de
  Nueva cita no tienen fecha real (se repiten cada semana) y no cuentan para
  los choques: una cita de programación puede caer en el mismo hueco de la
  grilla que una de ejemplo del mismo médico, día y hora, y las tarjetas se
  superponen. Las citas en sábado no se ven en la grilla (lunes a viernes;
  "Ver en agenda" las salta). Confirmar una cita de programación solo cambia
  la grilla: el store la sigue mostrando "Programada".



# Festivos (Programar cita)

Los 18 festivos nacionales de Colombia se **calculan** para cualquier año en
`@/hooks/Festivos/festivosColombia.js` (lógica pura con tests y `// @ts-check`):
6 fijos, 7 trasladados al lunes por la Ley Emiliani y 5 que dependen de la
Pascua (Jueves y Viernes Santo, más Ascensión, Corpus Christi y Sagrado Corazón,
trasladados al lunes). Nunca una lista de fechas escrita a mano.

- **API**: `festivosDelAnio(anio)` → `[{ fecha, nombre }]`; `festivoDe('YYYY-MM-DD')`
  → nombre o `null` (si dos caen el mismo lunes, como el 30 jun 2025, los une
  con " · "); `fechasFestivas(desde, hasta)` → fechas sin repetir.
- **Se marcan y se advierten, no se bloquean** (decisión de producto: hay
  servicios que atienden festivos). Solo festivos nacionales, sin cierres por sede.
- **Dónde**: `weekDays`/`generateMonthGrid` (`agendaMockData.js`) traen
  `festivo` en cada día. Minicalendario (fondo ámbar + nombre en `title`/
  `aria-label`, y "Festivo" en la leyenda), grilla y lista de tablet (columna
  tintada + "· Festivo" en el encabezado), aviso ámbar sobre la agenda
  (`.pc-festivo-aviso`, también en "Por especialidad", donde las columnas son
  médicos) y el wizard de Nueva cita (chip del día, aviso y resumen).
  Multiagendamiento toma `AGENDA.festivos` del cálculo (año de `HOY_DEMO` + 2).
- **Domingos** en rojo (`--red`) en el minicalendario, por encargo explícito.
  Un festivo que cae en domingo se ve como festivo.
- Los módulos de `src/hooks` que corren con `node --test` importan
  `festivosColombia.js` por ruta relativa (el alias `@/` no existe fuera de Next).
