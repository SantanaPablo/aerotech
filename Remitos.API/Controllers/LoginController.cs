using Aerotech.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Aerotech.Application.Interfaces;
using Aerotech.Infrastructure.Persistence;
using Remitos.API.Request;
using Microsoft.EntityFrameworkCore;

namespace Remitos.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly IConfiguration _config;

        public AuthController(AppDbContext context, IConfiguration config)
        {
            _context = context;
            _config = config;
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            var user = await _context.Usuarios
                .Include(u => u.Rol)
                .FirstOrDefaultAsync(u => u.Legajo == request.Legajo

                                       && u.Rol.Nombre != "Historico");

            if (user == null || string.IsNullOrWhiteSpace(request.Contrasena) ||
                !string.Equals(user.Contrasena, request.Contrasena, StringComparison.Ordinal))
                return Unauthorized("Usuario o contraseña incorrectos");

            var rol = user.RolId == 4 ? "Hangares" : user.Rol.Nombre.Trim();
            var token = JwtHelper.GenerateJwtToken(
                user.Id, user.Nombre, user.Legajo, rol, _config["Jwt:Key"]);

            return Ok(new { token, rol });
        }
    }

    
}
