import Swal from "sweetalert2";

export function avisoFormulario(icono, titulo, texto) {
  return Swal.fire({
    icon: icono,
    title: titulo,
    text: texto,
    confirmButtonText: "Aceptar",
    confirmButtonColor: "#075985",
  });
}

export function mensajeErrorGuardado(error, alternativo) {
  try {
    const respuesta = JSON.parse(error.message);
    const mensajes = Object.values(respuesta.errors ?? {}).flat();
    return mensajes.length ? mensajes.join(" ") : (respuesta.mensaje ?? alternativo);
  } catch {
    return alternativo;
  }
}
