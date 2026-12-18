namespace ApiMonitor.API.Models;

public class HealthCheckResult
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public Guid EndpointId { get; set; }
    public string EndpointName { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
    public bool IsUp { get; set; }
    public int StatusCode { get; set; }
    public long LatencyMs { get; set; }
    public string? Error { get; set; }
    public DateTime CheckedAt { get; init; } = DateTime.UtcNow;
}
