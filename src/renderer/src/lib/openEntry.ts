import { useCallback } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { editorFor, useReader, type ReaderView } from '@/components/story/ReaderProvider'
import { assetTarget } from './assetLinks'

/**
 * Opens an entry the game index knows (`type` an index type id, `name` its
 * key) where it can be edited — the app's editor for it, a mod character by
 * its history file, a picture or model on the Models & Images page — or else
 * in the reader: as plain language, or (`view: 'edit'`) at its texts and
 * script, to change them in the mod.
 */
export function useOpenEntry(): (type: string, name: string, view?: ReaderView) => Promise<void> {
  const navigate = useNavigate()
  const read = useReader()
  return useCallback(
    async (type: string, name: string, view?: ReaderView) => {
      if (type === 'images' || type === 'models') {
        void navigate(assetTarget(name))
        return
      }
      const target = await editorFor({ type, name })
      if (target) void navigate(target)
      else read({ type, name }, view)
    },
    [navigate, read]
  )
}
