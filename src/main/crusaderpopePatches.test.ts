import { describe, expect, it } from 'vitest'
import { eolOf } from '../crusaderpope/main/indexer/override'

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
