import { describe, expect, it } from 'vitest'
import { join } from 'path'
import { strayFiles } from './modWrite'

describe('strayFiles', () => {
  const base = join('C:', 'Users', 'me', 'Documents', 'Paradox Interactive', 'Crusader Kings III')
  const mod = join(base, 'mod', 'ladybarbara')
  const repo = join('D:', 'repos', 'cheat-menu')

  it('passes a file inside any of the mods, a mod outside the mod folder too', () => {
    expect(strayFiles([join(mod, 'events', 'a.txt'), join(repo, 'common', 'b.txt')], [mod, repo])).toEqual([])
  })

  it('stops a file of another copy of the mod, a sibling folder and the mod folder itself', () => {
    const copy = join('E:', 'scratch', 'mods', 'ladybarbara', 'events', 'a.txt')
    const sibling = join(base, 'mod', 'ladybarbara2', 'a.txt')
    expect(strayFiles([copy, sibling, mod], [mod])).toEqual([copy, sibling, mod])
  })

  it.runIf(process.platform === 'win32')('compares case-insensitively on Windows', () => {
    expect(strayFiles([join(mod.toUpperCase(), 'events', 'a.txt')], [mod])).toEqual([])
  })

  it('stops everything when there are no mods', () => {
    expect(strayFiles([join(mod, 'a.txt')], ['', ''])).toEqual([join(mod, 'a.txt')])
  })
})
