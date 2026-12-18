import type { HealthCheckResult, MonitoredEndpoint } from './types'

export async function getEndpoints(): Promise<MonitoredEndpoint[]> {
  const res = await fetch('/endpoints')
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export async function addEndpoint(
  name: string, url: string, intervalSeconds: number
): Promise<MonitoredEndpoint> {
  const res = await fetch('/endpoints', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, url, intervalSeconds }),
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function deleteEndpoint(id: string): Promise<void> {
  await fetch(`/endpoints/${id}`, { method: 'DELETE' })
}

export async function getResults(endpointId?: string, limit = 20): Promise<HealthCheckResult[]> {
  const params = new URLSearchParams({ limit: String(limit) })
  if (endpointId) params.set('endpointId', endpointId)
  const res = await fetch(`/results?${params}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}
