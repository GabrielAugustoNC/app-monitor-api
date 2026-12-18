using System.Diagnostics;
using ApiMonitor.API.Data;
using ApiMonitor.API.Hubs;
using ApiMonitor.API.Models;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace ApiMonitor.API.Services;

public sealed class HealthCheckService(
    IServiceScopeFactory scopeFactory,
    IHubContext<MonitorHub> hub,
    ILogger<HealthCheckService> logger) : BackgroundService
{
    private readonly HttpClient _http = new() { Timeout = TimeSpan.FromSeconds(10) };

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            await CheckAllAsync(stoppingToken);
            await Task.Delay(TimeSpan.FromSeconds(15), stoppingToken);
        }
    }

    private async Task CheckAllAsync(CancellationToken ct)
    {
        await using var scope = scopeFactory.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var endpoints = await db.Endpoints.ToListAsync(ct);
        if (endpoints.Count == 0) return;

        var tasks = endpoints.Select(ep => CheckOneAsync(ep, db, ct));
        await Task.WhenAll(tasks);
    }

    private async Task CheckOneAsync(MonitoredEndpoint endpoint, AppDbContext db, CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();
        HealthCheckResult result;

        try
        {
            var response = await _http.GetAsync(endpoint.Url, ct);
            sw.Stop();

            result = new HealthCheckResult
            {
                EndpointId   = endpoint.Id,
                EndpointName = endpoint.Name,
                Url          = endpoint.Url,
                IsUp         = response.IsSuccessStatusCode,
                StatusCode   = (int)response.StatusCode,
                LatencyMs    = sw.ElapsedMilliseconds,
            };
        }
        catch (Exception ex)
        {
            sw.Stop();
            result = new HealthCheckResult
            {
                EndpointId   = endpoint.Id,
                EndpointName = endpoint.Name,
                Url          = endpoint.Url,
                IsUp         = false,
                StatusCode   = 0,
                LatencyMs    = sw.ElapsedMilliseconds,
                Error        = ex.Message,
            };
        }

        db.Results.Add(result);
        await db.SaveChangesAsync(ct);

        logger.LogInformation("[Monitor] {Name} → {Status} ({Latency}ms)",
            endpoint.Name, result.IsUp ? "UP" : "DOWN", result.LatencyMs);

        await hub.Clients.All.SendAsync("HealthCheckResult", result, ct);
    }

    public override void Dispose()
    {
        _http.Dispose();
        base.Dispose();
    }
}
