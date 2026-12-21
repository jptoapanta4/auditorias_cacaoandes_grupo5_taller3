# Procedimiento de respuesta y recuperación

**Caso:** CacaoAndes — Bóveda de garantías de despacho  
**Ámbito:** EVM local, bóveda vulnerable y corregida, políticas de valoración, solicitudes de DApp, monitor y bitácora.  
**Estado:** Procedimiento propuesto para el ejercicio; no ejecuta acciones fuera de la EVM local.

## 1. Objetivo y criterios generales

Establecer cómo detectar, preservar, contener, corregir y recuperar el servicio ante una anomalía que afecte fondos, permisos, valoración o solicitudes. Toda decisión debe separar hechos comprobados de hipótesis. El monitor genera alertas y recomienda actuaciones; no pausa la bóveda ni ejecuta cambios administrativos por sí mismo.

## 2. Responsabilidades

| Responsable | Función | Evidencia que conserva |
|---|---|---|
| Auditoría técnica | Reproducir el hallazgo, identificar función y precondiciones, revisar la corrección y ejecutar regresiones. | Fuentes, diferencias de código, pruebas, recibos y conclusiones. |
| Seguridad | Evaluar el impacto, solicitar contención y usar el rol `PAUSADOR` para pausar/reanudar cuando corresponda. | Recibo de pausa, estado previo/posterior, parámetros y cronología. |
| Administración | Revisar y gestionar roles, cuentas autorizadas y revocaciones según el proceso aprobado. | Registro de roles, motivo, aprobaciones y transacciones administrativas. |
| Operación | Vigilar saldos, obligaciones, disponibilidad de fuentes y alertas posteriores a la recuperación. | Métricas, conciliaciones, alertas y evidencias de seguimiento. |
| Comité | Aprobar cambios relevantes y autorizar la recuperación luego de la revisión técnica. | Dos aprobaciones independientes, decisión, alcance y acta. |
| Custodio de evidencias | Mantener copias íntegras de recibos, registros, hashes y checkpoint en ubicaciones separadas. | Inventario, hashes, control de acceso y registro de custodia. |

Las funciones descritas son organizacionales. El contrato implementa roles `DEFAULT_ADMIN_ROLE` y `PAUSADOR`, pero no implementa votación de dos personas ni demora temporal. El administrador conserva la facultad de gestionar roles; esta facultad debe sujetarse a controles externos.

## 3. Detección y clasificación

1. Registrar fecha y hora, red, contrato, dirección, bloque, hash de transacción, índice del log y fuente de la alerta.
2. Confirmar que el evento pertenece a la red y al contrato vigilados.
3. Comprobar que el log no esté marcado como `removed` y que alcance las tres confirmaciones definidas para el ejercicio.
4. Deduplicar usando `chainId:txHashEnMinusculas:logIndex`.
5. Correlacionar actualizaciones no aprobadas y escalamiento administrativo cuando la distancia entre bloques sea menor o igual a tres.
6. Clasificar por severidad y distinguir los eventos sintéticos preparados de los recibos reales de la EVM local.

### Señales del escenario

| Bloque | Señal | Clasificación | Acción propuesta |
|---:|---|---|---|
| 101 | Pausa por `PAUSADOR` | MEDIA | Confirmar motivo, duración y responsable; conservar recibo. |
| 103 | Actualización no incluida en el cambio aprobado | CRITICA | Preservar evidencia, comparar actor/hash/ventana y solicitar pausa autorizada si el riesgo sigue activo. |
| 105 | Concesión de `ADMIN` por actor distinto del administrador | CRITICA | Revisar roles, detener cambios administrativos no validados y preservar la transacción. |
| 106 | Transferencia superior a 1.000 | ALTA | Conciliar monto, titular, autorización y motivo de la operación. |

Las señales de los bloques 103 y 105 se correlacionan en un incidente porque están separadas por dos bloques, dentro de la ventana de tres. La correlación constituye una indicación para investigar; no demuestra por sí sola que se haya producido una extracción.

## 4. Preservación

Antes de alterar la configuración o ejecutar una remediación:

- Conservar las versiones de `BovedaVulnerable.sol`, `BovedaSegura.sol`, `actividad.mjs`, dependencias y configuración.
- Conservar direcciones de despliegue, `chainId`, bloque, hashes, recibos, logs, estados, balances, obligaciones y saldos relevantes.
- Exportar `resultados.json`, `demostracion.json`, `recibos.json`, `alertas.json`, `bitacora.json` y `checkpoint.json` de una misma sesión.
- Calcular hashes de archivos y registrar quién obtiene, transfiere y almacena cada evidencia.
- Guardar el checkpoint en una ubicación independiente, protegida de las personas que puedan modificar la bitácora.
- Mantener las entradas sintéticas del monitor identificadas como tales; no presentarlas como eventos obtenidos de los recibos contractuales.

