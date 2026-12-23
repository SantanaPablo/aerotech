import CabeceraPagina from '../components/CabeceraPagina';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Warehouse } from 'lucide-react';
import { seccionesHangares } from '../utils/hangares';

export default function Hangares() {
  return (
    <section className="mx-auto max-w-6xl">
      <CabeceraPagina titulo="Hangares" icono={Warehouse} />
      <nav aria-label="Operaciones de Hangares" className="mt-6 grid gap-4 sm:grid-cols-2">
        {seccionesHangares().map((seccion) => {
          const { ruta, titulo, icono: Icono } = seccion;
          return (
            <Link key={ruta} to={`/hangares/${ruta}`} className="group flex min-w-0 items-center gap-4 at-superficie p-4 text-slate-900 shadow-sm transition hover:border-sky-300 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-600 sm:p-5">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-800">
                <Icono size={22} aria-hidden="true" />
              </span>
              <span className="flex-1 font-semibold">{titulo}</span>
              <ArrowUpRight aria-hidden="true" size={18} className="shrink-0 text-slate-500 transition-colors group-hover:text-sky-800" />
            </Link>
          );
        })}
      </nav>
    </section>
  );
}
