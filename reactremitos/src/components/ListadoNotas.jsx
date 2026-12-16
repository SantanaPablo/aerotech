import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownToLine, ArrowUpFromLine, Check, ChevronLeft, ChevronRight, Clock, Eye, Plus, RefreshCw, Search,
} from "lucide-react";
import { apiGet, apiPatch, hasRol } from "../utils/api";

const TAMANO_PAGINA = 10;
const FILTROS_INICIALES = { texto: "", estado: "", tipoNota: "", desde: "", hasta: "" };
const campo = "h-10 min-w-0 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-200";
const botonPagina = "grid h-9 w-9 place-items-center rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40";
const estaAprobada = (nota) => nota.recibido;
const claveNota = (nota) => nota.tipo + "-" + nota.id;
const nombreAutorizante = (nota) => typeof nota.autorizante === "string" ? nota.autorizante : nota.autorizante?.nombre;

function fechaVisible(fecha) {
  const [anio, mes, dia] = (fecha ?? "").slice(0, 10).split("-");
  return dia ? dia + "/" + mes + "/" + anio : "—";
}

function EstadoNota({ aprobada }) {
  if (aprobada == null) return <span>Estado no informado</span>;
  const Icono = aprobada ? Check : Clock;

  return (
    <span className={"inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold " + (aprobada ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900")}>
      <Icono size={13} aria-hidden="true" /> {aprobada ? "Aprobada" : "Pendiente"}
    </span>
  );
}

function AccionesNota({ nota, enlace, puedeAprobar, aprobando, aprobar }) {
  return (
    <div className="inline-flex w-max items-center gap-2 whitespace-nowrap">
      <Link to={enlace} aria-label={"Ver nota " + nota.id} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-sky-50 px-3 text-sm font-semibold text-sky-800 hover:bg-sky-100">
        <Eye size={16} aria-hidden="true" /> Ver
      </Link>
      {puedeAprobar && estaAprobada(nota) === false && (
        <button
          type="button"
          aria-label={"Aprobar nota " + nota.id}
          disabled={aprobando !== null}
          onClick={() => aprobar(nota)}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-60"
        >
          <Check size={16} aria-hidden="true" /> {aprobando === claveNota(nota) ? "Aprobando…" : "Aprobar"}
        </button>
      )}
    </div>
  );
}

async function cargarNotas(prefijo, tipo) {
  if (tipo) return (await apiGet("/api" + prefijo + "/Notas" + tipo) ?? []).map((nota) => ({ ...nota, tipo }));

  const grupos = await Promise.all(["Entrada", "Salida"].map((tipoNota) => cargarNotas(prefijo, tipoNota)));
  return grupos.flat().filter((nota) => estaAprobada(nota) === false);
}

export default function ListadoNotas({ tipo, usuario, hangares }) {
  const pendientes = !tipo;
  const esEntrada = tipo === "Entrada";
  const seccion = esEntrada ? "Entradas" : "Salidas";
  const titulo = pendientes
    ? (hangares ? "Pendientes Hangares" : "Pendientes de aprobación")
    : (hangares ? seccion + " Hangares" : "Notas de " + tipo);
  const prefijo = hangares ? "/hangares" : "";
  const ruta = prefijo + "/" + seccion.toLowerCase();
  const IconoTitulo = pendientes ? Clock : (esEntrada ? ArrowDownToLine : ArrowUpFromLine);
  const puedeAprobar = hasRol("Admin") || (hangares && hasRol("Hangares"));
  const puedeCrear = !pendientes && hasRol("Admin", "Tecnico", "Hangares");

  const [consulta, setConsulta] = useState(null);
  const [intento, setIntento] = useState(0);
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [pagina, setPagina] = useState(1);
  const [aprobando, setAprobando] = useState(null);
  const [aviso, setAviso] = useState(null);

  useEffect(() => {
    if (aprobando !== null) return;

    let vigente = true;
    cargarNotas(prefijo, tipo)
      .then((datos) => { if (vigente) setConsulta({ datos }); })
      .catch(() => { if (vigente) setConsulta({ error: true }); });
    return () => { vigente = false; };
  }, [prefijo, tipo, intento, aprobando]);

  useEffect(() => {
    function actualizarAlVolver() {
      if (document.visibilityState === "visible") setIntento((anterior) => anterior + 1);
    }

    window.addEventListener("focus", actualizarAlVolver);
    document.addEventListener("visibilitychange", actualizarAlVolver);
    return () => {
      window.removeEventListener("focus", actualizarAlVolver);
      document.removeEventListener("visibilitychange", actualizarAlVolver);
    };
  }, []);

  const texto = filtros.texto.trim().toLocaleLowerCase("es-AR");
  const filtrosActivos = Boolean(texto || filtros.estado || filtros.tipoNota || filtros.desde || filtros.hasta);
  const rangoInvalido = Boolean(filtros.desde && filtros.hasta && filtros.desde > filtros.hasta);

  const resultados = useMemo(() => {
    const coincide = (valor) => String(valor ?? "").toLocaleLowerCase("es-AR").includes(texto);
    return (consulta?.datos ?? []).filter((nota) => {
      const fecha = (nota.fecha ?? "").slice(0, 10);
      const estado = nota.recibido == null ? "desconocido" : estaAprobada(nota) ? "aprobada" : "pendiente";
      return (!filtros.estado || filtros.estado === estado)
        && (!filtros.tipoNota || filtros.tipoNota === nota.tipo)
        && (!filtros.desde || fecha >= filtros.desde)
        && (!filtros.hasta || (fecha && fecha <= filtros.hasta))
        && (!texto || [nota.id, nota.dirigidaA, nota.tecnico, nombreAutorizante(nota), nota.tipo].some(coincide)
          || nota.items?.some((item) => [item.equipo, item.usuario, item.serial, item.sd].some(coincide)));
    }).sort((primera, segunda) => {
      const porFecha = pendientes ? (segunda.fecha ?? "").localeCompare(primera.fecha ?? "") : 0;
      return porFecha || segunda.id - primera.id;
    });
  }, [consulta, filtros.estado, filtros.tipoNota, filtros.desde, filtros.hasta, pendientes, texto]);

  const paginas = Math.ceil(resultados.length / TAMANO_PAGINA);
  const paginaActual = Math.min(pagina, Math.max(1, paginas));
  const inicio = (paginaActual - 1) * TAMANO_PAGINA;
  const visibles = resultados.slice(inicio, inicio + TAMANO_PAGINA);

  function actualizarFiltros(siguientes) {
    setFiltros(siguientes);
    setPagina(1);
  }

  const verNota = (nota) => prefijo + "/" + nota.tipo.toLowerCase() + "s/vernota" + nota.tipo.toLowerCase() + "/" + nota.id;

  async function aprobar(notaElegida) {
    if (aprobando !== null) return;

    const clave = claveNota(notaElegida);
    setAprobando(clave);
    setAviso(null);
    try {
      await apiPatch("/api" + prefijo + "/Notas" + notaElegida.tipo + "/" + notaElegida.id + "/aprobar");
    } catch {
      setAviso({ error: true, texto: "No se pudo aprobar la nota. Volvé a intentarlo." });
      setAprobando(null);
      return;
    }

    setConsulta((actual) => ({
      datos: pendientes ? actual.datos.filter((nota) => claveNota(nota) !== clave) : actual.datos.map((nota) => claveNota(nota) === clave ? {
        ...nota,
        recibido: true,
      } : nota),
    }));

    setAviso({ texto: "Nota aprobada." });
    setAprobando(null);
  }

  return (
    <section aria-labelledby="titulo-notas" className="mx-auto max-w-6xl">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className={"hidden h-12 w-12 shrink-0 place-items-center rounded-xl sm:grid " + (pendientes ? "bg-amber-100 text-amber-900" : (esEntrada ? "bg-sky-100 text-sky-800" : "bg-violet-100 text-violet-800"))}>
            <IconoTitulo size={23} aria-hidden="true" />
          </span>
          <h1 id="titulo-notas" className="text-3xl font-semibold tracking-tight text-slate-900">{titulo}</h1>
        </div>
        {pendientes && (
          <button
            type="button"
            disabled={aprobando !== null}
            onClick={() => setIntento((anterior) => anterior + 1)}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw size={17} aria-hidden="true" /> Actualizar
          </button>
        )}
        {puedeCrear && (
          <Link to={ruta + "/crearnota" + tipo.toLowerCase()} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-sky-800 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-sky-900">
            <Plus size={18} aria-hidden="true" /> Nueva nota de {tipo.toLowerCase()}
          </Link>
        )}
      </header>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div role="search" aria-label="Filtrar notas" className="border-b border-slate-200 p-4 sm:p-5">
          <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(12rem,1fr)_repeat(3,minmax(8rem,auto))]">
            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-slate-700">
              Buscar notas
              <span className="relative">
                <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-3 text-slate-500" />
                <input type="search" value={filtros.texto} onChange={(event) => actualizarFiltros({ ...filtros, texto: event.target.value })} placeholder="Número, destino, técnico, equipo o serial" className={campo + " pl-9"} />
              </span>
            </label>
            {pendientes ? (
              <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-slate-700">
                Tipo de nota
                <select value={filtros.tipoNota} onChange={(event) => actualizarFiltros({ ...filtros, tipoNota: event.target.value })} className={campo}>
                  <option value="">Todas</option>
                  <option value="Entrada">Entradas</option>
                  <option value="Salida">Salidas</option>
                </select>
              </label>
            ) : (
            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-slate-700">
              Estado
              <select value={filtros.estado} onChange={(event) => actualizarFiltros({ ...filtros, estado: event.target.value })} className={campo}>
                <option value="">Todos</option>
                <option value="pendiente">Pendientes</option>
                <option value="aprobada">Aprobadas</option>
              </select>
            </label>
            )}
            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-slate-700">
              Desde
              <input type="date" value={filtros.desde} aria-invalid={rangoInvalido} aria-describedby={rangoInvalido ? "rango-notas" : undefined} onChange={(event) => actualizarFiltros({ ...filtros, desde: event.target.value })} className={campo} />
            </label>
            <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-slate-700">
              Hasta
              <input type="date" value={filtros.hasta} aria-invalid={rangoInvalido} aria-describedby={rangoInvalido ? "rango-notas" : undefined} onChange={(event) => actualizarFiltros({ ...filtros, hasta: event.target.value })} className={campo} />
            </label>
          </div>
          {rangoInvalido && <p id="rango-notas" role="alert" className="mt-2 text-sm text-rose-800">La fecha Desde debe ser anterior o igual a Hasta.</p>}
          {filtrosActivos && <button type="button" onClick={() => actualizarFiltros(FILTROS_INICIALES)} className="mt-2 min-h-9 rounded-lg px-2 text-sm font-semibold text-sky-800 hover:bg-sky-50">Limpiar filtros</button>}
        </div>

        {aviso && <p role={aviso.error ? "alert" : "status"} className={"border-b px-4 py-3 text-sm " + (aviso.error ? "border-rose-100 bg-rose-50 text-rose-800" : "border-emerald-100 bg-emerald-50 text-emerald-800")}>{aviso.texto}</p>}
        {!consulta && <p role="status" className="p-8 text-center text-sm text-slate-600">Cargando notas…</p>}
        {consulta?.error && (
          <div role="alert" className="p-8 text-center">
            <p className="mb-3 text-sm text-rose-800">No pudimos cargar las notas.</p>
            <button type="button" onClick={() => { setConsulta(null); setIntento(intento + 1); }} className="min-h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50">Reintentar</button>
          </div>
        )}
        {consulta?.datos && !rangoInvalido && (
          visibles.length === 0 ? (
            <p role="status" className="p-8 text-center text-sm text-slate-600">{filtrosActivos ? "No hay notas que coincidan con los filtros." : (pendientes ? "No hay notas pendientes de aprobación." : "Todavía no hay notas en este sector.")}</p>
          ) : (
            <>
              <ul className="divide-y divide-slate-200 md:hidden">
                {visibles.map((nota) => (
                  <li key={claveNota(nota)} className="space-y-3 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-semibold text-slate-900">{pendientes ? nota.tipo : "Nota"} #{nota.id}</h2>
                      {!pendientes && <EstadoNota aprobada={estaAprobada(nota)} />}
                    </div>
                    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm text-slate-700">
                      <dt className="text-slate-500">Fecha</dt><dd>{fechaVisible(nota.fecha)}</dd>
                      <dt className="text-slate-500">Dirigida a</dt><dd className="break-words">{nota.dirigidaA || "—"}</dd>
                      <dt className="text-slate-500">Técnico</dt><dd className="break-words">{nota.tecnico || "—"}</dd>
                      <dt className="text-slate-500">Autorizante</dt><dd className="break-words">{nombreAutorizante(nota) || "—"}</dd>
                    </dl>
                    <AccionesNota nota={nota} enlace={verNota(nota)} puedeAprobar={puedeAprobar} aprobando={aprobando} aprobar={aprobar} />
                  </li>
                ))}
              </ul>
              <div className="hidden overflow-x-auto md:block">
                <table aria-label={titulo} className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
                    <tr>
                      {["Nota", "Fecha", "Dirigida a", "Técnico", "Autorizante", ...(!pendientes ? ["Estado"] : []), "Acciones"].map((columna) => <th key={columna} scope="col" className="px-3 py-3 first:pl-5 last:pr-5">{columna}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibles.map((nota) => (
                      <tr key={claveNota(nota)} className="text-slate-700 hover:bg-slate-50 focus-within:bg-slate-50">
                        <th scope="row" className="whitespace-nowrap py-3 pl-5 pr-3 font-semibold text-slate-900">
                          {pendientes && <span className={"mr-2 rounded-md px-2 py-1 text-xs " + (nota.tipo === "Entrada" ? "bg-sky-100 text-sky-900" : "bg-violet-100 text-violet-900")}>{nota.tipo}</span>}#{nota.id}
                        </th>
                        <td className="whitespace-nowrap px-3 py-3 tabular-nums">{fechaVisible(nota.fecha)}</td>
                        <td className="px-3 py-3">{nota.dirigidaA || "—"}</td>
                        <td className="px-3 py-3">{nota.tecnico || "—"}</td>
                        <td className="px-3 py-3">{nombreAutorizante(nota) || "—"}</td>
                        {!pendientes && <td className="px-3 py-3"><EstadoNota aprobada={estaAprobada(nota)} /></td>}
                        <td className="w-px whitespace-nowrap py-3 pl-3 pr-5">
                          <AccionesNota nota={nota} enlace={verNota(nota)} puedeAprobar={puedeAprobar} aprobando={aprobando} aprobar={aprobar} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 sm:px-5">
                <p role="status" className="text-sm tabular-nums text-slate-600">{inicio + 1}–{inicio + visibles.length} de {resultados.length} {resultados.length === 1 ? "nota" : "notas"}</p>
                {paginas > 1 && (
                  <nav aria-label="Páginas de notas" className="flex items-center gap-2 text-sm text-slate-700">
                    <button type="button" aria-label="Página anterior" disabled={paginaActual === 1} onClick={() => setPagina(paginaActual - 1)} className={botonPagina}><ChevronLeft size={17} aria-hidden="true" /></button>
                    <span className="tabular-nums">{paginaActual} / {paginas}</span>
                    <button type="button" aria-label="Página siguiente" disabled={paginaActual === paginas} onClick={() => setPagina(paginaActual + 1)} className={botonPagina}><ChevronRight size={17} aria-hidden="true" /></button>
                  </nav>
                )}
              </footer>
            </>
          )
        )}
      </div>
    </section>
  );
}
