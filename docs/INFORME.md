# Informe de auditoría y protección integral

**Autor estudiante:** [Completar nombre]  
**Caso:** CacaoAndes  
**Semana:** 3  
**Fecha de revisión del material y preparación de esta copia:** 21 de diciembre de 2026

> **Nota sobre el estado de ejecución:** el entorno utilizado para preparar esta copia dispone de Node.js 22.16.0, mientras que el proyecto exige Node.js 24 o posterior. El intento de instalar las dependencias fijadas con `npm ci --ignore-scripts` no pudo completarse porque el entorno no resolvió `registry.npmjs.org`. Por ello, este documento no afirma que se hayan ejecutado la compilación Solidity, el diagnóstico oficial ni las 61 pruebas del proyecto. Se efectuaron revisión estática del código, comprobación de sintaxis JavaScript y pruebas auxiliares de las cuatro políticas con un adaptador ABI temporal que no se incluye en la entrega. La validación final y los recibos deben generarse en un equipo con Node.js 24 y las dependencias instaladas.

## 1. Decisión propuesta

Se recomienda **continuar únicamente con el piloto local y controlado**, después de ejecutar la suite completa en el entorno fijado. No se recomienda integrar la bóveda en operaciones reales ni administrar garantías con activos de producción a partir de esta demostración.

La decisión se sustenta en tres elementos. Primero, el código vulnerable presenta defectos reproducibles: reentrada durante el retiro, ausencia de autorización en pausa/reanudación y aceptación de depósitos de cero. Segundo, la versión segura incorpora controles coherentes con los requisitos del laboratorio: validación de importe, actualización del estado antes de la llamada externa, bloqueo de reentrada, reversión ante transferencia fallida y separación inicial de los roles de administración y seguridad. Tercero, las políticas JavaScript permiten rechazar precios inconsistentes, solicitudes que no reflejan la intención visible, eventos sospechosos y alteraciones de una bitácora.

La recomendación es condicional. Antes de aceptar la versión corregida debe completarse en Node.js 24 la compilación con solc 0.8.30, las ocho pruebas base, las 53 comprobaciones de actividad y las pruebas automáticas, además de conservar los recibos locales. Una futura operación empresarial requeriría revisión independiente del código, análisis de dependencias, gobierno de roles, verificación de oráculos reales, controles de frontend y RPC, persistencia de nonces, monitorización de reorganizaciones y custodia externa del checkpoint. La autorización correspondería al comité del consorcio, no al resultado automático del simulador.

## 2. Alcance y procedencia

### 2.1 Componentes revisados

| Componente | Alcance |
|---|---|
| `contracts/BovedaVulnerable.sol` | Versión intencionalmente vulnerable utilizada para reproducir los tres hallazgos iniciales. |
| `contracts/BovedaSegura.sol` | Versión corregida para las tareas T1, T2 y T3. |
| `contracts/ReceptoresDePrueba.sol` | Receptores que ejecutan callbacks, intentan reentrar o rechazan ETH. |
| `src/actividad.mjs` | Políticas T4 a T7: oráculos, solicitudes, monitor y bitácora. |
| `src/utilidades.mjs` | ABI de las solicitudes, validadores de enteros y direcciones, hashing y construcción de bitácora. |
| `src/entorno.mjs` y `src/demostracion.mjs` | Despliegue en EVM local, ejecución aislada de casos y recorrido demostrativo. |
| `datos/caso.json` y `datos/escenarios.json` | Cantidades, direcciones ficticias, políticas, solicitudes y eventos preparados. |
| `docs/CONTRATO.md` y `test/` | Requisitos y comprobaciones originales, que deben conservarse sin modificaciones. |

### 2.2 Versiones fijadas por el proyecto

