namespace ApiMonitor.API.Models;

public class MonitoredEndpoint
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public string Name { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
    public int IntervalSeconds { get; set; } = 30;
    public DateTime CreatedAt { get; init; } = DateTime.UtcNow;
}
