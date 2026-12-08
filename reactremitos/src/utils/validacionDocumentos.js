const texto = (valor) => String(valor ?? "").trim();
const enteroPositivo = (valor) => /^\d+$/.test(valor) && Number(valor) > 0 && Number(valor) <= 2147483647;

function fechaValida(valor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor) || valor.startsWith("0000")) return false;
  const fecha = new Date(valor + "T00:00:00Z");
  return Number.isFinite(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

const camposItemNota = { unidad: 50, equipo: 100, serial: 100, usuario: 100, sd: 50 };

function validarCampo(errores, clave, valor, limite, requerido = true) {
  if (requerido && !valor) errores[clave] = "Requerido";
  else if (valor.length > limite) errores[clave] = "Máximo " + limite + " caracteres";
}

export function validarRemito(remito) {
  const errores = {};
  const documento = {
    ...remito,
    numero: texto(remito.numero),
    fecha: texto(remito.fecha),
    destino: texto(remito.destino),
    items: (remito.items ?? []).map((item, i) => {
      const clave = "items[" + i + "].";
      const descripcion = texto(item.descripcion);
      const cantidad = texto(item.cantidad);
      const serial = texto(item.serial);
      const usuario = texto(item.usuario);
      const recibido_por = texto(item.recibido_por);
      validarCampo(errores, clave + "descripcion", descripcion, 65535);
      validarCampo(errores, clave + "serial", serial, 100, false);
      validarCampo(errores, clave + "usuario", usuario, 100, false);
      validarCampo(errores, clave + "recibido_por", recibido_por, 100, false);
      if (!enteroPositivo(cantidad)) errores[clave + "cantidad"] = "Ingresá un entero mayor que cero";

      return { ...item, descripcion, cantidad: Number(cantidad), serial, usuario, recibido_por, detalle: texto(item.detalle) };
    }),
  };
  validarCampo(errores, "numero", documento.numero, 50);
  validarCampo(errores, "destino", documento.destino, 100);
  if (!fechaValida(documento.fecha)) errores.fecha = "Ingresá una fecha válida";
  if (!documento.items.length) errores.items = "Agregá al menos un ítem";
  return { documento, errores };
}

export function validarNota(nota, items) {
  const errores = {};
  const documento = {
    ...nota,
    fecha: texto(nota.fecha),
    dirigidaA: texto(nota.dirigidaA),
    tecnico: texto(nota.tecnico),
    items: items.map((item, i) => {
      const fila = { ...item };
      for (const [campo, limite] of Object.entries(camposItemNota)) {
        fila[campo] = texto(item[campo]);
        validarCampo(errores, "items[" + i + "]." + campo, fila[campo], limite);
      }
      if (fila.unidad && !enteroPositivo(fila.unidad)) errores["items[" + i + "].unidad"] = "Ingresá un entero mayor que cero";
      return fila;
    }),
  };
  validarCampo(errores, "dirigidaA", documento.dirigidaA, 100);
  validarCampo(errores, "tecnico", documento.tecnico, 100);
  if (!fechaValida(documento.fecha)) errores.fecha = "Ingresá una fecha válida";
  if (!enteroPositivo(texto(nota.autorizanteId))) errores.autorizante = "No se pudo identificar al usuario logueado";
  if (!items.length) errores.items = "Agregá al menos un ítem";
  return { documento, errores };
}