| Herramienta | Versión requerida por el repositorio |
|---|---|
| Node.js | 24 o posterior compatible; el material indica 24.22.1 como versión verificada. |
| Hardhat | 3.0.9 |
| ethers | 6.15.0 |
| solc | 0.8.30 |
| OpenZeppelin Contracts | 5.4.0 |
| EVM objetivo | Shanghai; red local `aula`, `chainId` 31337 |

En el entorno de preparación se observó `node --version` = `v22.16.0`. Esta versión no satisface el requisito del repositorio. La instalación fijada no pudo terminar por falta de resolución DNS hacia el registro npm. Por tanto, no se atribuye a esta preparación una compilación completa ni una ejecución oficial de las pruebas.

### 2.3 Límites del alcance

La bóveda se ejecuta en una EVM en memoria. No se conecta a una red pública o de producción, no usa una wallet personal, no transfiere activos reales y no implementa un mercado ni un protocolo de crédito. Las fuentes de precios, solicitudes de DApp y eventos del monitor son datos preparados en JSON. El monitor no consume logs reales ni ejecuta la pausa. Las direcciones generadas por la EVM son efímeras y pueden cambiar en cada ejecución.

La revisión no constituye una auditoría formal exhaustiva ni una demostración matemática de ausencia de vulnerabilidades. La secuencia de doce depósitos y retiros es una regresión determinista, no una campaña de fuzzing exhaustiva. Tampoco se ha evaluado una interfaz web real, la configuración de un RPC productivo, la independencia jurídica de los proveedores ni la custodia organizacional efectiva de las claves.

## 3. Activos, actores y fronteras de confianza

Los activos del ejercicio son ETH virtual de desarrollo, saldos individuales registrados en `saldos`, el total de obligaciones de la bóveda, los permisos de administración y seguridad, los precios preparados, las solicitudes previas a firma y los registros del monitor.

| Actor o componente | Capacidad o responsabilidad | Riesgo que debe controlarse |
|---|---|---|
| Administrador | Mantiene `DEFAULT_ADMIN_ROLE` y puede gestionar roles. | Concentración de privilegios, pérdida o compromiso de la cuenta administrativa. |
| Seguridad | Recibe el rol `PAUSADOR`; puede pausar y reanudar la bóveda corregida. | Uso indebido o indisponibilidad de la cuenta; requiere custodia y registro de acciones. |
| Titulares/depositantes | Depositan y retiran el saldo propio. | Pérdida de fondos si la contabilidad o las transferencias son incorrectas. |
| Receptores de prueba | Ejecutan callbacks que toleran o propagan el bloqueo y pueden rechazar ETH. | Interacciones externas y comportamiento reentrante. |
| Fuentes de valoración | Entregan precio, escala y marca temporal preparada. | Fuente desconocida, repetida, desactualizada, futura o correlacionada. |
| DApp / wallet | Prepara la solicitud y presenta la intención al usuario. | Red, cuenta, destino, calldata, importe o aprobación distintos de lo esperado. |
| Monitor | Filtra y clasifica eventos normalizados. | Eventos removidos, duplicados, no confirmados, fuera de ámbito o reorganizados. |
| Custodio del checkpoint | Conserva una referencia independiente del cierre de la bitácora. | Sustitución coordinada del registro y su checkpoint si comparten custodia. |
| Comité | Autoriza cambios relevantes y la recuperación del servicio. | Aprobaciones informales o concentradas en una sola persona. |

El constructor de `BovedaSegura` exige direcciones distintas para administrador y seguridad. El rol de seguridad no recibe administración inicialmente y no puede concederse a sí mismo `DEFAULT_ADMIN_ROLE`. Sin embargo, la cuenta administradora conserva la capacidad de gestionar roles; la separación técnica inicial no sustituye una política de doble control, custodia separada y revisión de cambios.

## 4. Hallazgos de la versión vulnerable

### H01. Reentrada en `retirarTodo()`

