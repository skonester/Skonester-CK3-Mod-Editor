import { useLocation, useNavigate } from '@tanstack/react-router'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

/**
 * Editors that are one tool in the sidebar, each a tab of it: a character's
 * dynasty and house beside the characters, a faith's religion and rites beside
 * the faiths. Each tab is its own page (deep links keep working); the header
 * names the tool and switches between them.
 */
export const EDITOR_GROUPS = {
  characters: {
    title: 'Characters',
    tabs: [
      { to: '/characters', label: 'Characters' },
      { to: '/dynasties', label: 'Dynasties & houses' }
    ]
  },
  religion: {
    title: 'Religion',
    tabs: [
      { to: '/religions', label: 'Religions' },
      { to: '/faiths', label: 'Faiths' },
      { to: '/rites', label: 'Rites' }
    ]
  }
} as const

export type EditorGroup = keyof typeof EDITOR_GROUPS

export default function EditorTabs({
  group,
  children
}: {
  group: EditorGroup
  /** More at the end of the header line */
  children?: React.ReactNode
}): React.JSX.Element {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const g = EDITOR_GROUPS[group]
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <h1 className="font-heading text-2xl font-semibold">{g.title}</h1>
      <Tabs
        value={pathname}
        // (search={} so a tab always lands on its list, never in another tab's row)
        onValueChange={(to) => void navigate({ to, search: {} } as never)}
      >
        <TabsList>
          {g.tabs.map((t) => (
            <TabsTrigger key={t.to} value={t.to}>
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {children}
    </header>
  )
}
