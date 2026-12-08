import { useEffect, useState } from 'react';
import { ChevronDown, LogOut, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { seccionesHangares } from '../utils/hangares';

const claseEnlace = ({ isActive }) => `flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300 ${isActive ? 'bg-sky-400/20 text-white ring-1 ring-inset ring-sky-300/30' : 'text-slate-200 hover:bg-white/10 hover:text-white'}`;

function IconoMenu({ trazo }) {
  return (
    <svg aria-hidden="true" className="h-5 w-5 shrink-0 text-sky-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d={trazo} />
    </svg>
  );
}

export default function MenuLateral({ abierto, cerrar, enHangares, items, salir, usuario }) {
  const [submenuAbierto, setSubmenuAbierto] = useState(enHangares);

  useEffect(() => {
    if (enHangares) setSubmenuAbierto(true);
  }, [enHangares]);

  return (
    <aside
      id="menu-lateral"
      className={`${abierto ? 'flex' : 'hidden xl:flex'} no-print fixed inset-y-0 left-0 z-40 w-72 max-w-[88vw] shrink-0 flex-col border-r border-sky-200/15 bg-[linear-gradient(160deg,#0b1428_0%,#132a48_62%,#103b4c_100%)] text-white shadow-xl xl:static xl:z-20`}
    >
      <div className="flex h-20 shrink-0 items-center justify-center border-b border-white/10 px-4">
        <img src="/aerotech.png" alt="Aerotech" className="h-14 max-w-full object-contain" />
        <button type="button" onClick={cerrar} aria-label="Cerrar menú" className="absolute right-3 rounded-lg p-2 text-slate-200 hover:bg-white/10 xl:hidden">
          <X size={20} />
        </button>
      </div>

      <nav aria-label="Navegación principal" className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {items.map(({ title, path, icon }) => path === '/hangares' ? (
          <div key={path} className="my-2 rounded-xl border border-sky-300/20 bg-sky-300/5">
            <div className="flex items-center gap-1 p-1">
              <NavLink end to={path} onClick={cerrar} className={(estado) => `${claseEnlace(estado)} min-w-0 flex-1 ${enHangares ? 'text-white' : ''}`}>
                <IconoMenu trazo={icon} />
                {title}
              </NavLink>
              <button
                type="button"
                aria-label={submenuAbierto ? 'Ocultar secciones de Hangares' : 'Mostrar secciones de Hangares'}
                aria-expanded={submenuAbierto}
                aria-controls="submenu-hangares"
                onClick={() => setSubmenuAbierto(!submenuAbierto)}
                className="rounded-lg p-2 text-sky-200 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300"
              >
                <ChevronDown size={18} className={`transition-transform ${submenuAbierto ? 'rotate-180' : ''}`} />
              </button>
            </div>
            <div id="submenu-hangares" hidden={!submenuAbierto} className="mb-2 ml-5 mr-2 space-y-1 border-l border-sky-300/30 pl-2">
              {seccionesHangares().map(({ ruta, titulo, icono: Icono }) => (
                <NavLink key={ruta} to={`/hangares/${ruta}`} onClick={cerrar} className={claseEnlace}>
                  <Icono size={16} aria-hidden="true" className="shrink-0 text-sky-200" />
                  {titulo}
                </NavLink>
              ))}
            </div>
          </div>
        ) : (
          <NavLink key={path} to={path} onClick={cerrar} className={claseEnlace}>
            <IconoMenu trazo={icon} />
            {title}
          </NavLink>
        ))}
      </nav>

      <div className="shrink-0 border-t border-white/10 bg-slate-950/25 p-3">
        <div className="flex items-center gap-3 px-2 py-2">
          <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-sky-300/20 font-semibold text-sky-100">
            {usuario.nombre?.charAt(0).toUpperCase() || 'U'}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{usuario.nombre}</p>
            <p className="text-xs text-slate-300">Legajo: {usuario.legajo}</p>
          </div>
        </div>
        <button type="button" onClick={salir} className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-rose-200 hover:bg-rose-400/15">
          <LogOut size={18} aria-hidden="true" />
          Salir
        </button>
      </div>
    </aside>
  );
}