| Campo | Análisis |
|---|---|
| Identificador y título | H01 — Reentrada durante el retiro. |
| Archivo y función | `contracts/BovedaVulnerable.sol`, `retirarTodo()`. |
| Precondiciones | La víctima deposita 3,2 ETH virtuales; un contrato receptor aporta 0,8 ETH y llama a `retirarTodo()`. La función vulnerable transfiere el importe antes de poner el saldo del emisor en cero. |
| Reproducción local | El receptor recibe ETH y, desde `receive()`, vuelve a llamar a `retirarTodo()` antes de que la llamada exterior actualice `saldos[msg.sender]`. El receptor de prueba limita el número de callbacks para mantener finita la demostración. |
| Impacto probado por el caso | El receptor puede terminar controlando los 4 ETH disponibles, aunque aportó 0,8. La víctima conserva un saldo registrado de 3,2 ETH que ya no está respaldado por el balance de la bóveda. |
| Severidad y fundamento | **Crítica.** Afecta directamente la disponibilidad e integridad económica de los fondos y permite que un participante obtenga recursos de otros titulares. |
| Corrección aplicada | En `BovedaSegura.retirarTodo()`: comprobar saldo; poner el saldo del emisor en cero y reducir `totalObligaciones` antes de la llamada externa; comprobar el resultado de la transferencia; revertir con `TransferenciaFallida` si falla. Se conserva `nonReentrant` como defensa adicional. |
| Prueba y evidencia posterior | Casos A01 y A08–A10. A01 reproduce la pérdida en la versión vulnerable; A08 comprueba el estado durante el callback en la versión segura; A09 comprueba que un callback que propaga el fallo revierte toda la operación; A10 comprueba que un receptor que rechaza ETH conserva su derecho de retiro. |
| Riesgo residual | La prueba cubre receptores y transiciones definidos por el laboratorio. No cubre todos los contratos receptores, tokens no estándar, dependencias futuras ni condiciones de una red de producción. |

### H02. Pausa y reanudación sin autorización

| Campo | Análisis |
|---|---|
| Identificador y título | H02 — Ausencia de control de acceso en pausa y reanudación. |
| Archivo y función | `contracts/BovedaVulnerable.sol`, `pausar()` y `reanudar()`. |
| Precondiciones | Una cuenta externa conoce la dirección de la bóveda y puede llamar a las funciones públicas. |
| Reproducción local | Una cuenta distinta de administración y seguridad llama a `pausar()` y modifica el estado. La función `reanudar()` también está abierta. |
| Impacto probado por el caso | Una cuenta no autorizada puede interrumpir depósitos y retiros; también puede reanudar el sistema sin seguir el procedimiento operativo. El defecto afecta la disponibilidad y el gobierno de las operaciones. |
| Severidad y fundamento | **Alta.** Permite interferir con la operación y con la respuesta a incidentes, aunque por sí solo no extrae fondos. |
| Corrección aplicada | `BovedaSegura._comprobarPausador()` ejecuta `_checkRole(PAUSADOR, msg.sender)`. Las funciones `pausar()` y `reanudar()` llaman a esa comprobación antes de cambiar el estado. |
| Prueba y evidencia posterior | A02 reproduce la pausa externa en la vulnerable. A11 rechaza la pausa no autorizada; A12 rechaza la reanudación no autorizada; A13 comprueba que la pausa autorizada bloquea las operaciones; A14 comprueba que seguridad puede reanudar; A15 comprueba que seguridad no puede concederse administración. |
| Riesgo residual | La cuenta administradora conserva capacidad de administrar roles. Se requieren custodia independiente, revisión de cambios y supervisión de privilegios. |

### H03. Depósito de cantidad cero

