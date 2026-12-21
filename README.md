# CacaoAndes - Auditoría y protección integral de la bóveda de garantías

Autor del material: Iván Reyes · Seguridad Blockchain y Smart Contracts · Semana 3

Esta copia contiene la implementación de las siete tareas del laboratorio: tres correcciones Solidity (T1-T3) y cuatro políticas JavaScript (T4-T7). La resolución toma el procedimiento de MediRuta como referencia metodológica y conserva la estructura, contrato de datos y pruebas del repositorio CacaoAndes.

## Requisitos y dependencias

- Node.js 24 o posterior compatible (el material docente indica 24.22.1 como versión verificada).
- npm.
- Acceso inicial al registro npm para instalar las versiones fijadas por `package-lock.json`.
- Hardhat 3.0.9, ethers 6.15.0, solc 0.8.30 y OpenZeppelin Contracts 5.4.0.

La práctica utiliza una EVM local en memoria, `chainId` 31337 y compilador Solidity 0.8.30 con objetivo Shanghai. No requiere RPC externo, wallet personal, fondos reales ni claves del estudiante.

## Instalación y diagnóstico

Desde la carpeta que contiene `package.json`:

```sh
node --version
npm --version
npm ci --ignore-scripts
node scripts/diagnostico.mjs
node scripts/compilar.mjs
```

El diagnóstico debe aprobar las ocho pruebas base. `npm ci --ignore-scripts` respeta las versiones exactas del lockfile.

## Tareas implementadas

| Tarea | Archivo | Implementación |
|---|---|---|
| T1 | `contracts/BovedaSegura.sol` | Rechazo de depósito cero, registro de saldo/obligación y evento. |
| T2 | `contracts/BovedaSegura.sol` | Retiro con Checks-Effects-Interactions, `nonReentrant` y comprobación de transferencia. |
| T3 | `contracts/BovedaSegura.sol` | Autorización de pausa/reanudación mediante `PAUSADOR`. |
| T4 | `src/actividad.mjs` | Validación de fuentes, decimales, vigencia, quorum y desviaciones de precio. |
| T5 | `src/actividad.mjs` | Decodificación de calldata y validación del contexto y la intención previa a la firma. |
| T6 | `src/actividad.mjs` | Filtrado, confirmaciones, deduplicación, clasificación y correlación de eventos. |
| T7 | `src/actividad.mjs` | Validación de secuencia SHA-256 y comparación con checkpoint. |

No se deben modificar las pruebas, los receptores, la versión vulnerable ni las políticas para forzar aprobaciones.

## Comprobaciones por grupos

```sh
node scripts/ejecutar.mjs --grupo=auditoria
node scripts/ejecutar.mjs --grupo=oraculos
node scripts/ejecutar.mjs --grupo=dapp
node scripts/ejecutar.mjs --grupo=monitor
node scripts/ejecutar.mjs --grupo=bitacora
```

| Grupo | Pruebas previstas |
|---|---:|
| auditoria | 16 |
| oraculos | 10 |
| dapp | 14 |
| monitor | 8 |
| bitacora | 5 |
| Actividad | 53 |
| Base | 8 |
| **Total** | **61** |

## Validación final y evidencias

Cuando todos los grupos estén correctos, ejecutar:

```sh
node scripts/ejecutar.mjs
node --test test/*.test.mjs
node --test --test-reporter=tap test/*.test.mjs > pruebas.txt
```

La ejecución completa genera los archivos JSON en `salidas/`. Copiar desde una misma sesión a `evidencias/`:

```text
resultados.json
demostracion.json
recibos.json
alertas.json
bitacora.json
checkpoint.json
pruebas.txt
```

La carpeta `evidencias/README.md` contiene la lista de archivos y las precauciones de custodia. No se deben crear JSON de ejemplo y presentarlos como salidas reales. No incluir `node_modules`, `artifacts`, `cache`, claves privadas ni secretos.

## Lectura de resultados y límites

La versión vulnerable permite reproducir la reentrada, la pausa pública y el depósito de cero. Una prueba positiva de reproducción en esa versión confirma el defecto esperado; no indica que el contrato sea apto para operar.

La versión segura busca conservar dos invariantes: la suma de saldos de los titulares de prueba coincide con `totalObligaciones`, y el balance ETH de la bóveda es suficiente para respaldar dichas obligaciones. Las políticas de oráculo, DApp y monitor se ejecutan con datos preparados; los eventos del monitor no provienen de los recibos locales. La función de solicitudes no firma ni consume nonces. El checkpoint es una referencia de confianza que debe custodiarse por separado.

El estado real de compilación y pruebas de esta copia se documenta en `docs/VERIFICACION.md`. La suite oficial debe ejecutarse con Node.js 24 y dependencias instaladas antes de informar resultados de aceptación.
