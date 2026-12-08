using Aerotech.Domain;
using Microsoft.EntityFrameworkCore;

namespace Aerotech.Infrastructure.Persistence;

public sealed class HangaresDbContext(DbContextOptions<HangaresDbContext> options) : AppDbContext(options)
{
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.Entity<Remito>().ToTable("hangares_remitos");
        modelBuilder.Entity<ItemRemito>().ToTable("hangares_items_remito");
        modelBuilder.Entity<NotaEntrada>().ToTable("hangares_notasentrada");
        modelBuilder.Entity<ItemEntrada>().ToTable("hangares_itemsentrada");
        modelBuilder.Entity<NotaSalida>().ToTable("hangares_notassalida");
        modelBuilder.Entity<ItemSalida>().ToTable("hangares_itemssalida");
        modelBuilder.Entity<AuditoriaRemito>().ToTable("hangares_auditoria_remitos");
        modelBuilder.Entity<AuditoriaItemRemito>().ToTable("hangares_auditoria_items_remito");
    }
}