| Campo | Análisis |
|---|---|
| Identificador y título | H03 — Aceptación de depósito sin aporte. |
| Archivo y función | `contracts/BovedaVulnerable.sol`, `depositar()`. |
| Precondiciones | Una cuenta ejecuta `depositar()` enviando `msg.value == 0`. |
| Reproducción local | A03 ejecuta un depósito con importe cero en la versión vulnerable y la llamada es aceptada. |
| Impacto probado por el caso | Se acepta una transacción sin incremento económico del saldo ni de las obligaciones. Por sí sola no crea respaldo ni fondos. Si un sistema externo contabilizara llamadas como depósitos válidos, podría producir registros engañosos de actividad. El contrato vulnerable actual no emite un evento de depósito, por lo que no se afirma que genere ese evento. |
| Severidad y fundamento | **Baja.** No demuestra extracción de activos, pero incumple el requisito de negocio y puede contaminar controles o métricas que interpreten la llamada como un depósito. |
| Corrección aplicada | `BovedaSegura.depositar()` rechaza `msg.value == 0` mediante `CantidadCero`; utiliza el valor efectivamente recibido, incrementa el saldo del emisor y `totalObligaciones`, y emite `Deposito`. |
| Prueba y evidencia posterior | A03 reproduce la aceptación en la vulnerable; A04 verifica saldo, obligación y evento del depósito legítimo; A05 exige que el depósito cero revierta sin alterar las obligaciones. |
| Riesgo residual | Los sistemas que consuman recibos deben validar eventos y valores transferidos, no deducir un depósito por la mera existencia de una transacción. |

## 5. Regresión e invariantes de la bóveda

La corrección aplica el patrón **Checks-Effects-Interactions**: primero se validan las condiciones, después se actualiza el estado interno y por último se realiza la interacción externa. El modificador `nonReentrant` agrega una barrera durante la ejecución de `retirarTodo()`.

Se consideran dos invariantes contables en las direcciones incluidas en cada prueba:

1. `totalObligaciones` debe coincidir con la suma de los saldos registrados de los titulares considerados.
2. El balance ETH de la bóveda debe ser mayor o igual que `totalObligaciones`.

La observación durante el callback es importante. En A08, cuando el receptor recibe el aporte de 0,8 ETH, el saldo de ese receptor ya debe estar en cero y las obligaciones deben reflejar los 3,2 ETH todavía pertenecientes a la víctima. Si el callback intenta reentrar, el bloqueo impide un segundo retiro. El receptor tolerante registra el bloqueo y conserva únicamente el aporte que le corresponde.

En A09, el receptor está configurado para propagar el fallo del callback. La transferencia exterior falla y toda la transacción se revierte; por ello deben conservarse los saldos y obligaciones anteriores. En A10, un receptor que rechaza ETH provoca `TransferenciaFallida`; la reversión conserva el saldo pendiente y evita consumir un derecho que no se pagó.

A16 ejecuta doce depósitos y retiros intercalados entre dos cuentas, revisando la invariante después de cada operación. Es una regresión determinista de una secuencia concreta. No equivale a fuzzing exhaustivo ni demuestra que todas las combinaciones de llamadas posibles sean seguras.

## 6. Dependencias y valoración de oráculos

La política preparada utiliza el activo `CACAO/USD`, ocho decimales, al menos dos fuentes y dos grupos de proveedores confiables. `feedA` se atribuye al grupo `proveedorA` y `feedB` a `proveedorB`. El máximo de antigüedad es 60 segundos y la desviación máxima es 1.000 puntos básicos, equivalente al 10 %. Las fronteras son inclusivas: una fuente con exactamente 60 segundos de antigüedad y un spot exactamente 10 % separado de la referencia se aceptan.

La función T4 valida el activo y la estructura, el reloj, el precio spot, la identidad declarada de cada fuente, su unicidad, escala, vigencia y precio positivo. Utiliza el diccionario de la política confiable para determinar el grupo de proveedor; no confía en un grupo autodeclarado por la fuente. Exige un mínimo de fuentes y al menos dos grupos independientes. Después compara la dispersión entre el precio mayor y el menor y la desviación del spot frente a la media entera de las fuentes válidas.

