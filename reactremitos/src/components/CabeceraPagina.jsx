export default function CabeceraPagina({ id, titulo, descripcion, icono: Icono, children }) {
  return (
    <header className="at-cabecera no-print">
      <div className="at-cabecera__principal">
        {Icono && <span className="at-cabecera__icono"><Icono size={23} aria-hidden="true" /></span>}
        <div className="min-w-0">
          <h1 id={id}>{titulo}</h1>
          {descripcion && <p>{descripcion}</p>}
        </div>
      </div>
      {children && <div className="at-cabecera__acciones">{children}</div>}
    </header>
  );
}
