using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Aerotech.Application.DTOs
{
    public class ActualizarContrasenaDto
    {
        public string ContrasenaActual { get; set; } = string.Empty;
        public string Contrasena { get; set; }
    }
}
