import { useState } from 'react'
import { useMonitor } from './useMonitor'

export default function App() {
  const { endpoints, results, connected, latestByEndpoint, addEndpoint, deleteEndpoint } = useMonitor()

  const [name, setName]         = useState('')
  const [url, setUrl]           = useState('')
  const [interval, setInterval] = useState('30')
  const [adding, setAdding]     = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)
    if (!name.trim() || !url.trim()) { setFormError('Name and URL are required.'); return }
    setAdding(true)
    try {
      await addEndpoint(name.trim(), url.trim(), Number(interval) || 30)
      setName(''); setUrl(''); setInterval('30')
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Error adding endpoint')
    } finally {
      setAdding(false)
    }
  }

  return (
    <div className="layout">
      <h1>
        API Monitor
        <span className="conn-badge">
          <span className={`status-dot ${connected ? 'dot-green' : 'dot-red'}`} />
          {connected ? 'live' : 'disconnected'}
        </span>
      </h1>
      <p className="subtitle">
        Register endpoints and watch health checks arrive in real time via SignalR.
      </p>

      {/* Add endpoint */}
      <div className="card">
        <h2>Add endpoint</h2>
        <form onSubmit={handleAdd}>
          <div className="add-form">
            <input
              placeholder="Name (e.g. GitHub)"
              value={name}
              onChange={e => setName(e.target.value)}
            />
            <input
              placeholder="URL (e.g. https://github.com)"
              value={url}
              onChange={e => setUrl(e.target.value)}
              style={{ flex: 2 }}
            />
            <input
              type="number"
              placeholder="Interval (s)"
              value={interval}
              onChange={e => setInterval(e.target.value)}
              style={{ maxWidth: 110 }}
            />
            <button type="submit" disabled={adding}>
              {adding ? 'Adding…' : 'Add'}
            </button>
          </div>
          {formError && (
            <p style={{ color: '#f87171', fontSize: '0.8rem', marginTop: '0.5rem' }}>{formError}</p>
          )}
        </form>
      </div>

      {/* Endpoints status */}
      <div className="card">
        <h2>Monitored endpoints ({endpoints.length})</h2>
        {endpoints.length === 0 ? (
          <p className="empty">No endpoints registered yet.</p>
        ) : (
          <div className="endpoint-list">
            {endpoints.map(ep => {
              const latest = latestByEndpoint[ep.id]
              return (
                <div key={ep.id} className="endpoint-row">
                  <div className="endpoint-info">
                    <div className="endpoint-name">
                      <span className={`status-dot ${
                        !latest ? 'dot-gray' : latest.isUp ? 'dot-green' : 'dot-red'
                      }`} />
                      {ep.name}
                    </div>
                    <div className="endpoint-url">{ep.url}</div>
                  </div>
                  <div className="endpoint-status">
                    {!latest ? (
                      <span style={{ color: '#475569' }}>pending…</span>
                    ) : (
                      <>
                        <span className={latest.isUp ? 'status-up' : 'status-down'}>
                          {latest.isUp ? 'UP' : 'DOWN'}
                        </span>
                        <span className="latency">{latest.latencyMs}ms</span>
                        {latest.statusCode > 0 && (
                          <span className="latency"> · {latest.statusCode}</span>
                        )}
                      </>
                    )}
                  </div>
                  <button
                    className="btn-danger"
                    onClick={() => deleteEndpoint(ep.id)}
                  >
                    Remove
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Live results feed */}
      <div className="card">
        <h2>Live results feed ({results.length})</h2>
        {results.length === 0 ? (
          <p className="empty">Waiting for first check…</p>
        ) : (
          <div className="result-feed">
            {results.map(r => (
              <div key={r.id} className={`result-item ${r.isUp ? 'up' : 'down'}`}>
                <span className={`status-dot ${r.isUp ? 'dot-green' : 'dot-red'}`} />
                <span className="result-name">{r.endpointName}</span>
                {r.statusCode > 0 && <span className="result-code">{r.statusCode}</span>}
                <span className="result-ms">{r.latencyMs}ms</span>
                {r.error && <span className="result-err">{r.error}</span>}
                <span className="result-time">
                  {new Date(r.checkedAt).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
