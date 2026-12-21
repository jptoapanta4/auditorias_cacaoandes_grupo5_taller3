import {
  ABI_SOLICITUD,
  denegar,
  enteroDecimal,
  mismaDireccion,
  contieneSecretos,
  hashRegistro,
  claveEvento,
} from './utilidades.mjs';

/** T4. Valida las fuentes de precio y la desviación respecto del spot. */
export function evaluarOraculo(lote, politica, ahora) {
  if (!lote || !politica || lote.activo !== politica.activo) return denegar('ACTIVO');
  if (!Array.isArray(lote.fuentes)) return denegar('FUENTE');
  if (!Number.isSafeInteger(ahora) || ahora <= 0) return denegar('TIEMPO');

  let spot;
  try {
    spot = enteroDecimal(lote.spot);
    if (spot <= 0n) return denegar('PRECIO');
  } catch {
    return denegar('PRECIO');
  }

  if (!politica.fuentes || typeof politica.fuentes !== 'object') return denegar('FUENTE');
  if (!Number.isSafeInteger(politica.decimales) || politica.decimales < 0) return denegar('DECIMALES');
  if (!Number.isSafeInteger(politica.edadMaxima) || politica.edadMaxima < 0) return denegar('TIEMPO');
  if (!Number.isSafeInteger(politica.desviacionBps) || politica.desviacionBps < 0) return denegar('DESVIACION');

  const ids = new Set();
  const grupos = new Set();
  const precios = [];

  for (const fuente of lote.fuentes) {
    if (!fuente || typeof fuente.id !== 'string' || !fuente.id || ids.has(fuente.id) ||
        !Object.hasOwn(politica.fuentes, fuente.id)) return denegar('FUENTE');
    ids.add(fuente.id);

    if (!Number.isSafeInteger(fuente.decimales) || fuente.decimales !== politica.decimales)
      return denegar('DECIMALES');

    let precio;
    try {
      precio = enteroDecimal(fuente.precio);
      if (precio <= 0n) return denegar('PRECIO');
    } catch {
      return denegar('PRECIO');
    }

    if (!Number.isSafeInteger(fuente.actualizado) || fuente.actualizado <= 0 ||
        fuente.actualizado > ahora || ahora - fuente.actualizado > politica.edadMaxima)
      return denegar('VIGENCIA');

    const grupo = politica.fuentes[fuente.id];
    if (typeof grupo !== 'string' || !grupo) return denegar('FUENTE');
    grupos.add(grupo);
    precios.push(precio);
  }

  const minimo = Number.isSafeInteger(politica.minimoFuentes) && politica.minimoFuentes > 0
    ? politica.minimoFuentes : 2;
  if (precios.length < minimo || grupos.size < 2) return denegar('QUORUM');

  let menor = precios[0];
  let mayor = precios[0];
  let suma = 0n;
  for (const precio of precios) {
    if (precio < menor) menor = precio;
    if (precio > mayor) mayor = precio;
    suma += precio;
  }

  const tolerancia = BigInt(politica.desviacionBps);
  if ((mayor - menor) * 10000n > menor * tolerancia) return denegar('DESACUERDO');

  const referencia = suma / BigInt(precios.length);
  const diferenciaSpot = spot >= referencia ? spot - referencia : referencia - spot;
  if (diferenciaSpot * 10000n > referencia * tolerancia) return denegar('DESVIACION');

  return { permitido: true, codigo: 'OK', precioReferencia: referencia.toString() };
}

