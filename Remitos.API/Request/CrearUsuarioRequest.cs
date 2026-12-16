namespace Remitos.API.Request;

public sealed record CrearUsuarioRequest(string Nombre, string Legajo, string Contrasena, int RolId);
