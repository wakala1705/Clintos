# Multiagendamiento — diseño

Fecha: 2026-12-10 · Estado: aprobado por el usuario (diseño en chat)

> **Actualización (2026-12-11/15):** la ruta propia de §1/§2 se reemplazó por un
> wizard en modal sobre `/programar-cita` (`MultiagendamientoModal`), y las
> citas creadas ya se ven en la agenda y chocan entre programaciones (ver
> `2026-12-15-multiagendamiento-agenda-choques-design.md`). La referencia
> vigente es AGENTS.md "Multiagendamiento".

## 1. Objetivo y alcance

Prototipo funcional de alta fidelidad que permite programar varias citas para un mismo paciente a partir de una única configuración de recurrencia semanal, validando disponibilidad de profesionales y recursos, y creando las citas disponibles.

- **Ubicación:** ruta propia a pantalla completa `/programar-cita/multiagendamiento` (con Sidebar y Topbar). El ítem "Multiagendamiento" de `NuevaCitaDropdown` navega allí (se elimina el toast placeholder).
- **Entrega:** por fases, con plan escrito (ver §10).
- **Fuera de alcance:** frecuencias distintas de la semanal, edición o cancelación masiva de una programación creada, reasignación automática de fechas con conflicto, integración con backend real.
- **Referencia visual:** no se adjuntaron capturas; se toma del wizard actual (`NuevaCitaFlow.css`, `legacy-nueva-cita.js`), de los tokens de `ProgramarCita.css` y de las reglas de AGENTS.md. Manrope no se usa: AGENTS.md ("Tipografía") exige el stack del sistema y los tokens `--fs-*`/`--fw-*`.

## 2. Arquitectura y archivos

El wizard actual es imperativo (`innerHTML` + `window.*`) y no se extiende. El módulo nuevo es React puro.

### Ruta
- `src/app/programar-cita/multiagendamiento/page.jsx` monta `@/Components/Multiagendamiento/Multiagendamiento`. Usa `initShellChrome({ startCollapsed: true })` (ver AGENTS.md "Sidebar").
- `?programacion=<id>` abre la pantalla "Consultar programación". La página va envuelta en `Suspense` por `useSearchParams`.

### Lógica (`src/hooks/Multiagendamiento/`, sin React ni `new Date()` en el render; JSDoc + `// @ts-check`)
| Módulo | Responsabilidad |
|---|---|
| `recurrencia.js` | Generación de fechas candidatas y horario por fecha |
| `disponibilidad.js` | Validación determinista y asignación automática de profesional |
| `validaciones.js` | Validación de recurrencia, estados de excepción, invalidación de dependencias |
| `programacionesStore.js` | Store en memoria inmutable, idempotente, con espejo en `sessionStorage` |
| `multiagendamientoService.js` | Única puerta de la UI (todo `async`). Para un backend real basta reimplementarlo |
| `mockMultiagendamiento.js` | Datos simulados, separados de la lógica |
| `useMultiagendamiento.js` | Hook/reducer del wizard con invalidación de dependientes |

Cada módulo de lógica lleva tests `node --test` en `__tests__/`.

### Componentes (`src/Components/Multiagendamiento/`, una carpeta por componente con `.jsx` + `.css`)
- Shell: `WizardShell` (panel lateral del paciente, progreso horizontal, pie fijo Atrás/Continuar), `BuscarPacienteModal`.
- Pasos: `PasoRegimen`, `PasoEspecialidad`, `PasoMedico`, `PasoContratacion`, `PasoServicios`, `PasoRecurrencia`, `PasoDisponibilidad`, `PasoInformacion`, `PasoResumen`, `PantallaResultado`, `ConsultarProgramacion`.
- Reutilizables: `SelectorDias`, `SelectorFrecuencia`, `SelectorHorarios`, `ModalidadAsignacion`, `IndicadoresDisponibilidad`, `TablaDisponibilidad`, `ResumenRecurrencia`, `ResumenProgramacion`, `EstadoResultado`, `EstadoExcepcion`.
- Estilos compartidos en `Multiagendamiento/shared/shared.css`, importado una vez desde `page.jsx`. Los tokens de color van en el `:root` propio de la feature (incluidos los que consumen `ModalHeader`, `Badge` con `tone="info"`/`dot`, `Tabs` y `ChipFilter`).
- Se reutilizan `Button`, `Badge`, `ChipFilter`, `FormSelect`, `DatePicker`, `SearchField`, `ModalHeader`, `PatientBanner`/`PatientAvatar` e iconos `Lu*`.

