# api-monitor

> Real-time API health monitor with live status updates via SignalR.

Register any HTTP endpoint and watch health check results arrive in the browser the moment they happen — no polling, no page refresh. A .NET background service probes each endpoint every 15 seconds and broadcasts the result over a persistent WebSocket connection.

---

## Why this stack

| Concern | Choice | Reason |
|---|---|---|
| API | .NET 9 Minimal API | Lightweight setup, excellent async support |
| Real-time | ASP.NET Core SignalR | Abstracts WebSocket, SSE and long-polling; automatic reconnect |
| Storage | EF Core In-Memory | Zero infrastructure for a demo; swap to PostgreSQL/SQLite by changing one line |
| Background work | .NET `BackgroundService` | Hosted service lifecycle, cancellation token support |
| Frontend | React 18 + TypeScript + Vite | Type-safe, `@microsoft/signalr` client, reactive state |
| Container | Docker Compose | Single command startup |

---

## How it works

```
React UI
  │
  ├── REST: POST /endpoints      → register a URL to monitor
  ├── REST: DELETE /endpoints/id → remove a URL
  ├── REST: GET  /results        → load history on page load
  │
  └── SignalR (WebSocket)        ← receives HealthCheckResult events in real time
         ↑
    .NET BackgroundService
      └── every 15s: HttpClient.GetAsync(url)
                     → measure latency
                     → persist result to EF Core
                     → hub.Clients.All.SendAsync("HealthCheckResult", result)
```

The frontend keeps the last 100 results in memory and updates the status indicator for each endpoint instantly when a new result arrives.

---

## Project structure

```
api-monitor/
├── backend/ApiMonitor.API/
│   ├── Program.cs                   # DI, CORS, SignalR, endpoint routes
│   ├── Hubs/MonitorHub.cs           # SignalR hub (server → client push)
│   ├── Services/HealthCheckService.cs  # BackgroundService: probe + broadcast
│   ├── Data/AppDbContext.cs         # EF Core context
│   └── Models/
│       ├── MonitoredEndpoint.cs     # registered URL entity
│       └── HealthCheckResult.cs     # probe result entity
├── frontend/
│   └── src/
│       ├── App.tsx                  # main UI: add form, status table, live feed
│       ├── useMonitor.ts            # custom hook: SignalR connection + REST calls
│       ├── api.ts                   # fetch wrappers
│       └── types.ts                 # shared TypeScript interfaces
└── docker-compose.yml
```

---

## Running locally

**Requirements:** Docker and Docker Compose.

```bash
git clone https://github.com/GabrielAugustoNC/api-monitor.git
cd api-monitor
docker compose up --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| API | http://localhost:5000 |

**Without Docker:**

```bash
# Backend
cd backend/ApiMonitor.API
dotnet run

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

---

## API reference

| Method | Route | Description |
|---|---|---|
| `GET` | `/endpoints` | List all registered endpoints |
| `POST` | `/endpoints` | Register a new endpoint |
| `DELETE` | `/endpoints/{id}` | Remove an endpoint |
| `GET` | `/results` | Query health check history |

### POST /endpoints

```json
{
  "name": "GitHub",
  "url": "https://github.com",
  "intervalSeconds": 30
}
```

**Response `201 Created`:**

```json
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "name": "GitHub",
  "url": "https://github.com",
  "intervalSeconds": 30,
  "createdAt": "2025-01-15T10:00:00Z"
}
```

### GET /results?endpointId={id}&limit={n}

Returns results ordered by `checkedAt` descending. `limit` defaults to 50.

### SignalR hub — `/hubs/monitor`

Connect with `@microsoft/signalr` and subscribe to the `HealthCheckResult` event:

```ts
connection.on('HealthCheckResult', (result: HealthCheckResult) => {
  // { endpointId, endpointName, url, isUp, statusCode, latencyMs, error?, checkedAt }
})
```

---

## Extending to persistent storage

The only change needed to use PostgreSQL instead of the in-memory database:

```csharp
// Program.cs — replace:
opt.UseInMemoryDatabase("ApiMonitor")

// with:
opt.UseNpgsql(builder.Configuration.GetConnectionString("Default"))
```

Add `Npgsql.EntityFrameworkCore.PostgreSQL` and run `dotnet ef migrations add Init`.
