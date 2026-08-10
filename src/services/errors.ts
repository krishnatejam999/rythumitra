// Shared API error type — used by both the real server client
// (services/api.ts) and the offline Local Mode (services/local.ts)
// so the UI maps status codes to friendly messages uniformly.

export class ApiError extends Error {
  status: string
  constructor(status: string, message: string) {
    super(message)
    this.status = status
    this.name = 'ApiError'
  }
}
