using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Aerotech.Application.Interfaces;
using Aerotech.Infrastructure.Services;
using Aerotech.Infrastructure.Persistence;
using System.Text;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.HttpOverrides;
using Remitos.API.Data;
var builder = WebApplication.CreateBuilder(args);
builder.Host.UseWindowsService();

// CORS — orígenes desde appsettings.json
var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? [];

builder.Services.AddCors(options =>
    options.AddPolicy("AllowFrontend", policy =>
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod()));

// Controllers
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles;
        options.JsonSerializerOptions.WriteIndented = true;
    });

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Base de datos
var connectionString = builder.Configuration.GetConnectionString("MySqlConnection");
var databaseVersion = new Lazy<ServerVersion>(() => ServerVersion.AutoDetect(connectionString));
builder.Services.AddDbContext<AppDbContext>(options => options.UseMySql(connectionString, databaseVersion.Value));
builder.Services.AddDbContext<HangaresDbContext>(options => options.UseMySql(connectionString, databaseVersion.Value));
builder.Services.AddHttpContextAccessor();

// JWT
var secretKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("Jwt:Key no está configurada");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = false,
            ValidateAudience = false,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey))
        };
    });

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy(DocumentosSector.Consultar, policy => policy.RequireAuthenticatedUser()
        .RequireAssertion(ctx => ctx.Resource is HttpContext http && DocumentosSector.PuedeConsultar(http, ctx.User)));
    options.AddPolicy(DocumentosSector.CrearNota, policy => policy.RequireAuthenticatedUser()
        .RequireAssertion(ctx => ctx.Resource is HttpContext http && DocumentosSector.PuedeCrear(http, ctx.User, admiteTecnico: true)));
    options.AddPolicy(DocumentosSector.CrearRemito, policy => policy.RequireAuthenticatedUser()
        .RequireAssertion(ctx => ctx.Resource is HttpContext http && DocumentosSector.PuedeCrear(http, ctx.User, admiteTecnico: false)));
});

// Servicios de aplicación
AgregarServicioDocumental<IAuditoriaService, AuditoriaService>(builder.Services);
AgregarServicioDocumental<IRemitoService, RemitoService>(builder.Services);
AgregarServicioDocumental<IItemRemitoService, ItemRemitoService>(builder.Services);
AgregarServicioDocumental<INotaSalidaService, NotaSalidaService>(builder.Services);
AgregarServicioDocumental<IItemSalidaService, ItemSalidaService>(builder.Services);
AgregarServicioDocumental<INotaEntradaService, NotaEntradaService>(builder.Services);
AgregarServicioDocumental<IItemEntradaService, ItemEntradaService>(builder.Services);
builder.Services.AddScoped<IUsuarioService, UsuarioService>();

var app = builder.Build();

app.UseForwardedHeaders(new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
});

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("AllowFrontend");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();

static void AgregarServicioDocumental<TServicio, TImplementacion>(IServiceCollection services)
    where TServicio : class
    where TImplementacion : class, TServicio
{
    services.AddScoped<TServicio>(provider =>
    {
        var http = provider.GetRequiredService<IHttpContextAccessor>().HttpContext;
        AppDbContext db = DocumentosSector.EsHangares(http)
            ? provider.GetRequiredService<HangaresDbContext>()
            : provider.GetRequiredService<AppDbContext>();
        return ActivatorUtilities.CreateInstance<TImplementacion>(provider, db);
    });
}
