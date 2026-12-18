export interface MonitoredEndpoint {
  id: string
  name: string
  url: string
  intervalSeconds: number
  createdAt: string
}

export interface HealthCheckResult {
  id: string
  endpointId: string
  endpointName: string
  url: string
  isUp: boolean
  statusCode: number
  latencyMs: number
  error?: string
  checkedAt: string
}
