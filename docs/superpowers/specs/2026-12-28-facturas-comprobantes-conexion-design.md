# Conexión Facturas por pagar ↔ Comprobantes de egreso

Fecha: 2026-12-28. Estado: diseño aprobado en conversación, pendiente de revisión de esta spec.

## Problema

- Las facturas creadas, editadas, importadas, eliminadas o anuladas viven en `useState` de
  `CatalogoDocumentos`: se pierden al cambiar de ruta. Lo mismo pasa con los comprobantes en
  `PagosCuentasPorPagar`.
- "Agregar documentos" (`SeleccionarDocumentoPagarModal`) y `formularioDesdeFila` leen la constante
  `DOCUMENTOS` del mock: nunca ven una factura creada en la sesión.
- Pagar una factura en un comprobante no cambia nada en Documentos por pagar.

## Resultado esperado

1. Las facturas y los comprobantes se conservan al navegar y al recargar (F5). Se pierden al cerrar
   la pestaña, porque no hay backend.
2. Una factura contabilizada, con saldo y del tercero del comprobante se puede agregar a él.
3. Al contabilizar el comprobante, la factura muestra el pago, baja su saldo y pasa a Parcial o Pagado.

## Almacenes

Mismo patrón que `anticiposStore.js`: `instantanea`, `semilla`, `actualizar`, `suscribir`, espejo en
`sessionStorage`, inmutables y sin React; el hook usa `useSyncExternalStore`.

| Almacén | Archivo | Semilla |
|---|---|---|
| Facturas | `hooks/DocumentosPorPagar/facturasStore.js` + `useFacturas.js` | `DOCUMENTOS` |
| Comprobantes | `hooks/ComprobantesEgreso/comprobantesStore.js` + `useComprobantes.js` | `COMPROBANTES` |

La parte común se extrae a una fábrica, `hooks/SessionStore/crearSessionStore.js`, y `anticiposStore`
pasa a usarla sin cambiar su API ni su clave. Un contenido ilegible en `sessionStorage` cae a la semilla.

- **Lista completa:** el almacén guarda la lista vigente. Reemplaza en las pantallas a `creados`,
  `editados`, `itemsPorDoc` y `eliminados`.
- **Borradores de los modales:** siguen siendo estado local. Solo pasan al almacén al guardar.
- **Pantalla de origen:** una factura creada en Implementación lleva `pantalla: 'implementacion'`; sin
  el campo es del Catálogo. Cada pantalla lista solo las suyas. (`origen` ya existe y significa otra
  cosa: `'dian'`.)
- **Numeración:** única sobre todas las facturas del almacén.
- **Duplicados** (tercero + N° documento, CUFE): se siguen revisando solo contra la lista de la pantalla.
- **Anticipos:** `sincronizarAplicacionesDocumentos` recibe todas las facturas del almacén. Hoy, entrar a
  Implementación sincroniza solo las suyas y suelta las aplicaciones del Catálogo.
- **Terceros:** `tercerosStore` pasa a tener espejo en `sessionStorage`; si no, tras F5 quedarían
  facturas del reporte DIAN con un tercero inexistente.

## De factura a comprobante

- `SeleccionarDocumentoPagarModal`, `documentosPagables*` y `buscarDocumento` reciben las facturas con
  sus pagos (ver abajo), de las dos pantallas. Se quita el valor por defecto `DOCUMENTOS`, para que
  ningún llamador lea el mock por olvido.
- `formularioDesdeFila` toma de la factura vigente el total, los anticipos y lo ya pagado, no los que
  guardó la fila; de la fila conserva lo que la persona escribió (valor pago, ajuste, referencia).

## De comprobante a factura

El pago se **deriva**, nunca se escribe en la factura. Módulo puro
`hooks/ContabilidadPagos/pagosFacturas.js`:

- `pagosDeFactura(numero, comprobantes)`: una fila por comprobante **contabilizado** que la incluya en
  `docsPorPagar`, con la forma que ya usa `PagosTable`: `numero`, `noCheque` ('—' si no hay),
  `idCuenta` = `ctaDesembolso`, `elec` = `pagoElectronico`, `fecha` = `fechaPago`, `total` = suma de `pago`.
- `conPagos(facturas, comprobantes)`: cada factura con sus comprobantes de ejemplo más los derivados.
  Si un número ya está, no se repite.

Catálogo e Implementación muestran `conPagos(...)`. `estadoPago`, "vencida", la columna Pago, la pestaña
y `motivoNoAnulable` funcionan sin cambios, porque leen `comprobantes`. Al guardar una factura no se
persisten los pagos derivados.

**Solo `pago` baja el saldo; `ajuste` no**, hasta que contabilidad valide la fórmula. Una factura de
3.200.000 con pago de 3.000.000 y ajuste de 200.000 queda Parcial, con saldo 200.000.

## Control al contabilizar un comprobante

`problemasDePago(comprobante, facturas)` devuelve `{ numero, motivo }[]` revisando cada fila de
`docsPorPagar` contra la factura vigente:

| Caso | Motivo |
|---|---|
| Factura en borrador | "Está en borrador: contabilízala primero." |
| Factura anulada | "Está anulada." |
| Pago mayor al saldo | "El pago (X) supera el saldo (Y)." |
| No existe en el almacén | Se ignora: varios comprobantes de ejemplo citan facturas que no están |

Con problemas, `ConfirmarContabilizarModal` muestra la lista en lugar de la confirmación y no ofrece
"Sí, contabilizar". El comprobante queda en borrador para corregirlo. La revisión se repite al
confirmar. Los anticipos usan el mismo modal y no cambian.

Consecuencia aceptada: el ejemplo `C0100086133` queda bloqueado hasta contabilizar la factura
`0100075930`, que nace en borrador.

## Pruebas

- **Unitarias (`npm test`):** la fábrica de almacenes (persistencia, JSON corrupto, sin storage), terceros
  persistidos, `pagosDeFactura`/`conPagos` (borrador no cuenta, sin repetidos, pago parcial y total),
  `problemasDePago` (los cuatro casos y dos comprobantes con la misma factura), y `formularioDesdeFila`
  con la factura cambiada. Los tests actuales siguen en verde.
- **En el navegador:** crear factura, agregar ítem y contabilizar; pasar a Comprobantes de egreso con
  enlaces, crear uno del mismo tercero, agregarla y contabilizar; volver y ver el pago y el saldo; F5.
  Repetir con una factura de Implementación y comprobar que no aparece en el Catálogo.

## Fuera de alcance

Anular comprobantes de egreso, mostrar "por aplicar" lo que está en comprobantes en borrador, y pagos de
liquidaciones.

## Documentación

Actualizar en AGENTS.md las secciones de Documentos por pagar y Comprobantes de egreso, incluida la nota
que dice que Comprobantes de egreso lee `DOCUMENTOS` del mock.