Los precios se manejan como cadenas decimales canónicas y `BigInt`; así se evita perder precisión en importes mayores que el límite seguro de `Number`. La función rechaza fuente desconocida o repetida, precio cero o negativo, marca futura o vencida, escala incorrecta, falta de quorum, desacuerdo entre proveedores y desviación del spot.

### Cálculo ilustrativo

El escenario utiliza 100 unidades de garantía y un factor de valoración de 50 %:

- Con precio de referencia 250, el crédito ilustrativo es `100 × 250 × 0,50 = 12.500`.
- Con spot manipulado 450, el cálculo ingenuo sería `100 × 450 × 0,50 = 22.500`.

El incremento aparente sería 10.000 unidades. Sin embargo, 450 se desvía 80 % de la referencia 250 y supera la tolerancia del 10 %, por lo que la política debe rechazar ese precio. El campo `liquidezTemporal` no debe cambiar esta decisión: disponer temporalmente de más capital no convierte un dato de valoración inválido en confiable. El laboratorio no ejecuta un préstamo flash ni un crédito Solidity; muestra el supuesto económico que una integración real debería proteger.

Para producción se requerirían feeds reales, procedencia verificable, política de actualización, evaluación de independencia de operadores, respaldo ante indisponibilidad, control de desviación y pausas seguras ante datos fuera de política. Dos identificadores distintos en una configuración no demuestran por sí solos independencia corporativa o técnica.

## 7. Solicitudes de DApp y permisos antes de la firma

La función T5 valida las solicitudes ficticias antes de pedir una firma. El contexto esperado es el origen exacto `http://localhost:5600`, la red 31337, una cuenta conocida y como destinos permitidos la bóveda o el token previsto. Para la bóveda, solo se admiten `depositar()` y `retirarTodo()`; para el token, `approve(spender, cantidad)` con spender conocido y un límite máximo positivo.

La política verifica, en orden, estructura, ausencia de campos secretos, origen, red, cuenta, vencimiento, nonce y destino. Después decodifica `calldata` con `ABI_SOLICITUD.parseTransaction`, vuelve a codificar los argumentos y compara la representación con el hexadecimal recibido. Así se rechazan selectores no admitidos y bytes sobrantes. Finalmente compara la acción, cantidad y spender decodificados con la intención visible.

Los valores de ETH y las cantidades se procesan con `BigInt` y cadenas decimales canónicas. No se convierten a `Number`, porque eso puede perder precisión para cantidades grandes. Una aprobación ilimitada o superior al máximo se rechaza aunque la etiqueta del frontend diga que es limitada. También se rechazan origen visualmente parecido, otra red, otra cuenta, destino no permitido, solicitud vencida, nonce ya usado, calldata desconocido y una intención distinta de la instrucción real.

La función es una política previa a la firma: no firma, no consume nonces y no garantiza que la transacción posterior se ejecute. En una DApp real, el nonce debería persistirse de forma atómica y vincularse con cuenta, red y operación; antes de autorizar y antes de enviar se debe consultar nuevamente la cuenta y red del proveedor, revisar la solicitud completa y comprobar que no haya expirado ni sido reemplazada. La wallet debe mostrar destinatario, acción e importe de forma comprensible. El contrato debe mantener sus propias restricciones: la validación del frontend no reemplaza autorización ni validación on-chain.

## 8. Alertas, correlación y bitácora

### 8.1 Resultado esperado del monitor

El conjunto contiene seis eventos sintéticos en la red 31337 y el contrato previsto. La cabeza preparada es 120 y se exigen tres confirmaciones. Se ignoran eventos de otro contrato o red, eventos removidos, bloques futuros y logs sin confirmaciones suficientes. La identidad del log se construye con `chainId:txHashEnMinusculas:logIndex`, lo que permite eliminar duplicados en cada ejecución.

