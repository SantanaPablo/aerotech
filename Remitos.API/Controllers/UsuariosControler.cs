using Aerotech.Domain;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Aerotech.Application.Interfaces;
using Aerotech.Application.DTOs;
using Remitos.API.Request;

namespace Remitos.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class UsuariosController : ControllerBase
    {
        private readonly IUsuarioService _service;

        public UsuariosController(IUsuarioService service)
        {
            _service = service;
        }

        [Authorize(Roles = "Admin,Tecnico")]
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Usuario>>> Get()
        {
            return await _service.ObtenerTodosAsync();
        }

        [Authorize(Roles = "Admin,Tecnico")]
        [HttpGet("{id}")]
        public async Task<ActionResult<Usuario>> Get(int id)
        {
            var usuario = await _service.ObtenerPorIdAsync(id);
            if (usuario == null) return NotFound();
            return usuario;
        }

        [Authorize(Roles = "Admin,Tecnico")]
        [HttpGet("por-legajo/{legajo}")]
        public async Task<ActionResult<Usuario>> GetPorLegajo(string legajo)
        {
            var usuario = await _service.ObtenerPorLegajoAsync(legajo);
            if (usuario == null) return NotFound();
            return usuario;
        }

        [Authorize(Roles = "Admin,Tecnico")]
        [HttpPost]
        public async Task<IActionResult> Post(CrearUsuarioRequest request)
        {
            var usuario = new Usuario
            {
                Nombre = request.Nombre,
                Legajo = request.Legajo,
                Contrasena = request.Contrasena,
                RolId = request.RolId
            };
            await _service.CrearAsync(usuario);
            return CreatedAtAction(nameof(Get), new { id = usuario.Id }, usuario);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Put(int id, [FromBody] ActualizarContrasenaDto dto)
        {
            if (User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value != id.ToString())
                return Forbid();
            var usuario = await _service.ObtenerPorIdAsync(id);
            if (usuario == null || string.IsNullOrWhiteSpace(dto.ContrasenaActual) ||
                !string.Equals(usuario.Contrasena, dto.ContrasenaActual, StringComparison.Ordinal))
                return BadRequest("La contraseña actual es incorrecta.");
            if (string.IsNullOrWhiteSpace(dto.Contrasena) || dto.Contrasena.Length < 6)
                return BadRequest("La nueva contraseña debe tener al menos 6 caracteres.");
            usuario.Contrasena = dto.Contrasena;
            await _service.ActualizarAsync(usuario);
            return NoContent();
        }

        [Authorize(Roles = "Admin,Tecnico")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            await _service.EliminarAsync(id);
            return NoContent();
        }
    }
}
