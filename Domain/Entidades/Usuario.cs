namespace Aerotech.Domain
{
    public class Usuario
    {
        public int Id { get; set; }
        public string Nombre { get; set; }
        public string Legajo { get; set; }
        [System.Text.Json.Serialization.JsonIgnore]
        public string Contrasena { get; set; }
        public int RolId { get; set; }
        public Rol Rol { get; set; }
    }
}
