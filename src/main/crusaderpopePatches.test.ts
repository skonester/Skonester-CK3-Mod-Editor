import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { GameIndex } from '../crusaderpope/main/indexer/gameIndex'
import { eolOf } from '../crusaderpope/main/indexer/override'
import { composeLoc } from '../crusaderpope/main/mods/edit'
import { History } from '../crusaderpope/main/portraits/modifiers'

// Lines of src/crusaderpope that Skonester changed (src/crusaderpope/PATCHES.md)
describe('override.ts eolOf', () => {
  it('reads a file of one line-end style as before', () => {
    expect(eolOf('a\nb\n')).toBe('\n')
    expect(eolOf('a\r\nb\r\n')).toBe('\r\n')
    expect(eolOf('one line')).toBe('\n')
  })

  it('takes the line end most lines of a mixed file have', () => {
    expect(eolOf('a\nb\nc\r\nd\n')).toBe('\n')
    expect(eolOf('a\r\nb\r\nc\nd\r\n')).toBe('\r\n')
    expect(eolOf('a\r\nb\n')).toBe('\r\n')
  })
})

describe('edit.ts composeLoc', () => {
  const loc = { lang: 'english', entry: 'brave:0 "Brave"', eol: '\n' as const, key: 'brave', file: 'x' }

  it('gives a localization file without a BOM one: the game skips such a file', () => {
    expect(composeLoc('l_english:\n old:0 "Old"\n', loc).content).toBe(
      '\uFEFFl_english:\n old:0 "Old"\n brave:0 "Brave"\n'
    )
  })

  it('keeps one BOM, and makes a new file with one', () => {
    expect(composeLoc('\uFEFFl_english:\n', loc).content).toBe('\uFEFFl_english:\n brave:0 "Brave"\n')
    expect(composeLoc(null, loc).content).toBe('\uFEFFl_english:\n brave:0 "Brave"\n')
  })
})

describe('modifiers.ts History.facts default date', () => {
  // Lady Barbara's three copies, one per bookmark, and the cases the old rule keeps
  const life = (id: string, birth: string | null, death: string | null): string =>
    [
      `${id} = {`,
      '\tfemale = yes',
      birth ? `\t${birth} = { birth = yes }` : '',
      death ? `\t${death} = { death = yes }` : '',
      '}'
    ].join('\n')
  const bookmarks = [
    'bm_867 = { start_date = 867.1.1 }',
    'bm_1066 = { start_date = 1066.9.15 }',
    'bm_1178 = { start_date = 1178.10.1 }'
  ]
  let dir: string
  let history: History

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'ck3-portrait-date-'))
    mkdirSync(join(dir, 'history/characters'), { recursive: true })
    mkdirSync(join(dir, 'common/bookmarks/bookmarks'), { recursive: true })
    writeFileSync(join(dir, 'common/bookmarks/bookmarks/00_bookmarks.txt'), bookmarks.join('\n'))
    writeFileSync(
      join(dir, 'history/characters/test.txt'),
      [
        life('barbara_0867', '847.1.1', '922.1.1'),
        life('barbara_1066', '1046.1.1', '1121.1.1'),
        life('barbara_1178', '1157.1.1', '1277.1.1'),
        life('child_at_867', '860.1.1', '920.1.1'),
        life('child_at_1178', '1170.1.1', '1240.1.1'),
        life('between_bookmarks', '1080.1.1', '1150.1.1'),
        life('unborn', null, '900.1.1')
      ].join('\n')
    )
    const idx = new GameIndex(dir, 'english')
    idx.scan()
    idx.parseAll()
    history = new History(idx)
  })
  afterAll(() => rmSync(dir, { recursive: true, force: true }))

  const at = (id: string): [number, number] | undefined => {
    const f = history.facts(id)
    return f ? [f.date, f.age] : undefined
  }

  it('shows a character not alive in 1066 at the bookmark they are grown up at', () => {
    expect(at('barbara_0867')).toEqual([8670101, 20])
    expect(at('barbara_1178')).toEqual([11781001, 21])
  })

  it('keeps 1066 for whoever is alive then', () => {
    expect(at('barbara_1066')).toEqual([10660915, 20])
  })

  it('keeps the old rule when no bookmark finds them grown up', () => {
    // their death when earlier, else 30 years after birth
    expect(at('child_at_867')).toEqual([9200101, 60])
    expect(at('child_at_1178')).toEqual([12000101, 30])
    expect(at('between_bookmarks')).toEqual([11100101, 30])
    expect(at('unborn')?.[0]).toBe(9000101)
  })

  it('leaves an asked-for date alone', () => {
    expect(history.facts('barbara_0867', 9000101)).toMatchObject({ date: 9000101, age: 53 })
  })
})
