import type { SupabaseClient } from "@supabase/supabase-js"

import type { Project, ProjectInput } from "@/lib/projects"

export interface ProjectStore {
  list(): Promise<Project[]>
  create(input: ProjectInput): Promise<Project>
  update(id: string, input: ProjectInput): Promise<Project>
  remove(id: string): Promise<void>
}

// ---------------------------------------------------------------------------
// 브라우저 저장소 (Supabase 설정 전 임시 모드)
// ---------------------------------------------------------------------------

const LOCAL_KEY = "project-dashboard:projects"

function readLocal(): Project[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? (parsed as Project[]) : []
  } catch {
    return []
  }
}

function writeLocal(projects: Project[]) {
  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(projects))
}

export const localStore: ProjectStore = {
  async list() {
    return readLocal()
  },
  async create(input) {
    const now = new Date().toISOString()
    const project: Project = {
      ...input,
      id: crypto.randomUUID(),
      created_at: now,
      updated_at: now,
    }
    writeLocal([project, ...readLocal()])
    return project
  },
  async update(id, input) {
    const projects = readLocal()
    const existing = projects.find((p) => p.id === id)
    if (!existing) throw new Error("프로젝트를 찾을 수 없습니다.")
    const updated: Project = {
      ...existing,
      ...input,
      updated_at: new Date().toISOString(),
    }
    writeLocal(projects.map((p) => (p.id === id ? updated : p)))
    return updated
  },
  async remove(id) {
    writeLocal(readLocal().filter((p) => p.id !== id))
  },
}

// ---------------------------------------------------------------------------
// Supabase (클라우드)
// ---------------------------------------------------------------------------

const COLUMNS =
  "id, name, status, priority, tags, progress, notes, created_at, updated_at"

export function createSupabaseStore(client: SupabaseClient): ProjectStore {
  return {
    async list() {
      const { data, error } = await client
        .from("projects")
        .select(COLUMNS)
        .order("updated_at", { ascending: false })
      if (error) throw new Error(error.message)
      return data as Project[]
    },
    async create(input) {
      const { data, error } = await client
        .from("projects")
        .insert(input)
        .select(COLUMNS)
        .single()
      if (error) throw new Error(error.message)
      return data as Project
    },
    async update(id, input) {
      const { data, error } = await client
        .from("projects")
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select(COLUMNS)
        .single()
      if (error) throw new Error(error.message)
      return data as Project
    },
    async remove(id) {
      const { error } = await client.from("projects").delete().eq("id", id)
      if (error) throw new Error(error.message)
    },
  }
}
