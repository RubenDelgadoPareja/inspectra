export interface Workspace {
  id: string
  name: string
}

export interface Website {
  id: string
  url: string
  name: string | null
  /** ISO 8601 date, or null until the first analysis exists */
  lastAnalysisAt: string | null
}