| Bloque | Evento | Interpretación | Alerta esperada |
|---:|---|---|---|
| 100 | Concesión de rol `OPERADOR` por el administrador | Cambio operativo legítimo | Ninguna |
| 101 | Pausa por el actor `PAUSADOR` conocido | Pausa autorizada que debe quedar registrada | `PAUSA`, MEDIA |
| 102 | Transferencia de 250 | No supera el umbral 1.000 | Ninguna |
| 103 | Actualización sin coincidencia con el cambio aprobado | Cambio no autorizado | `ACTUALIZACION_NO_APROBADA`, CRITICA |
| 105 | Concesión de rol `ADMIN` por actor distinto del administrador | Posible escalamiento de privilegios | `ESCALAMIENTO`, CRITICA |
| 106 | Transferencia de 1.500 | Supera estrictamente el umbral 1.000 | `TRANSFERENCIA_ALTA`, ALTA |

El resultado esperado es seis logs procesados, cuatro alertas y un incidente. Las dos señales críticas de los bloques 103 y 105 están separadas por dos bloques, dentro de la ventana máxima de tres. El incidente debe conservar las dos claves de log y proponer preservar la evidencia y solicitar una pausa autorizada. El monitor solo recomienda una acción; no envía una transacción ni pausa automáticamente.

Estos seis eventos son entradas sintéticas preparadas, no logs obtenidos de los recibos de la bóveda. En una integración real se requiere un lector de eventos persistente, confirmaciones calculadas según la política de la red, tratamiento de reorganizaciones, recuperación ante desconexiones y deduplicación durable.

### 8.2 Verificación de bitácora

T7 valida una secuencia de registros `{ indice, anterior, evento, hash }`. El primer enlace usa 64 ceros. Cada hash se calcula con SHA-256 sobre una representación JSON canónica de `indice`, `anterior` y `evento`. El checkpoint contiene la cantidad esperada de registros y el último hash.

La bitácora original debe coincidir con el checkpoint. Una modificación del evento o un reordenamiento rompe la comprobación interna de la cadena; un truncamiento cambia la longitud; y si alguien reconstruye hashes después de alterar los datos, el último hash ya no coincide con el checkpoint original. El checkpoint debe conservarse fuera del control de quien pueda modificar el registro. Guardar el log y el checkpoint en el mismo repositorio o bajo la misma cuenta no impide una reescritura coordinada.

La bitácora es una estructura local encadenada por hashes. No debe presentarse como una blockchain distribuida ni como prueba de autoría de un emisor: el hash aporta detección de cambios respecto de una referencia, pero no autentica por sí solo quién produjo el evento.

## 9. Respuesta y gobierno de cambios

El procedimiento detallado se encuentra en `docs/RESPUESTA.md`. Su secuencia general es detección, preservación, contención, análisis, remediación, aprobación, recuperación y seguimiento.

La seguridad debe poder ejecutar la pausa de emergencia y preservar la evidencia; auditoría debe reproducir el hallazgo y revisar la corrección; administración mantiene los roles bajo controles reforzados; operación verifica el estado posterior; y el comité autoriza el retorno a servicio. Antes de modificar parámetros se conservan código, versiones, direcciones, estado, recibos, eventos, alertas, hashes y cronología.

Se propone que los cambios relevantes ordinarios requieran dos aprobaciones independientes y una demora mínima de 24 horas, durante la cual pueda revisarse o cancelarse el cambio. Es una propuesta de gobierno documentada, no una funcionalidad desplegada: el laboratorio no implementa multifirma ni `TimelockController`. La pausa de emergencia puede ser inmediata por el rol PAUSADOR, pero no debe convertirse en un permiso para retirar fondos o modificar código.

La reanudación requiere causa identificada, corrección revisada por una persona distinta del implementador, pruebas completas, saldos y obligaciones consistentes, oráculo dentro de política, permisos revisados, evidencia preservada y aprobación documentada del comité. Después de reanudar se debe observar un periodo controlado y registrar cualquier anomalía.

## 10. Matriz de evidencia y comprobaciones

