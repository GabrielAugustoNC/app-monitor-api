import { useEffect, useRef, useState } from 'react'
import * as signalR from '@microsoft/signalr'
import type { HealthCheckResult, MonitoredEndpoint } from './types'
import { addEndpoint, deleteEndpoint, getEndpoints, getResults } from './api'

export function useMonitor() {
  const [endpoints, setEndpoints]   = useState<MonitoredEndpoint[]>([])
  const [results, setResults]       = useState<HealthCheckResult[]>([])
  const [connected, setConnected]   = useState(false)
  const [error, setError]           = useState<string | null>(null)
  const connectionRef               = useRef<signalR.HubConnection | null>(null)

  // Load initial data
  useEffect(() => {
    getEndpoints().then(setEndpoints).catch(console.error)
    getResults(undefined, 50).then(setResults).catch(console.error)
  }, [])

  // SignalR connection
  useEffect(() => {
    const connection = new signalR.HubConnectionBuilder()
      .withUrl('/hubs/monitor')
      .withAutomaticReconnect()
      .build()

    connection.on('HealthCheckResult', (result: HealthCheckResult) => {
      setResults(prev => [result, ...prev].slice(0, 100))  // keep last 100
    })

    connection.onclose(() => setConnected(false))
    connection.onreconnected(() => setConnected(true))

    connection.start()
      .then(() => setConnected(true))
      .catch(err => setError(String(err)))

    connectionRef.current = connection
    return () => { connection.stop() }
  }, [])

  async function handleAddEndpoint(name: string, url: string, intervalSeconds: number) {
    const ep = await addEndpoint(name, url, intervalSeconds)
    setEndpoints(prev => [...prev, ep])
  }

  async function handleDeleteEndpoint(id: string) {
    await deleteEndpoint(id)
    setEndpoints(prev => prev.filter(ep => ep.id !== id))
    setResults(prev => prev.filter(r => r.endpointId !== id))
  }

  // Latest result per endpoint
  const latestByEndpoint = endpoints.reduce<Record<string, HealthCheckResult>>(
    (acc, ep) => {
      const latest = results.find(r => r.endpointId === ep.id)
      if (latest) acc[ep.id] = latest
      return acc
    },
    {}
  )

  return {
    endpoints,
    results,
    connected,
    error,
    latestByEndpoint,
    addEndpoint: handleAddEndpoint,
    deleteEndpoint: handleDeleteEndpoint,
  }
}