La copia del log y su checkpoint en el mismo directorio o bajo el mismo control administrativo no proporciona independencia suficiente para impedir una reescritura coordinada.

## 5. Contención

Si la evidencia confirma que existe riesgo activo para operaciones legítimas:

1. Seguridad valida su autoridad y ejecuta `pausar()` usando `PAUSADOR`.
2. Conserva el recibo y confirma el estado `paused`.
3. Verifica que depósitos y retiros quedan bloqueados mientras la bóveda está pausada.
4. Evalúa si se requiere deshabilitar temporalmente el frontend, restringir una integración o limitar el acceso a un RPC; esas medidas se documentan y no se simulan como acciones automáticas del monitor.
5. Administración revisa roles y prepara revocaciones únicamente con autorización y evidencia.

La pausa limita nuevas operaciones, pero **no revierte transferencias anteriores ni recupera fondos que ya salieron**. La bóveda vulnerable no debe considerarse recuperada por el simple hecho de pausarla; los fondos deben conciliarse de forma independiente.

## 6. Análisis y remediación

- Para reentrada, comprobar el orden de actualización de saldo/obligaciones antes de cualquier llamada externa, mantener `nonReentrant` y probar callbacks tolerantes, callbacks que propagan fallos y receptores que rechazan ETH.
- Para pausa no autorizada, verificar que únicamente la cuenta con `PAUSADOR` pueda pausar y reanudar, y revisar la custodia de `DEFAULT_ADMIN_ROLE`.
- Para depósito cero, rechazar `msg.value == 0` y verificar saldo, obligaciones y evento.
- Para oráculos, comprobar activo, origen de confianza, grupos distintos, decimales, vigencia y desviación; ante datos ausentes o inválidos se debe fallar de forma segura.
- Para solicitudes DApp, revisar origen, red, cuenta, destino, calldata, importe, spender, nonce, vencimiento e intención justo antes de pedir la firma.
- Para el monitor, confirmar ámbito, estado de confirmación, `removed`, identidad del log y correlación.

Una persona distinta del implementador debe revisar el cambio y confirmar que los caminos legítimos no se hayan bloqueado indiscriminadamente.

## 7. Gobierno de cambios

Para cambios ordinarios relevantes se propone:

- Dos aprobaciones independientes y documentadas.
- Demora mínima de 24 horas entre aprobación y ejecución, con posibilidad de cancelar durante la ventana.
- Revisión de impacto, pruebas de regresión, versiones y hashes de los artefactos.
- Registro del responsable que implementa, revisa, aprueba y despliega.

Estas medidas son una **propuesta de gobierno**, no una multifirma ni un `TimelockController` implementados en el repositorio. La pausa de emergencia puede ser inmediata, pero no debe conferir permisos para retirar fondos o cambiar código.

## 8. Recuperación y reanudación

La reanudación se autoriza únicamente cuando se compruebe:

1. Causa del incidente identificada y alcance documentado.
2. Corrección revisada independientemente.
3. Compilación correcta y ocho pruebas base más 53 pruebas de actividad aprobadas en el entorno fijado.
4. Suma de saldos igual a obligaciones y balance de la bóveda suficiente para respaldarlas.
5. Receptores y transferencias fallidas probados; retiro legítimo del titular confirmado.
6. Precios y fuentes dentro de política; solicitudes con contexto e intención coincidentes.
7. Roles revisados y cuentas administrativas bajo custodia controlada.
8. Evidencias preservadas y checkpoint contrastado desde una ubicación independiente.
9. Dos aprobaciones documentadas del comité para el cambio relevante.

Después de la autorización, seguridad ejecuta `reanudar()` y operación verifica balances, obligaciones, permisos y alertas durante una ventana de observación controlada. Cualquier anomalía reabre el procedimiento.

## 9. Comunicación y cierre

El aviso simulado debe indicar qué componente se vio afectado, qué hechos están confirmados, qué permanece bajo investigación, qué operaciones se pausaron, quién coordina la respuesta y cuál es el siguiente hito. No debe presentar hipótesis como hechos ni afirmar que se recuperaron fondos sin conciliación.

El cierre incluye cronología, causa raíz, impacto, acciones de contención, cambios aprobados, resultados de regresión, riesgos residuales, responsables y fecha de seguimiento. El comité acepta explícitamente cualquier riesgo residual antes de considerar una futura operación empresarial.