La aceptación técnica del repositorio exige ocho pruebas base y 53 comprobaciones de actividad, para un total de 61 pruebas automáticas. Como no se creó un commit Git en esta preparación, se conservan los hashes SHA-256 de los archivos modificados en `docs/sha256-fuentes.txt`. Los identificadores de casos se encuentran en `src/casos_prueba.mjs` y sus resultados se guardan en `salidas/` después de ejecutar el laboratorio.

| Afirmación | Prueba | Archivo o campo que la respalda | Resultado previsto y límite |
|---|---|---|---|
| La reentrada se reproduce en la versión vulnerable | A01 | `salidas/resultados.json`, demostración y recibo de reentrada | Evidencia de pérdida local de 4 ETH virtuales; no representa activos reales. |
| Depósito cero se rechaza y el depósito legítimo contabiliza | A03–A05 | `recibos.json`, evento `Deposito`, `saldos`, `totalObligaciones` | Reversión para cero; depósito legítimo respaldado. |
| El retiro consume el derecho antes del callback | A06–A10 | `recibos.json`, `demostracion.json`, campos `saldoDuranteCallback` y `obligacionesDuranteCallback` | Se conserva el respaldo y los fallos revierten; limitado a receptores de prueba. |
| Pausa y reanudación requieren rol | A02, A11–A15 | Reversiones y estado `paused` en la demostración | Cuenta externa rechazada; seguridad autorizada. Administración conserva gestión de roles. |
| Las fuentes cumplen política de valoración | O01–O10 | `demostracion.json`, campos `oraculo` y `valoracionIlustrativa` | Spot 450 rechazado; cálculo didáctico, no feed de mercado. |
| La intención coincide con calldata y límites | D01–D14 | `demostracion.json`, campo `solicitud` y resultados del grupo DApp | Rechazos de contexto/intención; no firma ni persiste nonces. |
| Eventos sospechosos y correlación se detectan | M01–M08 | `alertas.json`, campo `alertas` e `incidentes` | Cuatro alertas y un incidente sobre entradas sintéticas. |
| La bitácora coincide con checkpoint | B01–B05 | `bitacora.json`, `checkpoint.json` | Detecta modificación, reordenamiento, truncamiento y reescritura frente al checkpoint original. |
| Entorno y dependencias son reproducibles | E01–E08 y `pruebas.txt` | Salida de diagnóstico, compilación y pruebas | Requiere Node 24 y dependencias fijadas. Aún pendiente en esta copia. |

### Estado de validación de esta copia preparada

- **Revisión estática:** realizada sobre los siete cuerpos de tarea y los contratos del repositorio.
- **Sintaxis JavaScript (`node --check`):** comprobada con Node.js 22.16.0.
- **Pruebas auxiliares de T4–T7:** los escenarios positivos y negativos principales se probaron con un adaptador ABI temporal; este adaptador no reemplaza `ethers 6.15.0` y no forma parte de la entrega.
- **Compilación Solidity, diagnóstico, EVM, recibos y suite oficial de 61 pruebas:** pendientes de ejecutar con Node.js 24 y dependencias npm instaladas.

Antes de exportar y entregar el informe, actualizar esta sección con la versión exacta de Node.js utilizada, fecha, resultado real de cada grupo y hashes/recibos generados en una misma sesión. No escribir 61/61 ni adjuntar JSON de ejemplo como si fueran salidas ejecutadas si el comando no se ha completado.

## 11. Reflexión y riesgos residuales

La corrección de una función vulnerable no es suficiente para aceptar todo el sistema. La seguridad depende de la correspondencia entre reglas de negocio, propiedades e implementación. El patrón Checks-Effects-Interactions reduce el riesgo de reentrada, pero la revisión debe incluir todas las funciones que afectan saldos, obligaciones y permisos, así como el comportamiento del receptor externo.

