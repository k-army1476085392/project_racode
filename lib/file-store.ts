import type { LinkItem, Note } from "@/lib/notes"
import type { Project } from "@/lib/projects"
import {
  localStore,
  type Collection,
  type DataStore,
  type SeededMap,
} from "@/lib/store"

// ---------------------------------------------------------------------------
// 파일 저장 (구글 드라이브 같은 동기화 폴더 안의 파일 하나에 모든 기록을 둡니다)
//
// 브라우저의 File System Access API 를 씁니다. PC용 크롬·엣지에서만 됩니다.
// ---------------------------------------------------------------------------

type PermissionMode = { mode: "read" | "readwrite" }

/** TypeScript 기본 타입에 아직 없는 부분을 더한 파일 핸들. */
export type SaveFileHandle = FileSystemFileHandle & {
  queryPermission?: (options: PermissionMode) => Promise<PermissionState>
  requestPermission?: (options: PermissionMode) => Promise<PermissionState>
}

type PickerOptions = {
  suggestedName?: string
  types?: { description: string; accept: Record<string, string[]> }[]
}

type PickerWindow = Window & {
  showSaveFilePicker?: (options?: PickerOptions) => Promise<SaveFileHandle>
  showOpenFilePicker?: (options?: PickerOptions) => Promise<SaveFileHandle[]>
}

const FILE_TYPES: PickerOptions["types"] = [
  { description: "프로젝트 노트 저장 파일", accept: { "application/json": [".json"] } },
]

export const DEFAULT_FILE_NAME = "프로젝트노트.json"

/** 이 브라우저에서 파일 저장을 쓸 수 있는지. */
export function isFileStorageSupported(): boolean {
  if (typeof window === "undefined") return false
  const w = window as PickerWindow
  return Boolean(w.showSaveFilePicker && w.showOpenFilePicker)
}

/** 새 저장 파일을 만들 곳을 고릅니다. 사용자가 취소하면 null. */
export async function pickNewFile(): Promise<SaveFileHandle | null> {
  try {
    return await (window as PickerWindow).showSaveFilePicker!({
      suggestedName: DEFAULT_FILE_NAME,
      types: FILE_TYPES,
    })
  } catch (error) {
    if (isAbort(error)) return null
    throw error
  }
}

/** 이미 있는 저장 파일을 고릅니다. 사용자가 취소하면 null. */
export async function pickExistingFile(): Promise<SaveFileHandle | null> {
  try {
    const [handle] = await (window as PickerWindow).showOpenFilePicker!({
      types: FILE_TYPES,
    })
    return handle ?? null
  } catch (error) {
    if (isAbort(error)) return null
    throw error
  }
}

function isAbort(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError"
}

/** 읽고 쓸 권한이 이미 있는지 (묻지 않고 확인만). */
export async function hasPermission(handle: SaveFileHandle): Promise<boolean> {
  if (!handle.queryPermission) return true
  return (await handle.queryPermission({ mode: "readwrite" })) === "granted"
}

/** 읽고 쓸 권한을 요청합니다. 버튼을 누른 직후에만 부를 수 있습니다. */
export async function requestPermission(
  handle: SaveFileHandle
): Promise<boolean> {
  if (await hasPermission(handle)) return true
  if (!handle.requestPermission) return true
  return (await handle.requestPermission({ mode: "readwrite" })) === "granted"
}

// ---------------------------------------------------------------------------
// 파일 내용
// ---------------------------------------------------------------------------

const FILE_APP = "project-notes"

export type FileData = {
  app: typeof FILE_APP
  version: 1
  projects: Project[]
  notes: Note[]
  links: LinkItem[]
  seeded: SeededMap
}

function emptyData(): FileData {
  return {
    app: FILE_APP,
    version: 1,
    projects: [],
    notes: [],
    links: [],
    seeded: {},
  }
}

export class NotOurFileError extends Error {
  constructor() {
    super("이 파일은 프로젝트 노트 저장 파일이 아닙니다.")
  }
}

/** 파일을 읽습니다. 빈 파일이면 null, 다른 종류의 파일이면 오류를 냅니다. */
export async function readFile(
  handle: SaveFileHandle
): Promise<FileData | null> {
  const text = await (await handle.getFile()).text()
  if (!text.trim()) return null

  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new NotOurFileError()
  }
  const data = parsed as Partial<FileData> | null
  if (
    !data ||
    typeof data !== "object" ||
    data.app !== FILE_APP ||
    !Array.isArray(data.projects) ||
    !Array.isArray(data.notes) ||
    !Array.isArray(data.links)
  ) {
    throw new NotOurFileError()
  }
  return {
    ...emptyData(),
    projects: data.projects,
    notes: data.notes,
    links: data.links,
    seeded:
      data.seeded && typeof data.seeded === "object" ? data.seeded : {},
  }
}

