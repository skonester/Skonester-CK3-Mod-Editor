import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { appendBlock } from './scriptFile'

describe('appendBlock and the byte order mark', () => {
  let dir: string
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'ck3-append-'))
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))
  const bytes = (file: string): Buffer => readFileSync(join(dir, file))
  const BOM = Buffer.from([0xef, 0xbb, 0xbf])

  it('starts a new file with one BOM, as vanilla script files do', () => {
    appendBlock(join(dir, 'sub'), 'new.txt', ['a = {', '\tname = "Bárbara"', '}'])
    expect(bytes('sub/new.txt').toString('utf-8')).toBe('\uFEFFa = {\n\tname = "Bárbara"\n}\n')
  })

  it("keeps an existing file's BOM, once", () => {
    writeFileSync(join(dir, 'bom.txt'), '\uFEFFa = {\r\n}\r\n', 'utf-8')
    appendBlock(dir, 'bom.txt', ['b = {', '}'])
    expect(bytes('bom.txt').toString('utf-8')).toBe('\uFEFFa = {\r\n}\r\n\r\nb = {\r\n}\r\n')
  })

  it('leaves an existing file without a BOM without one', () => {
    writeFileSync(join(dir, 'plain.txt'), 'a = {\n}\n', 'utf-8')
    appendBlock(dir, 'plain.txt', ['b = {', '}'])
    expect(bytes('plain.txt').subarray(0, 3).equals(BOM)).toBe(false)
    expect(bytes('plain.txt').toString('utf-8')).toBe('a = {\n}\n\nb = {\n}\n')
  })
})