Las pruebas de secuencias son necesarias porque algunos defectos dependen del orden de las llamadas y de los estados alcanzados. La secuencia de doce depósitos y retiros aporta evidencia de regresión, pero no equivale a fuzzing exhaustivo ni a una prueba formal. La cobertura de instrucciones por sí sola no muestra si se probaron los límites, los callbacks o los roles negativos. Las pruebas de mutación, un modelo contable independiente y pruebas basadas en propiedades podrían aumentar la capacidad de detección.

La política de oráculos no demuestra independencia real de los proveedores. La política DApp no garantiza que el usuario comprenda la transacción ni que la wallet ejecute la misma operación después de un cambio de red o cuenta. El monitor no controla el RPC, no espera eventos reales ni resuelve por completo reorganizaciones. El checkpoint no protege su propio almacenamiento y la administración conserva facultades de gestión de roles.

Antes de operar fuera del laboratorio se priorizan estas medidas:

1. **Gobierno y custodia de privilegios:** separar administrador, seguridad y custodios; proteger la cuenta administradora con un proceso de doble aprobación, suplencia, registro de cambios y revisiones periódicas. Documentar quién puede conceder o revocar cada rol.
2. **Oráculos y dependencias:** validar operadores, procedencia, independencia, vigencia y disponibilidad; establecer un comportamiento seguro ante ausencia o discrepancia de datos; revisar versiones y dependencias antes de cada cambio.
3. **DApp, RPC y monitoreo:** validar red, cuenta, contrato, calldata y permiso inmediatamente antes de firmar; persistir nonces; proteger y supervisar el RPC; almacenar eventos y checkpoint en ubicaciones separadas y tratar reorganizaciones.
4. **Respuesta y recuperación:** mantener runbooks, contactos, responsables y criterios de reanudación; practicar pausa, revisión, restauración y seguimiento antes de autorizar operaciones con activos reales.

La aceptación de una futura operación exige que el comité revise la evidencia de una versión concreta y sus dependencias. Una prueba correcta sustenta únicamente la propiedad, el escenario y los supuestos que fueron examinados.

## 12. Referencias

- Reyes, I. (2026). *Auditoría y recuperación de la bóveda de garantías de CacaoAndes*. Escenario de estudio y laboratorio de la semana 3.
- Reyes, I. (2026). *Verificación de propiedades en contratos inteligentes*. Saber más, semana 3.
- Reyes, I. (2026). *Conclusiones: Seguridad Blockchain y Smart Contracts*. Conclusiones de clase, semana 3.
- Claessen, K., & Hughes, J. (2000). QuickCheck: A lightweight tool for random testing of Haskell programs. *Proceedings of ICFP*, 268–279. https://doi.org/10.1145/351240.351266
- Grieco, G., Song, W., Cygan, A., Feist, J., & Groce, A. (2020). Echidna: Effective, usable, and fast fuzzing for smart contracts. *Proceedings of ISSTA*, 557–560. https://doi.org/10.1145/3395363.3404366
- Jia, Y., & Harman, M. (2011). An analysis and survey of the development of mutation testing. *IEEE Transactions on Software Engineering, 37*(5), 649–678. https://doi.org/10.1109/TSE.2010.62
- Hoare, C. A. R. (1969). An axiomatic basis for computer programming. *Communications of the ACM, 12*(10), 576–580. https://doi.org/10.1145/363235.363259
- Solidity Team. *Security considerations*, versión 0.8.30. https://docs.soliditylang.org/en/v0.8.30/security-considerations.html
- OpenZeppelin. *Contracts 5.x: Utils and Access Control*. https://docs.openzeppelin.com/contracts/5.x/
- Chainlink. *Data Feeds API Reference*. https://docs.chain.link/data-feeds/api-reference
- Ethereum. *EIP-1193: Ethereum Provider JavaScript API*. https://eips.ethereum.org/EIPS/eip-1193
- NIST. (2025). *SP 800-61 Rev. 3: Incident Response Recommendations and Considerations for Cybersecurity Risk Management*. https://csrc.nist.gov/pubs/sp/800/61/r3/final
