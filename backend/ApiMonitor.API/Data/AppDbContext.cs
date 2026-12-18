using ApiMonitor.API.Models;
using Microsoft.EntityFrameworkCore;

namespace ApiMonitor.API.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<MonitoredEndpoint> Endpoints => Set<MonitoredEndpoint>();
    public DbSet<HealthCheckResult> Results => Set<HealthCheckResult>();
}