/** T5. Decodifica la instrucción real y la compara con el contexto e intención. */
export function validarSolicitud(solicitud, politica, ahora) {
  const esObjeto = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  if (!esObjeto(solicitud) || !esObjeto(politica)) return denegar('ESTRUCTURA');
  if (contieneSecretos(solicitud)) return denegar('SECRETOS');

  if (typeof solicitud.origen !== 'string' || solicitud.origen !== politica.origen)
    return denegar('ORIGEN');
  if (!Number.isSafeInteger(solicitud.chainId) || solicitud.chainId !== politica.chainId)
    return denegar('RED');
  if (!mismaDireccion(solicitud.cuenta, politica.cuenta)) return denegar('CUENTA');
  if (!Number.isSafeInteger(ahora) || !Number.isSafeInteger(solicitud.vence) || solicitud.vence <= ahora)
    return denegar('VENCIDA');
  if (typeof solicitud.nonce !== 'string' || !solicitud.nonce ||
      !Array.isArray(politica.noncesUsados) || politica.noncesUsados.includes(solicitud.nonce))
    return denegar('NONCE');

  const esBoveda = mismaDireccion(solicitud.destino, politica.boveda);
  const esToken = mismaDireccion(solicitud.destino, politica.token);
  if (!esBoveda && !esToken) return denegar('DESTINO');

  let transaccion;
  let calldataCanonico;
  let valor;
  try {
    if (typeof solicitud.datos !== 'string' || !/^0x(?:[0-9a-fA-F]{2})+$/.test(solicitud.datos))
      return denegar('DATOS');
    transaccion = ABI_SOLICITUD.parseTransaction({ data: solicitud.datos });
    if (!transaccion) return denegar('DATOS');
    calldataCanonico = ABI_SOLICITUD.encodeFunctionData(transaccion.name, [...transaccion.args]);
    if (calldataCanonico.toLowerCase() !== solicitud.datos.toLowerCase()) return denegar('DATOS');
    valor = enteroDecimal(solicitud.valor);
  } catch {
    return denegar('DATOS');
  }

  const accion = transaccion.name;
  const intencion = solicitud.intencion;
  const intencionValida = esObjeto(intencion);

  if (accion === 'depositar') {
    if (!esBoveda) return denegar('ACCION');
    let maximo;
    try { maximo = enteroDecimal(politica.maximoDeposito); } catch { return denegar('DATOS'); }
    if (valor <= 0n || valor > maximo) return denegar('VALOR');
    if (!intencionValida || intencion.accion !== accion || intencion.cantidad !== valor.toString())
      return denegar('INTENCION');
    return {
      permitido: true,
      codigo: 'OK',
      resumen: { red: solicitud.chainId, cuenta: solicitud.cuenta, destino: solicitud.destino,
        accion, valorWei: valor.toString(), cantidad: valor.toString(), spender: null },
    };
  }

  if (accion === 'retirarTodo') {
    if (!esBoveda) return denegar('ACCION');
    if (valor !== 0n) return denegar('VALOR');
    if (!intencionValida || intencion.accion !== accion || intencion.cantidad !== '0')
      return denegar('INTENCION');
    return {
      permitido: true,
      codigo: 'OK',
      resumen: { red: solicitud.chainId, cuenta: solicitud.cuenta, destino: solicitud.destino,
        accion, valorWei: '0', cantidad: '0', spender: null },
    };
  }

  if (accion === 'approve') {
    if (!esToken) return denegar('ACCION');
    if (valor !== 0n) return denegar('VALOR');
    const spender = transaccion.args[0];
    const cantidad = BigInt(transaccion.args[1]);
    let maximo;
    try { maximo = enteroDecimal(politica.maximoAprobacion); } catch { return denegar('DATOS'); }
    if (!mismaDireccion(spender, politica.spender)) return denegar('SPENDER');
    if (cantidad <= 0n || cantidad > maximo) return denegar('APROBACION');
    if (!intencionValida || intencion.accion !== accion ||
        intencion.cantidad !== cantidad.toString() || !mismaDireccion(intencion.spender, spender))
      return denegar('INTENCION');
    return {
      permitido: true,
      codigo: 'OK',
      resumen: { red: solicitud.chainId, cuenta: solicitud.cuenta, destino: solicitud.destino,
        accion, valorWei: '0', cantidad: cantidad.toString(), spender },
    };
  }

  return denegar('DATOS');
}

