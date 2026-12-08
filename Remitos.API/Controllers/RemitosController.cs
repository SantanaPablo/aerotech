using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using Aerotech.Domain;
using Aerotech.Application.DTOs;
using Aerotech.Application.Interfaces;
using Aerotech.Application.Mappings;

using Remitos.API.Data;

namespace Remitos.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Route(DocumentosSector.RutaHangares)]
    [Authorize(Policy = DocumentosSector.Consultar)]
    public class RemitosController : ControllerBase
    {
        private readonly IRemitoService _service;

        public RemitosController(IRemitoService service)
        {
            _service = service;
        }

        private string ObtenerUsuarioActual()
        {
            var username = User.Identity?.Name;
            if (string.IsNullOrEmpty(username))
                username = User.FindFirst(ClaimTypes.Email)?.Value;
            if (string.IsNullOrEmpty(username))
                username = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return username ?? "SISTEMA";
        }
        [HttpGet]
        public async Task<ActionResult<IEnumerable<RemitoDto>>> Get()
        {
            var remitos = await _service.ObtenerTodosAsync();
            var remitosDto = remitos.Select(r => r.ToDto()).ToList();
            return Ok(remitosDto);
        }
        [HttpGet("{id}")]
        public async Task<ActionResult<RemitoDto>> Get(int id)
        {
            var remito = await _service.ObtenerPorIdAsync(id);
            if (remito == null)
                return NotFound(new { mensaje = $"No se encontró el remito con ID {id}" });

            return Ok(remito.ToDto());
        }
        [Authorize(Policy = DocumentosSector.CrearRemito)]
        [HttpPost]
        public async Task<IActionResult> Post([FromBody] RemitoDto remitoDto)
        {
            if (string.IsNullOrWhiteSpace(remitoDto.Numero) || remitoDto.Numero.Trim().Length > 50)
                ModelState.AddModelError("numero", "Ingresá un número de remito de hasta 50 caracteres.");
            if (string.IsNullOrWhiteSpace(remitoDto.Destino) || remitoDto.Destino.Trim().Length > 100)
                ModelState.AddModelError("destino", "Ingresá un destino de hasta 100 caracteres.");
            if (remitoDto.Fecha == default)
                ModelState.AddModelError("fecha", "Ingresá una fecha válida.");
            if (remitoDto.Items is not { Count: > 0 } items)
            {
                ModelState.AddModelError("items", "Agregá al menos un ítem.");
                return ValidationProblem(ModelState);
            }

            for (var i = 0; i < items.Count; i++)
            {
                var item = items[i];
                if (string.IsNullOrWhiteSpace(item?.Descripcion))
                    ModelState.AddModelError($"items[{i}].descripcion", $"Completá la descripción del ítem {i + 1}.");
                if (item?.Cantidad is not > 0)
                    ModelState.AddModelError($"items[{i}].cantidad", $"Ingresá una cantidad entera mayor que cero en el ítem {i + 1}.");
            }

            if (!ModelState.IsValid)
                return ValidationProblem(ModelState);

            remitoDto.Numero = remitoDto.Numero.Trim();
            remitoDto.Destino = remitoDto.Destino.Trim();
            foreach (var item in items)
            {
                item.Descripcion = item.Descripcion?.Trim();
                item.Serial = item.Serial?.Trim();
                item.Usuario = item.Usuario?.Trim();
                item.Detalle = item.Detalle?.Trim();
                item.RecibidoPor = item.RecibidoPor?.Trim();
            }
            var usuario = ObtenerUsuarioActual();
            var remito = remitoDto.ToEntity();

            await _service.CrearAsync(remito, usuario);

            var resultado = new RemitoDto
            {
                Id = remito.Id,
                Numero = remito.Numero,
                Fecha = remito.Fecha,
                Destino = remito.Destino,
                Items = remito.Items.Select(i => new ItemRemitoDto
                {
                    Id = i.Id,
                    IdRemito = i.id_remito,
                    NumeroItem = i.numero_item,
                    Descripcion = i.descripcion,
                    Serial = i.serial,
                    Usuario = i.usuario,
                    Cantidad = i.cantidad,
                    Detalle = i.detalle,
                    RecibidoPor = i.recibido_por
                }).ToList()
            };

            return CreatedAtAction(nameof(Get), new { id = remito.Id }, resultado);
        }
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}")]
        public async Task<IActionResult> Put(int id, [FromBody] RemitoDto remitoDto)
        {
            if (id != remitoDto.Id)
                return BadRequest(new { mensaje = "El ID del remito no coincide" });

            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var usuario = ObtenerUsuarioActual();
            var remito = remitoDto.ToEntity();

            try
            {
                await _service.ActualizarAsync(remito, usuario);
                return NoContent();
            }
            catch (InvalidOperationException ex)
            {
                return NotFound(new { mensaje = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { mensaje = "Error al actualizar", detalle = ex.Message });
            }
        }
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var usuario = ObtenerUsuarioActual();

            try
            {
                await _service.EliminarAsync(id, usuario);
                return NoContent();
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { mensaje = "Error al eliminar", detalle = ex.Message });
            }
        }
    }
}