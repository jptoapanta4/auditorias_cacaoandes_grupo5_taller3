# Estado de verificación de esta copia preparada

## Requisitos oficiales

El repositorio requiere Node.js 24 o posterior compatible. El lockfile fija Hardhat 3.0.9, ethers 6.15.0, solc 0.8.30 y OpenZeppelin Contracts 5.4.0. La validación oficial debe realizarse desde una carpeta limpia con `npm ci --ignore-scripts`.

La aceptación técnica requiere ocho pruebas base y 53 comprobaciones de actividad: 16 de auditoría, 10 de oráculos, 14 de DApp, 8 de monitor y 5 de bitácora. El objetivo es completar 61 pruebas automáticas.

## Preparación actual

En el entorno usado para preparar esta copia se observó Node.js `v22.16.0`, inferior al requisito. El intento de instalación con `npm ci --ignore-scripts` no pudo descargar dependencias porque no se resolvió `registry.npmjs.org`. Por esta razón no se ejecutaron la compilación con Hardhat/solc, el despliegue en EVM, la demostración completa, los recibos ni la suite oficial de 61 pruebas.

Sí se realizaron:

- Revisión estática de `BovedaSegura.sol`, `BovedaVulnerable.sol`, receptores y contratos del laboratorio.
- Comprobación de sintaxis JavaScript de `src/actividad.mjs` con `node --check`.
- Pruebas auxiliares de T4–T7 con los datos de `datos/escenarios.json`. Para decodificación ABI se utilizó temporalmente un adaptador local de prueba, no ethers 6.15.0. Ese adaptador no forma parte de la entrega y sus resultados no sustituyen las pruebas oficiales.

## Pasos obligatorios en el equipo de ejecución

Desde la raíz del proyecto:

```sh
node --version
npm --version
npm ci --ignore-scripts
node scripts/diagnostico.mjs
node scripts/compilar.mjs
node scripts/ejecutar.mjs --grupo=auditoria
node scripts/ejecutar.mjs --grupo=oraculos
node scripts/ejecutar.mjs --grupo=dapp
node scripts/ejecutar.mjs --grupo=monitor
node scripts/ejecutar.mjs --grupo=bitacora
node scripts/ejecutar.mjs
node --test test/*.test.mjs
```

La versión exacta de Node.js, fecha, resultados, hashes, direcciones y recibos deben registrarse después de esa ejecución. Los archivos de evidencia deben provenir de una misma sesión. No registrar 61/61 como resultado hasta observarlo en la terminal.

## Límites

La EVM es local y en memoria; los feeds, solicitudes y logs del monitor son entradas preparadas. No se conecta una wallet ni una red productiva. Las pruebas son deterministas y no constituyen una auditoría formal exhaustiva ni una garantía de ausencia de vulnerabilidades.
