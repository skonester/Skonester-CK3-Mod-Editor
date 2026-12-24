import { writeFileSync } from 'fs'
import { isAbsolute, relative, resolve } from 'path'

/**
 * How the editors write a mod's text files. The app records each write for
 * undo (modsHost.ts installs that at startup); without it — the unit tests,
 * scripts — a write is just a write.
 */
type Recorder = (path: string, write: () => string | Uint8Array) => void

let record: Recorder = (_path, write) => {
  write()
}

export function setModWriteRecorder(r: Recorder): void {
  record = r
}

/** Writes a text file of the selected mod (UTF-8), recorded for undo when the app runs */
export function writeModText(path: string, text: string): void {
  record(path, () => {
    writeFileSync(path, text, 'utf-8')
    return text
  })
}

/**
 * Writes a mod file's exact bytes, recorded for undo like `writeModText` — for
 * files that aren't UTF-8 (vanilla title history has Windows-1252 comments),
 * read as Latin-1 so every byte survives an edit.
 */
export function writeModBytes(path: string, bytes: Uint8Array): void {
  record(path, () => {
    writeFileSync(path, bytes)
    return bytes
  })
}

/**
 * The files that lie in none of these folders (mod roots) — a write the app
 * must refuse. (On Windows `relative` compares paths case-insensitively, like
 * the file system.)
 */
export function strayFiles(files: string[], roots: string[]): string[] {
  const dirs = roots.filter(Boolean).map((r) => resolve(r))
  return files.filter((f) => {
    const file = resolve(f)
    return !dirs.some((d) => {
      const r = relative(d, file)
      return r !== '' && !r.startsWith('..') && !isAbsolute(r)
    })
  })
}
