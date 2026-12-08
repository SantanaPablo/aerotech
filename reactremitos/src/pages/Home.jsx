import { Link } from "react-router-dom";
import {
  ArrowDownToLine, ArrowRight, ArrowUpFromLine, ClipboardCheck, FileText,
  Network, Printer, ScanLine, UserRound, Warehouse, Waves,
} from "lucide-react";
import { hasRol } from "../utils/api";

const operativos = ["Admin", "Tecnico", "Hangares"];
const operaciones = [
  { titulo: "Entradas", ruta: "/entradas", icono: ArrowDownToLine, imagen: "entradas.png", roles: operativos },
  { titulo: "Salidas", ruta: "/salidas", icono: ArrowUpFromLine, imagen: "salidas.png", roles: operativos },
  { titulo: "Remitos", ruta: "/remitos", icono: FileText, imagen: "remitos.png", roles: operativos },
  { titulo: "Pendientes", ruta: "/pendientes", icono: ClipboardCheck, roles: ["Admin"] },
  { titulo: "Hangares", ruta: "/hangares", icono: Warehouse, roles: ["Admin", "Hangares"] },
];
const herramientas = [
  { titulo: "Notas PSA", detalle: "Autorizaciones y formularios", ruta: "/notaPSA", icono: ScanLine, imagen: "notasPSA.png", roles: operativos },
  { titulo: "Monitor de impresoras", detalle: "Estado y colas de impresión", ruta: "/monitor-impresoras", icono: Printer, imagen: "impresoras.png", roles: operativos },
  { titulo: "Infraestructura", detalle: "Switches y redes", ruta: "/monitor-switches", icono: Network, imagen: "infraestructura.png", roles: operativos },
  { titulo: "DariOs", detalle: "Diagnóstico de red", ruta: "/DariOs", icono: Waves, imagen: "DariOsCard.png", roles: [...operativos, "Invitado"] },
  { titulo: "Perfil", detalle: "Datos de la cuenta", ruta: "/perfil", icono: UserRound, imagen: "perfil.png", roles: operativos },
];
const enlace = "group relative isolate flex min-w-0 rounded-2xl transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700";

function Tarjeta({ titulo, detalle, ruta, icono, imagen }) {
  const Icono = icono;
  const fondo = ruta === "/hangares"
    ? "bg-gradient-to-br from-teal-800 to-slate-950"
    : "bg-gradient-to-br from-slate-800 to-slate-950";

  return (
    <Link to={ruta} className={enlace + " min-h-44 flex-col items-start justify-between overflow-hidden border border-slate-900/10 p-5 text-white shadow-sm hover:shadow-lg sm:min-h-52 sm:p-6 " + fondo}>
      {imagen && (
        <>
          <img src={"/assets/images/" + imagen} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105" />
          <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950 via-slate-950/65 to-slate-950/20" />
        </>
      )}
      <span className="grid h-11 w-11 place-items-center rounded-xl border border-white/20 bg-slate-950/70"><Icono aria-hidden="true" size={22} /></span>
      <span className="mt-6 flex w-full items-end justify-between gap-3">
        <span className="min-w-0">
          <span className="block text-xl font-semibold leading-tight">{titulo}</span>
          {detalle && <span className="mt-1 block text-sm text-slate-100">{detalle}</span>}
        </span>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/25 bg-white/10">
          <ArrowRight aria-hidden="true" size={17} className="transition-transform motion-safe:group-hover:translate-x-0.5" />
        </span>
      </span>
    </Link>
  );
}

export default function Home() {
  const operacionesVisibles = operaciones.filter(({ roles }) => hasRol(...roles));

  return (
    <section aria-labelledby="titulo-inicio" className="mx-auto max-w-6xl space-y-8">
      <header className="relative isolate overflow-hidden rounded-3xl bg-[linear-gradient(115deg,#0d1d36,#174367,#13616c)] px-6 py-8 text-white shadow-sm sm:px-9 sm:py-10">
        <div aria-hidden="true" className="absolute -right-6 -top-20 -z-10 h-64 w-64 rounded-full border-[32px] border-white/10" />
        <h1 id="titulo-inicio" className="text-3xl font-semibold tracking-tight sm:text-4xl">Menú principal</h1>
      </header>

      {operacionesVisibles.length > 0 && (
        <section aria-labelledby="inicio-operaciones">
          <h2 id="inicio-operaciones" className="mb-3 text-lg font-semibold text-slate-900">Operaciones</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {operacionesVisibles.map((item) => <Tarjeta key={item.ruta} {...item} />)}
          </div>
        </section>
      )}

      <section aria-labelledby="inicio-herramientas">
        <h2 id="inicio-herramientas" className="mb-3 text-lg font-semibold text-slate-900">Herramientas</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {herramientas.filter(({ roles }) => hasRol(...roles)).map((item) => <Tarjeta key={item.ruta} {...item} />)}
        </div>
      </section>
    </section>
  );
}
