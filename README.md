# 📡 API Monitor

> Real-time API health monitor with live status updates via **SignalR** — built with **.NET 9** and **React**, with the support of **Claude AI (Anthropic)**.

---

## About

**API Monitor** was built to explore two things in the same project: .NET's `BackgroundService` for scheduled work, and SignalR for pushing results to the browser the moment they arrive — no polling, no manual refresh needed.

Register any HTTP endpoint, and the app starts probing it every 15 seconds. Status, latency and error messages flow to every connected client over a persistent WebSocket connection in real time.

---

## Tech Stack

| Layer | Stack |
|---|---|
| Frontend | React 18 · TypeScript · Vite · @microsoft/signalr |
| Backend | .NET 9 · Minimal API · ASP.NET Core SignalR |
| Background work | .NET `BackgroundService` · `HttpClient` |
| Storage | EF Core In-Memory (swap to PostgreSQL with one line) |
| Container | Docker Compose |

---

## Features

- ➕ Register any HTTP endpoint to monitor
- 🟢 Live status indicator per endpoint (UP / DOWN)
- ⚡ Latency measurement on every probe
- 📡 Real-time results via WebSocket — no page refresh
- 📋 Live feed of the last 100 health check results
- 🗑️ Remove endpoints on the fly

---

## Architecture

```
React UI
  ├── REST: POST /endpoints      → register a URL
  ├── REST: DELETE /endpoints/id → remove a URL
  ├── REST: GET  /results        → load history on page load
  └── SignalR (WebSocket)        ← receives HealthCheckResult events live
         ↑
    .NET BackgroundService
      └── every 15s: HttpClient.GetAsync(url)
                     → measure latency
                     → persist to EF Core
                     → hub.Clients.All.SendAsync("HealthCheckResult", result)
```

The frontend keeps the last 100 results in memory and updates each endpoint's status indicator the moment a new result arrives, without any polling.

---

## Built with AI Support

This project was built with **Claude Code** by [Anthropic](https://anthropic.com) as a study object. Claude acted as:

- 🏗️ **Architect** — defining the BackgroundService + SignalR + EF Core composition
- ⚡ **Pair programmer** — generating the hub, service, React hook and UI
- 🐛 **Debugger** — diagnosing CORS + SignalR credential issues and scope factory usage

---

## Getting Started

```bash
# Start everything
docker compose up --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| API | http://localhost:5000 |

**Without Docker:**

```bash
# Backend
cd backend/ApiMonitor.API && dotnet run

# Frontend
cd frontend && npm install && npm run dev
```

---

## Project Structure

```
api-monitor/
├── backend/ApiMonitor.API/
│   ├── Program.cs                      # DI, CORS, SignalR, routes
│   ├── Hubs/MonitorHub.cs              # SignalR hub
│   ├── Services/HealthCheckService.cs  # BackgroundService
│   ├── Data/AppDbContext.cs            # EF Core context
│   └── Models/                         # endpoint + result entities
└── frontend/
    └── src/
        ├── App.tsx          # UI: add form, status table, live feed
        ├── useMonitor.ts    # SignalR connection + REST calls
        ├── api.ts           # fetch wrappers
        └── types.ts         # shared TypeScript interfaces
```

---

## API Reference

| Method | Route | Description |
|---|---|---|
| `GET` | `/endpoints` | List all registered endpoints |
| `POST` | `/endpoints` | Register a new endpoint |
| `DELETE` | `/endpoints/{id}` | Remove an endpoint |
| `GET` | `/results` | Query health check history |
| WS | `/hubs/monitor` | SignalR hub — subscribe to `HealthCheckResult` |

```bash
# Register an endpoint
curl -X POST http://localhost:5000/endpoints \
  -H "Content-Type: application/json" \
  -d '{"name": "GitHub", "url": "https://github.com", "intervalSeconds": 30}'
```

> To use PostgreSQL instead of the in-memory database, replace `UseInMemoryDatabase` with `UseNpgsql` in `Program.cs` and add the `Npgsql.EntityFrameworkCore.PostgreSQL` package.
