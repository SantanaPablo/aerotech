import { Link } from 'react-router-dom';
import { ArrowUpRight, Warehouse } from 'lucide-react';
import { seccionesHangares } from '../utils/hangares';

export default function Hangares() {
  return (
    <section className="mx-auto max-w-6xl">
      <header className="relative isolate overflow-hidden rounded-3xl bg-[linear-gradient(115deg,#0d1d36,#174367,#13616c)] px-6 py-10 text-white shadow-sm sm:px-10 sm:py-14">
        <Warehouse aria-hidden="true" className="absolute -bottom-9 right-3 -z-10 h-52 w-52 text-sky-100/15 sm:right-10 sm:h-64 sm:w-64" strokeWidth={0.75} />
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Hangares</h1>
        <p className="mt-3 max-w-xs text-sm text-sky-100 sm:max-w-sm sm:text-base">Consultá y gestioná los movimientos del sector.</p>
      </header>
      <nav aria-label="Operaciones de Hangares" className="mt-6 grid gap-4 sm:grid-cols-2">
        {seccionesHangares().map(({ ruta, titulo, icono: Icono }) => (
          <Link key={ruta} to={`/hangares/${ruta}`} className="group flex min-w-0 items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm transition hover:border-sky-300 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-600 sm:p-5">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-800">
              <Icono size={22} aria-hidden="true" />
            </span>
            <span className="flex-1 font-semibold">{titulo}</span>
            <ArrowUpRight aria-hidden="true" size={18} className="shrink-0 text-slate-500 transition-colors group-hover:text-sky-800" />
          </Link>
        ))}
      </nav>
    </section>
  );
}