## 3. Flujo y estado

Pasos: Bloque 1 (Régimen, Especialidad, Médico, Contratación, Servicios) → Bloque 2 (Recurrencia) → Bloque 3 (Disponibilidad) → Bloque 4 (Información, Resumen) → Resultado.

- Estado único en un reducer. Cada paso declara de qué depende; cambiar un paso invalida solo los dependientes (régimen → especialidad → médico → contratación → servicio). Cualquier cambio de médico/modalidad, servicio o recurrencia invalida la disponibilidad calculada.
- Navegar hacia atrás conserva lo ingresado, salvo lo que el cambio invalide; en ese caso un banner lo avisa.
- `CONFIG_INSTITUCIONAL` simulada define qué modalidades de asignación (fija/automática) y de horario (común/por día) están habilitadas. Con una sola modalidad habilitada se muestra directa, sin pedir decisión.
- Paso Médico: no pide fecha ni hora. Paso Servicios: selección única (sin selección múltiple).
- Panel "Escenario de demo" discreto para alternar los 4 escenarios y los estados de excepción.

## 4. Motor de recurrencia (`recurrencia.js`)

Entrada: `{ inicio, intervaloSemanas, dias[], horarios: {modo:'comun', hora} | {modo:'por-dia', horas:{dia:hora}}, fin: {tipo:'fecha', hasta} | {tipo:'cantidad', n}, duracionMin }`.

- Semanas ISO (lunes a domingo), contadas desde la semana de la fecha inicial; con intervalo 2 solo cuentan las semanas 0, 2, 4…
- Por fecha: fechas con `inicio ≤ f ≤ hasta`.
- Por cantidad: se continúa hasta exactamente `n`, sin contar fechas anteriores al inicio. Tope de seguridad: 200 citas / 2 años.
- Salida ordenada cronológicamente: `{ fecha, diaSemana, hora, horaFin }`. Más una función de conteo estimado, que se recalcula en vivo.
- Validaciones: sin días, día sin hora, fecha final < inicial, cantidad < 1 o > tope, intervalo no válido.
- Caso de referencia (test): inicio 15/12/2026, semanal, martes y jueves, 07:00, fin 15/03/2027.

## 5. Motor de disponibilidad (`disponibilidad.js`)

Determinista: mismo escenario, mismo resultado.

Datos simulados: 3 profesionales (Dra. Ana Ruiz, Dr. Julián Torres, Dr. Andrés Mejía) con horario semanal base; citas ocupadas; días institucionales no habilitados; fechas restringidas; ausencias de profesional; ocupación de recursos (consultorio).

Reglas por fecha, en este orden: Día no habilitado → Fecha restringida → Cita duplicada → Fuera de horario → Profesional ocupado → Profesional no disponible → Recurso ocupado.

- **Fija:** consulta siempre la agenda del profesional elegido.
- **Automática:** recorre los profesionales elegibles en orden estable (especialidad, sede, servicio) y asigna el primero libre; si ninguno, conflicto con el motivo del último descartado. Registra el profesional por fecha.
- Resultado por fecha: `{ estado: 'disponible'|'conflicto'|'pendiente', profesional, motivo }`. Estado global: completa / parcial / sin disponibilidad.
- Escenarios reproducibles: (1) Ana Ruiz horario común → completa; (2) Julián Torres horario por día → parcial; (3) automática → completa; (4) automática → parcial.
- **Revalidación antes de confirmar:** "deriva" determinista derivada de un hash de la programación y el número de intento que puede liberar o quitar una fecha. Si cambia el resultado, se actualiza la tabla y se pide nueva confirmación. Marcado en el código como simulación.
- Las fechas conflictivas no se crean ni se reasignan a otro horario.

