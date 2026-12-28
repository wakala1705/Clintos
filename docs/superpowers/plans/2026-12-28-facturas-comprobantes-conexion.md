# Conexión Facturas por pagar ↔ Comprobantes de egreso: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Los pasos usan casillas.

**Goal:** que las facturas y los comprobantes sobrevivan al cambio de ruta y que pagar en un comprobante se refleje en la factura.

**Architecture:** dos almacenes en `sessionStorage` hechos con una fábrica común (extraída de `anticiposStore`). Los pagos de una factura se derivan de los comprobantes contabilizados y nunca se escriben en ella.

**Tech Stack:** Next 16, React 19 (`useSyncExternalStore`), JS con JSDoc, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-28-facturas-comprobantes-conexion-design.md`

## Global Constraints

- Sin dependencias nuevas. Lógica pura en `src/hooks/<Módulo>/`, sin React; imports relativos en lo que corre con `node --test`.
- La clave `dpp-anticipos` y la API de `crearAnticiposStore(storage, semilla)` no cambian.
- Solo `pago` baja el saldo; `ajuste` no.
- Línea base de `npm test`: 2 fallas previas en `ProgramacionSalaCirugias/semilla.test.mjs`. No debe haber otras.
- Commits en `main`, sin push.

## Tarea 1: fábrica de almacenes y terceros persistidos

**Archivos:** crear `src/hooks/SessionStore/crearSessionStore.js`, `src/hooks/SessionStore/listas.js` y su test; modificar `anticiposStore.js`, `tercerosStore.js`.

**Produce:**
- `crearSessionStore({ clave, semilla, storage = null }) → { instantanea, semilla, actualizar(fn), suscribir(fn) }`
- `storageSeguro() → Storage | null`
- `reemplazarPorNumero(lista, cambiados) → lista` (misma referencia si nada cambia)

- [ ] Tests: arranca con la semilla, persiste entre instancias, no avisa sin cambios, JSON corrupto o que no es lista → semilla, `setItem` que lanza no rompe, `reemplazarPorNumero`.
- [ ] Implementar y migrar los dos almacenes. Tests de anticipos y terceros en verde. Commit.

## Tarea 2: pagos derivados y control de pago

**Archivos:** crear `src/hooks/ContabilidadPagos/pagosFacturas.js` y su test.

**Produce:**
- `pagosDeFactura(numero, comprobantes) → fila[]` (cada una con `derivado: true`)
- `conPagos(facturas, comprobantes) → facturas` (la misma referencia por factura si no tiene pagos derivados)
- `sinPagosDerivados(factura) → factura`
- `problemasDePago(comprobante, facturasConPagos) → { numero, motivo }[]`

- [ ] Tests: borrador no cuenta; pago parcial y total; sin repetidos; ida y vuelta con `sinPagosDerivados`; los cuatro casos de la spec; dos comprobantes con la misma factura.
- [ ] Implementar. Commit.

## Tarea 3: el comprobante lee facturas reales

**Archivos:** modificar `detalleDocPagar.js` y su test.

**Produce:** `documentosPagables(facturas)`, `documentosPagablesDeTercero(id, facturas)`, `buscarDocumento(numero, facturas)` sin valor por defecto; `formularioDesdeFila(fila, lista = 'docsPorPagar', facturas = [])`, donde `totalNeto`, `totalDocumento`, `antProveedores` y `pagadoAntes` salen de la factura vigente.

- [ ] Test: una fila guardada y la factura pagada después en parte → el saldo del formulario es el nuevo.
- [ ] Implementar. Commit junto con la tarea 4, que actualiza a quienes las llaman.

## Tarea 4: pantallas

**Archivos:** crear `facturasStore.js`/`useFacturas.js`, `comprobantesStore.js`/`useComprobantes.js`, `ContabilidadPagos/useFacturasConPagos.js`. Modificar `CatalogoDocumentos.jsx`, `ImportarDocumentosModal.jsx`, `PagosCuentasPorPagar.jsx`, `SeleccionarDocumentoPagarModal.jsx`, `DetalleDocPagarModal.jsx`, `ConfirmarContabilizarModal.jsx/.css`.

- [ ] Catálogo: `creados`, `editados`, `itemsPorDoc`, `eliminados` → `actualizarFacturas`. Filtrar por `pantalla`; numerar y sincronizar anticipos con todas.
- [ ] Importar: prop `todas` para numerar; `existentes` sigue siendo la lista de la pantalla.
- [ ] Comprobantes: `creados`, `editados` → `actualizarComprobantes`; `problemas` al modal de contabilizar y revisión al confirmar.
- [ ] `npm test`, eslint, `next build`. Commit.

## Tarea 5: verificación en el navegador y documentación

- [ ] Recorrido de la spec con Playwright, navegando por enlaces, y F5.
- [ ] AGENTS.md: almacenes, pagos derivados, control al contabilizar y la nota vieja sobre `DOCUMENTOS`. Commit.