/** T6. Filtra logs confirmados, deduplica y correlaciona señales críticas. */
export function clasificarEventos(eventos, politica) {
  if (!Array.isArray(eventos) || !politica || typeof politica !== 'object')
    return { procesados: 0, alertas: [], incidentes: [] };

  const vistos = new Set();
  const elegibles = [];
  for (const evento of eventos) {
    if (!evento || evento.removed === true || evento.chainId !== politica.chainId ||
        !mismaDireccion(evento.contrato, politica.contrato) ||
        !Number.isSafeInteger(evento.bloque) || !Number.isSafeInteger(evento.logIndex) ||
        !Number.isSafeInteger(politica.cabeza) || evento.bloque > politica.cabeza ||
        politica.cabeza - evento.bloque + 1 < politica.confirmaciones ||
        typeof evento.txHash !== 'string') continue;

    const clave = claveEvento(evento);
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    elegibles.push({ evento, clave });
  }

  elegibles.sort((a, b) => a.evento.bloque - b.evento.bloque ||
    a.evento.logIndex - b.evento.logIndex || a.clave.localeCompare(b.clave));

  const alertas = [];
  const emitir = (evento, clave, codigo, severidad) => alertas.push({
    clave, codigo, severidad, bloque: evento.bloque, contrato: evento.contrato,
    responsable: 'Equipo de respuesta', procedimiento: 'docs/RESPUESTA.md',
  });

  const cambios = Array.isArray(politica.cambios) ? politica.cambios : [];
  for (const { evento, clave } of elegibles) {
    if (evento.tipo === 'Pausa') {
      if (mismaDireccion(evento.actor, politica.pausador)) emitir(evento, clave, 'PAUSA', 'MEDIA');
      else emitir(evento, clave, 'PAUSA_NO_AUTORIZADA', 'CRITICA');
    } else if (evento.tipo === 'Actualizacion') {
      const aprobada = cambios.some(c => c && mismaDireccion(evento.actor, c.actor) &&
        typeof evento.txHash === 'string' && typeof c.txHash === 'string' &&
        evento.txHash.toLowerCase() === c.txHash.toLowerCase() &&
        Number.isSafeInteger(c.desde) && Number.isSafeInteger(c.hasta) &&
        evento.bloque >= c.desde && evento.bloque <= c.hasta);
      if (!aprobada) emitir(evento, clave, 'ACTUALIZACION_NO_APROBADA', 'CRITICA');
    } else if (evento.tipo === 'RolConcedido' && evento.rol === 'ADMIN' &&
      !mismaDireccion(evento.actor, politica.administrador)) {
      emitir(evento, clave, 'ESCALAMIENTO', 'CRITICA');
    } else if (evento.tipo === 'Transferencia') {
      try {
        if (enteroDecimal(evento.cantidad) > enteroDecimal(politica.umbralTransferencia))
          emitir(evento, clave, 'TRANSFERENCIA_ALTA', 'ALTA');
      } catch {
        // Una cantidad malformada no genera una alerta cuantitativa bajo este contrato.
      }
    }
  }

  const actualizaciones = alertas.filter(x => x.codigo === 'ACTUALIZACION_NO_APROBADA');
  const escalaciones = alertas.filter(x => x.codigo === 'ESCALAMIENTO');
  const incidentes = [];
  for (const actualizacion of actualizaciones) {
    for (const escalamiento of escalaciones) {
      if (Math.abs(actualizacion.bloque - escalamiento.bloque) <= politica.ventanaBloques) {
        incidentes.push({
          severidad: 'CRITICA',
          evidencias: [actualizacion.clave, escalamiento.clave],
          accion: 'Preservar evidencia y solicitar pausa autorizada',
          responsable: 'Equipo de respuesta',
          procedimiento: 'docs/RESPUESTA.md',
        });
      }
    }
  }

  return { procesados: elegibles.length, alertas, incidentes };
}

/** T7. Verifica la secuencia de hashes frente a un checkpoint independiente. */
export function verificarBitacora(registros, checkpoint) {
  if (!Array.isArray(registros) || !checkpoint || !Number.isSafeInteger(checkpoint.cantidad) ||
      checkpoint.cantidad < 0 || registros.length !== checkpoint.cantidad)
    return { valida: false, codigo: 'LONGITUD' };

  let anterior = '0'.repeat(64);
  for (let indice = 0; indice < registros.length; indice++) {
    const registro = registros[indice];
    if (!registro || !Object.hasOwn(registro, 'evento') || registro.indice !== indice || registro.anterior !== anterior)
      return { valida: false, codigo: 'CADENA' };
    const calculado = hashRegistro(indice, anterior, registro.evento);
    if (registro.hash !== calculado) return { valida: false, codigo: 'CADENA' };
    anterior = registro.hash;
  }

  if (checkpoint.ultimoHash !== anterior) return { valida: false, codigo: 'CHECKPOINT' };
  return { valida: true, codigo: 'OK' };
}