## 6. Pantallas clave

- **Recurrencia:** cuatro secciones — A Frecuencia (semanal, intervalo), B Días (chips L–D, varios), C Horarios (común o por día; duración del servicio), D Periodo (por fecha o por cantidad). Resumen compacto y conteo de fechas candidatas en vivo.
- **Disponibilidad:** se calcula al entrar; indicadores (solicitadas / disponibles / conflictos); tabla con Fecha, Día, Hora, Profesional, Estado (verde/rojo/gris), Motivo; filtro Todas/Disponibles/Conflictos; acción "Modificar recurrencia". Cualquier cambio que afecte fechas invalida y recalcula.
- **Información:** reutiliza los campos del formulario actual (finalidad, teléfono de aviso y demás obligatorios); datos compartidos con citas independientes.
- **Resumen:** paciente, atención, recurrencia, disponibilidad; permite volver a editar; botón "Confirmar y crear citas".

## 7. Creación y resultado

- Id de programación `PRG-AAAA-NNNN` más clave de idempotencia del borrador: reintentar no duplica.
- Una cita por fecha disponible, con `programacionId`, paciente, servicio, profesional, fecha y hora, estado `Programada`. Las fechas con conflicto se guardan en la programación como `omitidas` con su motivo.
- Resultado A (éxito completo: total, id, primera y última fecha, "Consultar programación"), B (éxito parcial: creadas, omitidas, detalle de conflictos), C (error total: ninguna cita, explicación, "Reintentar" seguro).
- El error total se simula con un fallo del servicio en el primer intento del escenario marcado.
- "Consultar programación": resumen, citas creadas y omitidas con motivo. Los datos persisten en `sessionStorage` durante la navegación y recargas.
- El resultado y la pantalla de consulta leen del store: no puede haber información contradictoria con el resumen.

## 8. Estados y excepciones

| Estado | Respuesta | Acción |
|---|---|---|
| Paciente no encontrado | Tarjeta en el modal de búsqueda | Buscar de nuevo |
| Paciente inactivo | Tarjeta | Elegir otro paciente |
| Usuario sin permisos | Pantalla de bloqueo | Volver |
| Servicio no habilitado | Aviso en el paso Servicios | Elegir otro servicio |
| Sin profesionales | Estado vacío en Médico | Cambiar especialidad |
| Recurrencia incompleta / fecha final o cantidad inválida / día sin horario | Error en el campo, Continuar deshabilitado | Corregir |
| Ninguna fecha disponible | Estado "sin disponibilidad" | Modificar recurrencia |
| Disponibilidad parcial | Banner con conteos | Continuar con las disponibles |
| Cambio de disponibilidad | Aviso y tabla actualizada | Reconfirmar |
| Error de creación / creación parcial | Pantalla de resultado B o C | Reintentar / Ver conflictos |

## 9. Verificación

- Tests `node --test` de recurrencia, disponibilidad, validaciones y store (incluida la idempotencia).
- Verificación de tipos con `tsc --allowJs --noEmit --strict` sobre los módulos de lógica, como en Agenda de cirujanos.
- ESLint sobre el árbol completo.
- Recorrido en Playwright headless de los 4 escenarios y del error total (un `curl` 200 no basta por el bug de dependencias nulas del React Compiler: los handlers usan optional chaining sobre estado nulable).

## 10. Fases

1. Lógica pura (recurrencia, disponibilidad, validaciones, store, servicio, mocks) con tests.
2. Ruta, shell del wizard, búsqueda de paciente y pasos de cobertura.
3. Recurrencia y disponibilidad.
4. Información, resumen y resultado.
5. Consultar programación, estados de excepción y panel de demo.

Cada fase termina con eslint y verificación en navegador.
