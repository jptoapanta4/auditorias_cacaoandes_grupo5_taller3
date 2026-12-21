# Evidencias de la ejecución final

Esta carpeta está preparada para recibir los archivos generados por una ejecución oficial con Node.js 24 y las dependencias fijadas del `package-lock.json`.

No se incluyen JSON simulados: los recibos, direcciones, hashes y checkpoints deben corresponder a una misma sesión real de la EVM local.

Después de ejecutar correctamente `node scripts/ejecutar.mjs` y `node --test test/*.test.mjs`, copiar desde `salidas/`:

- `resultados.json`
- `demostracion.json`
- `recibos.json`
- `alertas.json`
- `bitacora.json`
- `checkpoint.json`

Guardar también `pruebas.txt` con la salida de `node --test --test-reporter=tap test/*.test.mjs`. No incluir `node_modules`, `artifacts`, `cache`, claves privadas ni secretos.