async function writeFile(handle: SaveFileHandle, data: FileData) {
  const writable = await handle.createWritable()
  try {
    await writable.write(JSON.stringify(data, null, 2))
  } finally {
    await writable.close()
  }
}

/** 지금 이 브라우저에 저장된 기록을 새 파일에 옮겨 적습니다. */
export async function writeBrowserDataToFile(handle: SaveFileHandle) {
  const [projects, notes, links, seeded] = await Promise.all([
    localStore.projects.list(),
    localStore.notes.list(),
    localStore.links.list(),
    localStore.seeded.get(),
  ])
  await writeFile(handle, { ...emptyData(), projects, notes, links, seeded })
}

// ---------------------------------------------------------------------------
// DataStore 구현
// ---------------------------------------------------------------------------

type Row = { id: string; created_at: string; updated_at: string }
type ListField = "projects" | "notes" | "links"

export function createFileStore(handle: SaveFileHandle): DataStore {
  // 읽기 → 고치기 → 쓰기가 서로 끼어들지 않도록 한 줄로 세웁니다.
  let queue: Promise<unknown> = Promise.resolve()
  function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task, task)
    queue = run.catch(() => undefined)
    return run
  }

  const read = async () => (await readFile(handle)) ?? emptyData()

  // 쓸 때마다 파일을 새로 읽으므로, 다른 PC에서 바꾼 내용 위에 덧붙여집니다.
  function mutate<T>(change: (data: FileData) => T): Promise<T> {
    return enqueue(async () => {
      const data = await read()
      const result = change(data)
      await writeFile(handle, data)
      return result
    })
  }

  function collection<T extends Row, I>(field: ListField): Collection<T, I> {
    const rowsOf = (data: FileData) => data[field] as unknown as T[]
    const setRows = (data: FileData, rows: T[]) => {
      ;(data[field] as unknown as T[]) = rows
    }
    return {
      list: () => enqueue(async () => rowsOf(await read())),
      create: (input) =>
        mutate((data) => {
          const now = new Date().toISOString()
          const row = {
            ...input,
            id: crypto.randomUUID(),
            created_at: now,
            updated_at: now,
          } as unknown as T
          setRows(data, [row, ...rowsOf(data)])
          return row
        }),
      update: (id, input) =>
        mutate((data) => {
          const existing = rowsOf(data).find((row) => row.id === id)
          if (!existing) {
            throw new Error(
              "항목을 찾을 수 없습니다. 다른 기기에서 지웠을 수 있습니다."
            )
          }
          const updated = {
            ...existing,
            ...input,
            updated_at: new Date().toISOString(),
          }
          setRows(
            data,
            rowsOf(data).map((row) => (row.id === id ? updated : row))
          )
          return updated
        }),
      remove: (id) =>
        mutate((data) => {
          setRows(
            data,
            rowsOf(data).filter((row) => row.id !== id)
          )
          if (field === "projects") {
            // 프로젝트를 지워도 노트와 참고 자료는 남기고 묶음만 풉니다.
            const detach = <R extends { project_id: string | null }>(
              rows: R[]
            ) =>
              rows.map((row) =>
                row.project_id === id ? { ...row, project_id: null } : row
              )
            data.notes = detach(data.notes)
            data.links = detach(data.links)
          }
        }),
    }
  }

  return {
    projects: collection("projects"),
    notes: collection("notes"),
    links: collection("links"),
    seeded: {
      get: () => enqueue(async () => (await read()).seeded),
      set: (map) =>
        mutate((data) => {
          data.seeded = map
        }),
    },
  }
}

// ---------------------------------------------------------------------------
// 고른 파일 기억하기 (다음에 열 때 다시 고르지 않도록 브라우저에 보관)
// ---------------------------------------------------------------------------

const DB_NAME = "project-notes"
const DB_STORE = "kv"
const HANDLE_KEY = "save-file"

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(DB_STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDb()
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = run(db.transaction(DB_STORE, mode).objectStore(DB_STORE))
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  } finally {
    db.close()
  }
}

export async function rememberHandle(handle: SaveFileHandle) {
  await withStore("readwrite", (store) => store.put(handle, HANDLE_KEY))
}

export async function loadRememberedHandle(): Promise<SaveFileHandle | null> {
  try {
    const handle = await withStore<SaveFileHandle | undefined>(
      "readonly",
      (store) => store.get(HANDLE_KEY)
    )
    return handle ?? null
  } catch {
    return null
  }
}

export async function forgetHandle() {
  await withStore("readwrite", (store) => store.delete(HANDLE_KEY))
}
