using System.Security.Claims;

namespace Remitos.API.Data;

internal static class DocumentosSector
{
    public const string RutaHangares = "api/{sector:regex(^hangares$)}/[controller]";
    public const string Consultar = "ConsultarDocumentos";
    public const string CrearNota = "CrearNota";
    public const string CrearRemito = "CrearRemito";

    public static bool EsHangares(HttpContext? context) =>
        string.Equals(context?.Request.RouteValues["sector"] as string, "hangares", StringComparison.OrdinalIgnoreCase);

    public static bool PuedeConsultar(HttpContext context, ClaimsPrincipal usuario) =>
        usuario.IsInRole("Admin") || usuario.IsInRole("Hangares") || usuario.IsInRole("Tecnico");

    public static bool PuedeAprobar(HttpContext context, ClaimsPrincipal usuario) =>
        usuario.IsInRole("Admin") || (EsHangares(context) && usuario.IsInRole("Hangares"));

    public static bool PuedeCrear(HttpContext context, ClaimsPrincipal usuario, bool admiteTecnico) =>
        admiteTecnico ? PuedeConsultar(context, usuario) : PuedeAprobar(context, usuario);
}
