import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { describe, expect, it } from 'vitest'
import { getCharacter, listCharacters, saveCharacter } from './characters'
import { getCultureData, saveCulture } from './cultures'
import { getDynastyData, saveDynasty, saveHouse } from './dynasties'
import { getReligionData } from './religions'
import { effectiveFiles } from './refdata'
import { getTitle, getTitleData, saveTitle } from './titles'
import { getTitleHistory, levelKeys, PROSPERITY_KEY, saveTitleHistoryEntry } from './titleHistory'

// Opt-in audit of real 1.21 game data (CK3_GAME_DIR: …/ck3-mod-base/base/game, or
// an installed game's data folder). Every write targets a temporary copy: the
// copied folders play the mod, and a no-op save of each editor's rows must
// leave every byte as it was. Large databases are sampled evenly.
const game = process.env.CK3_GAME_DIR
const is121 = !!game && existsSync(join(game, 'common', 'districts'))

/** Every n-th item, so a sample spans the whole list */
const sample = <T,>(items: T[], max: number): T[] =>
  items.length <= max ? items : items.filter((_, i) => i % Math.ceil(items.length / max) === 0)

const DIRS = [
  'history/characters',
  'history/titles',
  'common/culture/cultures',
  'common/dynasties',
  'common/dynasty_houses',
  'common/landed_titles'
]

describe.skipIf(!is121)('supplied CK3 1.21 game data', () => {
  it('reads 1.21 content: Prosperity history, precept doctrines, new cultures', () => {
    expect(levelKeys(game!)[0]).toBe(PROSPERITY_KEY)
    const data = getReligionData(game!, null, [])
    expect(data.groups.some((g) => g.category === 'precepts')).toBe(true)
    expect(data.groups.map((g) => g.id)).toContain('doctrine_usury')
    const cultures = getCultureData(game!, null, []).cultures.map((c) => c.id)
    expect(cultures).toEqual(expect.arrayContaining(['italo_norman', 'norse_gael', 'novgorodian']))
    // (01_admin_titles.txt: `e_andong = { 867.1.1 = { change_prosperity_level = 0 } … }`)
    expect(getTitleHistory(game!, null, [], 'e_andong')[0]).toMatchObject({
      date: '867.1.1',
      changeDevelopmentLevel: '0'
    })
    const history = effectiveFiles(game!, null, [], 'history/titles', true)
      .map((f) => readFileSync(f, 'utf-8'))
      .join('\n')
    expect(history).toContain(PROSPERITY_KEY)
    expect(history).not.toContain('change_development_level')
  }, 60000)

  it('round-trips characters, cultures, dynasties, houses, titles and title history byte for byte', () => {
    const scratch = mkdtempSync(join(tmpdir(), 'ck3-121-audit-'))
    try {
      for (const dir of DIRS) {
        mkdirSync(join(scratch, dir), { recursive: true })
        cpSync(join(game!, dir), join(scratch, dir), { recursive: true })
      }
      const originals = new Map(
        DIRS.flatMap((dir) => effectiveFiles(null, scratch, [], dir, true)).map((file) => [
          file,
          readFileSync(file)
        ])
      )

      // Characters: every file, a sample of its characters
      const characters = sample(listCharacters(scratch), 3000)
      expect(characters.length).toBeGreaterThan(1000)
      for (const c of characters) {
        const detail = getCharacter(scratch, c.file, c.id)
        expect(detail, `${c.file} ${c.id}`).not.toBeNull()
        expect(saveCharacter(scratch, c.file, c.id, detail!), `${c.file} ${c.id}`).toEqual({
          ok: true
        })
      }

      // Cultures: all of them
      const cultures = getCultureData(game!, scratch, []).cultures.filter((c) => c.inMod)
      expect(cultures.length).toBeGreaterThan(100)
      for (const c of cultures) {
        expect(
          saveCulture(game!, scratch, [], c.file, c.id, {
            color: c.color?.hex ?? null,
            ethos: c.ethos,
            heritage: c.heritage,
            language: c.language,
            martialCustom: c.martialCustom,
            headDetermination: c.headDetermination,
            traditions: c.traditions,
            nameList: c.nameList,
            parents: c.parents,
            created: c.created,
            coaGfx: c.coaGfx,
            buildingGfx: c.buildingGfx,
            clothingGfx: c.clothingGfx,
            unitGfx: c.unitGfx,
            houseCoaFrame: c.houseCoaFrame,
            ethnicities: c.ethnicities
          }),
          c.id
        ).toEqual({ ok: true })
      }

      // Dynasties and houses: a sample of each
      const dyn = getDynastyData(game!, scratch, [])
      for (const d of sample(dyn.dynasties.filter((d) => d.inMod), 800)) {
        expect(
          saveDynasty(scratch, d.file, d.id, {
            name: d.name,
            prefix: d.prefix,
            motto: d.motto,
            culture: d.culture
          }),
          d.id
        ).toEqual({ ok: true })
      }
      for (const h of sample(dyn.houses.filter((h) => h.inMod), 400)) {
        expect(
          saveHouse(scratch, h.file, h.id, {
            name: h.name,
            prefix: h.prefix,
            motto: h.motto,
            dynasty: h.dynasty
          }),
          h.id
        ).toEqual({ ok: true })
      }

      // Landed titles and their history: a sample across every tier
      const titles = sample(
        getTitleData(game!, scratch, []).titles.filter((t) => t.inMod),
        250
      )
      let entries = 0
      for (const t of titles) {
        const detail = getTitle(game!, scratch, [], t.id)
        expect(detail, t.id).not.toBeNull()
        expect(
          saveTitle(scratch, detail!.file, t.id, {
            color: detail!.color?.hex ?? null,
            capital: detail!.capital,
            province: detail!.province,
            flags: detail!.flags,
            culturalNames: detail!.culturalNames
          }),
          t.id
        ).toEqual({ ok: true })
        for (const e of getTitleHistory(null, scratch, [], t.id)) {
          expect(
            saveTitleHistoryEntry(scratch, e.file, t.id, e.titleBlock, e.index, e, game!),
            `${t.id} ${e.date}`
          ).toEqual({ ok: true })
          entries++
        }
      }
      expect(entries).toBeGreaterThan(100)

      for (const [file, before] of originals)
        expect(readFileSync(file).equals(before), file).toBe(true)
    } finally {
      rmSync(scratch, { recursive: true, force: true })
    }
  }, 600000)
})
