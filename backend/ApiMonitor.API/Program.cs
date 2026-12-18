using ApiMonitor.API.Data;
using ApiMonitor.API.Hubs;
using ApiMonitor.API.Models;
using ApiMonitor.API.Services;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(opt =>
    opt.UseInMemoryDatabase("ApiMonitor"));

builder.Services.AddSignalR();

builder.Services.AddHostedService<HealthCheckService>();

builder.Services.AddCors(opt =>
    opt.AddDefaultPolicy(p =>
        p.WithOrigins("http://localhost:5173")
         .AllowAnyHeader()
         .AllowAnyMethod()
         .AllowCredentials()));

var app = builder.Build();

app.UseCors();

app.MapHub<MonitorHub>("/hubs/monitor");

app.MapGet("/endpoints", async (AppDbContext db) =>
    await db.Endpoints.ToListAsync());

app.MapPost("/endpoints", async (EndpointRequest req, AppDbContext db) =>
{
    if (string.IsNullOrWhiteSpace(req.Name) || string.IsNullOrWhiteSpace(req.Url))
        return Results.BadRequest("name and url are required.");

    var endpoint = new MonitoredEndpoint
    {
        Name            = req.Name,
        Url             = req.Url,
        IntervalSeconds = req.IntervalSeconds > 0 ? req.IntervalSeconds : 30,
    };

    db.Endpoints.Add(endpoint);
    await db.SaveChangesAsync();
    return Results.Created($"/endpoints/{endpoint.Id}", endpoint);
});

app.MapDelete("/endpoints/{id:guid}", async (Guid id, AppDbContext db) =>
{
    var endpoint = await db.Endpoints.FindAsync(id);
    if (endpoint is null) return Results.NotFound();
    db.Endpoints.Remove(endpoint);
    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.MapGet("/results", async (Guid? endpointId, int limit, AppDbContext db) =>
{
    var take = limit > 0 ? limit : 50;
    var query = db.Results.AsQueryable();
    if (endpointId.HasValue)
        query = query.Where(r => r.EndpointId == endpointId.Value);
    return await query.OrderByDescending(r => r.CheckedAt).Take(take).ToListAsync();
});

app.Run();

record EndpointRequest(string Name, string Url, int IntervalSeconds);
