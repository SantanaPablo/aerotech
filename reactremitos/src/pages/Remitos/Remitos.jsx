import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, ChevronLeft, ChevronRight, Eye, FileText, Pencil, Plus, Search } from "lucide-react";
import { apiGet, hasRol } from "../../utils/api";

const POR_PAGINA = 10;
const FILTROS_VACIOS = { texto: "", desde: "", hasta: "" };
const campo = "h-10 min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-200";

function fechaVisible(fecha) {
  const [anio, mes, dia] = (fecha ?? "").slice(0, 10).split("-");
  return dia ? dia + "/" + mes + "/" + anio : "—";
}

function Acciones({ remito, base, puedeEditar }) {
  return (
    <div className="inline-flex w-max items-center gap-2 whitespace-nowrap">
      <Link
        to={base + "/verremito/" + remito.id}
        aria-label={"Ver remito " + remito.numero}
        className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-sky-50 px-3 text-sm font-semibold text-sky-800 hover:bg-sky-100 focus-visible:outline-sky-700"
      >
        <Eye size={16} aria-hidden="true" /> Ver
      </Link>
      {puedeEditar && (
        <Link
          to={base + "/editarremito/" + remito.id}
          aria-label={"Editar remito " + remito.numero}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-sky-700"
        >
          <Pencil size={15} aria-hidden="true" /> Editar
        </Link>
      )}
    </div>
  );
}

export default function Remitos({ hangares = false }) {
  const base = hangares ? "/hangares/remitos" : "/remitos";
  const api = hangares ? "/api/hangares/Remitos" : "/api/Remitos";
  const titulo = hangares ? "Remitos Hangares" : "Remitos";
  const puedeEditar = hasRol("Admin");
  const puedeCrear = puedeEditar || (hangares && hasRol("Hangares"));
  const [consulta, setConsulta] = useState(null);
  const [intento, setIntento] = useState(0);
  const [filtros, setFiltros] = useState(FILTROS_VACIOS);
  const [pagina, setPagina] = useState(1);

  useEffect(() => {
    let vigente = true;

    apiGet(api)
      .then((datos) => {
        if (vigente) setConsulta({ api, intento, datos });
      })
      .catch(() => {
        if (vigente) setConsulta({ api, intento, error: true });
      });

    return () => { vigente = false; };
  }, [api, intento]);

  const actual = consulta?.api === api && consulta.intento === intento ? consulta : null;
  const texto = filtros.texto.trim().toLocaleLowerCase("es-AR");
  const filtrosActivos = Boolean(texto || filtros.desde || filtros.hasta);
  const rangoInvalido = Boolean(filtros.desde && filtros.hasta && filtros.desde > filtros.hasta);

  const resultados = useMemo(() => {
    const coincide = (valor) => String(valor ?? "").toLocaleLowerCase("es-AR").includes(texto);
    return (actual?.datos ?? [])
      .filter((remito) => {
        const fecha = (remito.fecha ?? "").slice(0, 10);
        return (!filtros.desde || fecha >= filtros.desde)
          && (!filtros.hasta || fecha <= filtros.hasta)
          && (!texto || [remito.numero, remito.destino].some(coincide)
            || remito.items?.some((item) => [item.descripcion, item.serial, item.usuario].some(coincide)));
      })
      .sort((a, b) => (b.fecha ?? "").localeCompare(a.fecha ?? "") || b.id - a.id);
  }, [actual, texto, filtros.desde, filtros.hasta]);

  const paginas = Math.ceil(resultados.length / POR_PAGINA);
  const paginaActual = Math.min(pagina, Math.max(1, paginas));
  const inicio = (paginaActual - 1) * POR_PAGINA;
  const visibles = resultados.slice(inicio, inicio + POR_PAGINA);

  function actualizarFiltros(siguientes) {
    setFiltros(siguientes);
    setPagina(1);
  }

  return (
    <section aria-labelledby="titulo-remitos" className="mx-auto max-w-6xl">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="hidden h-12 w-12 shrink-0 place-items-center rounded-xl bg-sky-100 text-sky-800 sm:grid">
            <FileText size={23} aria-hidden="true" />
          </span>
          <h1 id="titulo-remitos" className="text-3xl font-semibold tracking-tight text-slate-900">{titulo}</h1>
        </div>
        {puedeCrear && (
          <Link
            to={base + "/crearremito"}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-sky-800 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-sky-900 focus-visible:outline-sky-700"
          >
            <Plus size={18} aria-hidden="true" /> Nuevo remito
          </Link>
        )}
      </header>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div role="search" aria-label="Filtrar remitos" className="space-y-2 border-b border-slate-200 p-4 sm:p-5">
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex w-full min-w-0 flex-col gap-1.5 text-sm font-medium text-slate-700 lg:w-auto lg:min-w-56 lg:flex-1">
              Buscar remitos
              <span className="relative">
                <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-3 text-slate-500" />
                <input
                  type="search"
                  value={filtros.texto}
                  onChange={(event) => actualizarFiltros({ ...filtros, texto: event.target.value })}
                  placeholder="Número, destino, equipo, serial o usuario"
                  className={campo + " w-full pl-9"}
                />
              </span>
            </label>
            <div className="grid w-full grid-cols-2 gap-3 sm:w-auto">
              <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-slate-700">
                Desde
                <input type="date" value={filtros.desde} aria-invalid={rangoInvalido} aria-describedby={rangoInvalido ? "rango-remitos" : undefined} onChange={(event) => actualizarFiltros({ ...filtros, desde: event.target.value })} className={campo + " w-full"} />
              </label>
              <label className="flex min-w-0 flex-col gap-1.5 text-sm font-medium text-slate-700">
                Hasta
                <input type="date" value={filtros.hasta} aria-invalid={rangoInvalido} aria-describedby={rangoInvalido ? "rango-remitos" : undefined} onChange={(event) => actualizarFiltros({ ...filtros, hasta: event.target.value })} className={campo + " w-full"} />
              </label>
            </div>
            {filtrosActivos && (
              <button type="button" onClick={() => actualizarFiltros(FILTROS_VACIOS)} className="min-h-10 rounded-lg px-2 text-sm font-semibold text-sky-800 hover:bg-sky-50">
                Limpiar filtros
              </button>
            )}
          </div>
          {rangoInvalido && <p id="rango-remitos" role="alert" className="text-sm text-rose-800">La fecha Desde debe ser anterior o igual a Hasta.</p>}
        </div>

        {!actual && <p role="status" className="p-8 text-center text-sm text-slate-600">Cargando remitos…</p>}
        {actual?.error && (
          <div role="alert" className="p-8 text-center">
            <p className="mb-3 text-sm text-rose-800">No pudimos cargar los remitos.</p>
            <button type="button" onClick={() => setIntento(intento + 1)} className="min-h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50">Reintentar</button>
          </div>
        )}
        {actual?.datos && !rangoInvalido && (
          visibles.length === 0 ? (
            <p role="status" className="p-8 text-center text-sm text-slate-600">
              {filtrosActivos ? "No hay remitos que coincidan con los filtros." : "Todavía no hay remitos en este sector."}
            </p>
          ) : (
            <>
              <ul className="divide-y divide-slate-200 sm:hidden">
                {visibles.map((remito) => (
                  <li key={remito.id} className="space-y-3 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <h2 className="font-semibold text-slate-900">Remito {remito.numero}</h2>
                      <span className="inline-flex items-center gap-1.5 text-sm text-slate-600"><CalendarDays size={15} aria-hidden="true" />{fechaVisible(remito.fecha)}</span>
                    </div>
                    <p className="break-words text-sm text-slate-700">{remito.destino || "—"}</p>
                    <Acciones remito={remito} base={base} puedeEditar={puedeEditar} />
                  </li>
                ))}
              </ul>
              <div className="hidden overflow-x-auto sm:block">
                <table aria-label={titulo} className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
                    <tr>
                      <th scope="col" className="px-5 py-3">Número</th>
                      <th scope="col" className="px-5 py-3">Fecha</th>
                      <th scope="col" className="px-5 py-3">Destino</th>
                      <th scope="col" className="px-5 py-3">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibles.map((remito) => (
                      <tr key={remito.id} className="hover:bg-slate-50 focus-within:bg-slate-50">
                        <th scope="row" className="px-5 py-3 text-left font-semibold text-slate-900">{remito.numero}</th>
                        <td className="whitespace-nowrap px-5 py-3 tabular-nums text-slate-600">{fechaVisible(remito.fecha)}</td>
                        <td className="w-full break-words px-5 py-3 text-slate-700">{remito.destino || "—"}</td>
                        <td className="w-px whitespace-nowrap px-5 py-3"><Acciones remito={remito} base={base} puedeEditar={puedeEditar} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 sm:px-5">
                <p role="status" className="text-sm tabular-nums text-slate-600">{inicio + 1}–{inicio + visibles.length} de {resultados.length} {resultados.length === 1 ? "remito" : "remitos"}</p>
                {paginas > 1 && (
                  <nav aria-label="Páginas de remitos" className="flex items-center gap-2 text-sm text-slate-700">
                    <button type="button" aria-label="Página anterior" disabled={paginaActual === 1} onClick={() => setPagina(paginaActual - 1)} className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40">
                      <ChevronLeft size={17} aria-hidden="true" />
                    </button>
                    <span className="tabular-nums">{paginaActual} / {paginas}</span>
                    <button type="button" aria-label="Página siguiente" disabled={paginaActual === paginas} onClick={() => setPagina(paginaActual + 1)} className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40">
                      <ChevronRight size={17} aria-hidden="true" />
                    </button>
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
