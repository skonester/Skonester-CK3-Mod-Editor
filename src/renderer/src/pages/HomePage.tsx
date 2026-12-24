import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { formatDistanceToNow } from 'date-fns'
import {
  ChevronRight,
  FolderOpen,
  Layers,
  Plus,
  Search,
  Settings,
  Sparkles,
  Undo2
} from 'lucide-react'
import { toast } from 'sonner'
import type { ModContentEntry, ModContentType, ModsState } from '@shared/types'
import { versionMatches } from '@crusaderpope/shared/modRules'
import { useApp } from '../AppContext'
import ModPicker from '../components/ModPicker'
import NewEntryDialog from '../components/NewEntryDialog'
import NewModDialog from '../components/mods/NewModDialog'
import GameThumb from '../components/explore/GameThumb'
import { useSearchPalette } from '../components/explore/SearchPalette'
import { useOpenEntry } from '@/lib/openEntry'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Kbd } from '@/components/ui/kbd'
import { Spinner } from '@/components/ui/spinner'

/**
 * The app's front door. Before anything is set up it says what to set up; with
 * no mod picked it offers the mods there are and a new one; with a mod it is
 * that mod's home: what's in it — every event, decision, trait, character,
 * title … it adds or changes, by kind — each opening where it is edited (its
 * editor, else the reader's Edit view), what to make next, and the latest
 * changes, which Undo takes back.
 */

/** What the "New" menu offers: the app's editors' own creators, and any script type */
interface NewKind {
  label: string
  /** An index type made with NewEntryDialog… */
  type?: string
  /** …or an editor's create panel */
  to?: string
  search?: Record<string, string | boolean>
}

const NEW_KINDS: { group: string; kinds: NewKind[] }[] = [
  {
    group: 'Story',
    kinds: [
      { label: 'event', type: 'events' },
      { label: 'decision', type: 'decisions' },
      { label: 'character interaction', type: 'character_interactions' },
      { label: 'on action', type: 'on_action' }
    ]
  },
  {
    group: 'Characters',
    kinds: [
      { label: 'character', to: '/characters', search: { create: true } },
      { label: 'trait', type: 'traits' },
      { label: 'modifier', type: 'modifiers' },
      { label: 'opinion modifier', type: 'opinion_modifiers' },
      { label: 'dynasty', to: '/dynasties', search: { create: 'dynasty' } },
      { label: 'house', to: '/dynasties', search: { create: 'house' } }
    ]
  },
  {
    group: 'World',
    kinds: [
      { label: 'title', to: '/titles', search: { create: true } },
      { label: 'culture', to: '/cultures', search: { create: true } },
      { label: 'religion', to: '/religions', search: { create: true } },
      { label: 'faith', to: '/faiths', search: { create: true } },
      { label: 'rite', to: '/rites', search: { create: true } }
    ]
  },
  {
    group: 'Script',
    kinds: [
      { label: 'scripted effect', type: 'scripted_effects' },
      { label: 'scripted trigger', type: 'scripted_triggers' },
      { label: 'script value', type: 'script_values' }
    ]
  }
]

/** The creator an index type's "New" button uses */
function newKindFor(type: string, label: string): NewKind | null {
  for (const g of NEW_KINDS) {
    const k = g.kinds.find((k) => k.type === type)
    if (k) return k
  }
  const editors: Record<string, NewKind> = {
    characters: { label: 'character', to: '/characters', search: { create: true } },
    dynasties: { label: 'dynasty', to: '/dynasties', search: { create: 'dynasty' } },
    dynasty_houses: { label: 'house', to: '/dynasties', search: { create: 'house' } },
    landed_titles: { label: 'title', to: '/titles', search: { create: true } },
    'culture/cultures': { label: 'culture', to: '/cultures', search: { create: true } },
    'religion/religion_types': { label: 'religion', to: '/religions', search: { create: true } },
    faith: { label: 'faith', to: '/faiths', search: { create: true } },
    'religion/rite_types': { label: 'rite', to: '/rites', search: { create: true } }
  }
  if (editors[type]) return editors[type]
  if (['localization', 'images', 'models'].includes(type)) return null
  return { label: label.toLowerCase().replace(/s$/, ''), type }
}

/** The Home page's sections, each a set of index types */
const SECTIONS: { title: string; about: string; test: (type: string, group: string) => boolean }[] = [
  {
    title: 'Story & gameplay',
    about: 'What happens in game: events, decisions, interactions and the traits and modifiers they hand out',
    test: (t) =>
      /^(events|on_action|decisions|character_interactions|story_cycles|traits|modifiers|opinion_modifiers|nicknames|schemes\/|activities\/|artifacts\/|casus_belli_types|secret_types|hook_types|important_actions|lifestyle_perks|focuses|court_positions\/|council_tasks|scripted_rules|game_rules|game_rule_options)/.test(
        t
      )
  },
  {
    title: 'Characters & families',
    about: 'Historical characters, their dynasties and houses',
    test: (t) => /^(characters|dynasties|dynasty_houses|dynasty_|house_)/.test(t)
  },
  {
    title: 'Realm & world',
    about: 'Titles, holdings, laws, governments, buildings and armies',
    test: (t) =>
      /^(landed_titles|laws|law_groups|governments|holdings|districts|buildings|men_at_arms_types|title_types|trade\/|roads\/|bookmarks\/|subject_contracts\/|succession_election)/.test(
        t
      )
  },
  {
    title: 'Religion & culture',
    about: 'Religions, faiths, rites, doctrines, cultures and their traditions',
    test: (t, g) => g === 'religion' || t === 'faith' || t.startsWith('religion/') || t.startsWith('culture/')
  },
  {
    title: 'Script',
    about: 'Building blocks other script calls',
    test: (t) =>
      /^(scripted_effects|scripted_triggers|script_values|scripted_modifiers|scripted_lists|scripted_guis|customizable_localization|effect_localization|trigger_localization)/.test(
        t
      )
  },
  {
    title: 'Texts',
    about: 'Localization: every text the mod adds or replaces',
    test: (t) => t === 'localization'
  },
  {
    title: 'Graphics & sound',
    about: 'Pictures, 3D models and portrait settings',
    test: (t, g) => g === 'Graphics' || /^(genes|dna_data|portrait|event_backgrounds|scripted_animations|coat_of_arms\/|music|sound)/.test(t)
  },
  { title: 'Everything else', about: '', test: () => true }
]

const STATE_LABEL: Record<ModContentEntry['state'], string> = {
  added: 'new',
  overridden: 'changes game',
  same: 'same as game',
  removed: 'removed',
  merged: 'adds to game'
}

const SHOWN = 60

function EntryRow({ type, entry }: { type: string; entry: ModContentEntry }): React.JSX.Element {
  const openEntry = useOpenEntry()
  return (
    <button
      type="button"
      className="flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-sm hover:bg-muted"
      title={entry.file}
      onClick={() => void openEntry(type, entry.name, 'edit')}
    >
      <GameThumb path={entry.icon} size={20} fallback={<span className="size-5 shrink-0" />} />
      <span className="min-w-0 truncate">
        {entry.display && entry.display !== entry.name ? entry.display : entry.name}
      </span>
      {entry.display && entry.display !== entry.name && (
        <code className="min-w-0 truncate font-mono text-xs text-muted-foreground">{entry.name}</code>
      )}
      <Badge
        variant={entry.state === 'removed' ? 'destructive' : 'outline'}
        className="ml-auto shrink-0"
      >
        {STATE_LABEL[entry.state]}
      </Badge>
    </button>
  )
}

function TypeGroup({
  group,
  filter,
  onNew
}: {
  group: ModContentType
  filter: string
  onNew: (kind: NewKind) => void
}): React.JSX.Element | null {
  const [open, setOpen] = useState(false)
  const [all, setAll] = useState(false)
  const openSearch = useSearchPalette()
  const q = filter.trim().toLowerCase()
  const entries = q
    ? group.entries.filter(
        (e) => e.name.toLowerCase().includes(q) || e.display?.toLowerCase().includes(q)
      )
    : group.entries
  if (q && entries.length === 0) return null
  const shown = open || q !== ''
  const kind = newKindFor(group.type, group.label)
  return (
    <Collapsible open={shown} onOpenChange={setOpen}>
      <div className="flex items-center gap-2">
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-1 py-1 text-left text-sm font-medium hover:bg-muted"
          >
            <ChevronRight
              className={cn('size-4 shrink-0 transition-transform', shown && 'rotate-90')}
            />
            <span className="truncate">{group.label}</span>
            <Badge variant="secondary">{(q ? entries.length : group.count).toLocaleString()}</Badge>
          </button>
        </CollapsibleTrigger>
        {kind && (
          <Button size="sm" variant="ghost" onClick={() => onNew(kind)}>
            <Plus />
            New
          </Button>
        )}
      </div>
      <CollapsibleContent className="pl-5">
        {group.type === 'localization' ? (
          <p className="px-2 py-1 text-sm text-muted-foreground">
            Texts open with what shows them (an event, a trait …), or find one by its key or words
            in{' '}
            <button type="button" className="underline underline-offset-2" onClick={openSearch}>
              Search
            </button>
            .
          </p>
        ) : (
          <>
            {(all ? entries : entries.slice(0, SHOWN)).map((e) => (
              <EntryRow key={e.name} type={group.type} entry={e} />
            ))}
            {!all && entries.length > SHOWN && (
              <Button size="sm" variant="link" onClick={() => setAll(true)}>
                Show all {entries.length.toLocaleString()}
              </Button>
            )}
            {group.count > group.entries.length && all && (
              <p className="px-2 py-1 text-xs text-muted-foreground">
                The first {group.entries.length.toLocaleString()} — find the rest with Search.
              </p>
            )}
          </>
        )}
      </CollapsibleContent>
    </Collapsible>
  )
}

/** The menu of things to make */
function NewMenu({ onNew }: { onNew: (kind: NewKind) => void }): React.JSX.Element {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button>
          <Plus />
          Make something new
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        {NEW_KINDS.map((g, i) => (
          <DropdownMenuGroup key={g.group}>
            {i > 0 && <DropdownMenuSeparator />}
            <DropdownMenuLabel>{g.group}</DropdownMenuLabel>
            {g.kinds.map((k) => (
              <DropdownMenuItem key={k.label} onSelect={() => onNew(k)}>
                New {k.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The latest changes to the mod, newest first, the last one undoable */
function RecentChanges(): React.JSX.Element {
  const { undoSteps } = useApp()
  const [busy, setBusy] = useState(false)
  const undo = async (): Promise<void> => {
    setBusy(true)
    try {
      const r = await window.ck3tools.undo()
      if (!r) return
      if (r.refused) toast.error(`Can't undo “${r.label}”`, { description: r.refused })
      else toast.success(`Undid “${r.label}”`)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="font-heading">Recent changes</CardTitle>
        <CardDescription>Everything the app writes can be taken back</CardDescription>
      </CardHeader>
      <CardContent className="space-y-1">
        {undoSteps.length === 0 && (
          <p className="text-sm text-muted-foreground">No changes yet.</p>
        )}
        {undoSteps.slice(0, 6).map((s, i) => (
          <div key={s.id} className="flex items-center gap-2 text-sm">
            <span className="min-w-0 flex-1 truncate">{s.label}</span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {formatDistanceToNow(s.at, { addSuffix: true })}
            </span>
            {i === 0 && (
              <Button size="sm" variant="outline" disabled={busy} onClick={() => void undo()}>
                <Undo2 />
                Undo
              </Button>
            )}
          </div>
        ))}
        {undoSteps.length > 6 && (
          <Button asChild size="sm" variant="link" className="px-0">
            <Link to="/mods">All {undoSteps.length} changes</Link>
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

/** A mod's home: what it is, what's in it, what to do next */
function ModHome(): React.JSX.Element {
  const { selectedMod, indexStatus, dataRevision } = useApp()
  const mod = selectedMod!
  const modId = `mod/${mod.file}`
  const navigate = useNavigate()
  const openSearch = useSearchPalette()
  const openEntry = useOpenEntry()
  const [contents, setContents] = useState<ModContentType[] | null>(null)
  const [thumb, setThumb] = useState<string | null>(null)
  const [gameVersion, setGameVersion] = useState<string | undefined>(undefined)
  const [filter, setFilter] = useState('')
  const [creating, setCreating] = useState<NewKind | null>(null)

  const ready = indexStatus.state === 'ready'
  useEffect(() => {
    if (!ready) return
    let live = true
    void window.ck3tools.getModContents(modId).then((c) => live && setContents(c))
    return () => {
      live = false
    }
  }, [ready, modId, indexStatus.revision, dataRevision])
  useEffect(() => {
    let live = true
    setThumb(null)
    void window.ck3tools.modThumbnail(modId).then((t) => live && setThumb(t))
    void window.ck3tools.modsState().then((s) => live && setGameVersion(s.gameVersion))
    return () => {
      live = false
    }
  }, [modId])

  const sections = useMemo(() => {
    const left = [...(contents ?? [])]
    return SECTIONS.map((s) => {
      const types = left.filter((t) => s.test(t.type, t.group))
      for (const t of types) left.splice(left.indexOf(t), 1)
      return { ...s, types }
    }).filter((s) => s.types.length > 0)
  }, [contents])

  const fits = versionMatches(mod.supportedVersion ?? undefined, gameVersion)
  const total = (contents ?? []).reduce((n, t) => n + (t.type === 'localization' ? 0 : t.count), 0)
  const texts = contents?.find((t) => t.type === 'localization')?.count ?? 0

  const startNew = (kind: NewKind): void => {
    if (kind.to) void navigate({ to: kind.to, search: kind.search ?? {} })
    else setCreating(kind)
  }

  return (
    <>
      <Card>
        <CardContent className="flex flex-wrap items-center gap-4">
          {thumb ? (
            <img src={thumb} alt="" className="size-16 shrink-0 rounded-md object-cover" />
          ) : (
            <div className="flex size-16 shrink-0 items-center justify-center rounded-md bg-muted">
              <Layers className="size-6 text-muted-foreground" />
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <h2 className="truncate font-heading text-xl font-semibold">{mod.name}</h2>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              {mod.version && <Badge variant="outline">v{mod.version}</Badge>}
              <Badge
                variant={fits === false ? 'destructive' : 'outline'}
                title={
                  fits === false
                    ? `Made for game version ${mod.supportedVersion}; the game here is ${gameVersion}`
                    : undefined
                }
              >
                game {mod.supportedVersion ?? '?'}
              </Badge>
              {gameVersion && <span>· installed game {gameVersion}</span>}
              <span className="truncate font-mono">· {mod.file}</span>
            </div>
            {fits === false && (
              <p className="text-xs text-destructive">
                The descriptor says it's for {mod.supportedVersion}: once it works on{' '}
                {gameVersion}, update its supported version on the Mods page.
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void window.ck3tools.openModFolder(modId)}
            >
              <FolderOpen />
              Open folder
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/mods">
                <Layers />
                Mods & playsets
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card size="sm">
          <CardHeader>
            <CardTitle className="font-heading">Change anything</CardTitle>
            <CardDescription>
              Find any event, trait, character, title… of the game or your mod. Open it to read it
              as plain language or edit its texts and script — a game entry is copied into your mod
              first.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={openSearch}>
              <Search />
              Search the game
              <Kbd className="ml-1">Ctrl K</Kbd>
            </Button>
            <NewMenu onNew={startNew} />
          </CardContent>
        </Card>
        <RecentChanges />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading">What's in {mod.name}</CardTitle>
          <CardDescription>
            {!ready
              ? indexStatus.state === 'indexing'
                ? `Reading the game and your mod — ${indexStatus.phase ?? 'starting'}…`
                : indexStatus.state === 'error'
                  ? 'The game index failed — see Settings.'
                  : 'Turn the game index on in Settings to see what the mod contains.'
              : contents === null
                ? 'Loading…'
                : contents.length === 0
                  ? 'Nothing yet — make something new, or copy a game entry into the mod from Search.'
                  : `${total.toLocaleString()} entries your mod adds or changes${texts ? `, plus ${texts.toLocaleString()} lines of text` : ''}. Click one to edit it.`}
          </CardDescription>
        </CardHeader>
        {ready && contents !== null && contents.length > 0 && (
          <CardContent className="space-y-5">
            <Input
              type="search"
              className="max-w-sm"
              placeholder="Filter by key or name…"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
            {sections.map((s) => (
              <section key={s.title} className="space-y-1">
                <div>
                  <h3 className="font-heading text-sm font-semibold">{s.title}</h3>
                  {s.about && <p className="text-xs text-muted-foreground">{s.about}</p>}
                </div>
                {s.types.map((t) => (
                  <TypeGroup key={t.type} group={t} filter={filter} onNew={startNew} />
                ))}
              </section>
            ))}
          </CardContent>
        )}
        {!ready && indexStatus.state === 'indexing' && (
          <CardContent>
            <Spinner />
          </CardContent>
        )}
      </Card>

      {creating?.type && (
        <NewEntryDialog
          type={creating.type}
          label={creating.label}
          onClose={() => setCreating(null)}
          onCreated={(key) => {
            const type = creating.type!
            setCreating(null)
            void openEntry(type, key, 'edit')
          }}
        />
      )}
    </>
  )
}

/** No mod picked yet: the mods there are, and a new one */
function PickMod(): React.JSX.Element {
  const { refreshMods } = useApp()
  const [state, setState] = useState<ModsState | null>(null)
  const [newMod, setNewMod] = useState(false)
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading">Pick the mod to work on</CardTitle>
        <CardDescription>
          The editors read the game and write only into this mod. You can switch any time from the
          top of the sidebar.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ModPicker plain />
        <Button
          variant="outline"
          onClick={() =>
            void window.ck3tools.modsState().then((s) => {
              setState(s)
              setNewMod(true)
            })
          }
        >
          <Plus />
          Create a new mod
        </Button>
      </CardContent>
      {newMod && state && (
        <NewModDialog
          state={state}
          defaultTarget=""
          onClose={() => setNewMod(false)}
          onCreate={async (req) => {
            await window.ck3tools.createMod(req)
            await refreshMods()
            setNewMod(false)
            toast.success(`Created ${req.name}`, { description: 'It is the selected mod.' })
          }}
        />
      )}
    </Card>
  )
}

/** Nothing set up: the two folders the app needs */
function Setup(): React.JSX.Element {
  const { settings, updateSettings } = useApp()
  const [busy, setBusy] = useState(false)
  const detect = async (): Promise<void> => {
    setBusy(true)
    try {
      const found = await window.ck3tools.detectPaths()
      await updateSettings({
        gameDir: settings?.gameDir ?? found.gameDir,
        modDir: settings?.modDir ?? found.modDir
      })
      if (!found.gameDir || !found.modDir) {
        toast.error("Couldn't find everything", { description: 'Set the rest in Settings.' })
      }
    } finally {
      setBusy(false)
    }
  }
  const row = (label: string, value: string | null | undefined, about: string): React.JSX.Element => (
    <div className="space-y-0.5">
      <div className="flex items-center gap-2 text-sm font-medium">
        <span
          className={cn('size-2 rounded-full', value ? 'bg-primary' : 'bg-destructive')}
          aria-hidden
        />
        {label}
      </div>
      <p className="pl-4 font-mono text-xs break-all text-muted-foreground">{value ?? 'not set'}</p>
      <p className="pl-4 text-xs text-muted-foreground">{about}</p>
    </div>
  )
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading">Set up in two steps</CardTitle>
        <CardDescription>The app needs to know where the game and your mods are.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {row(
          'Crusader Kings III',
          settings?.gameDir,
          'The game’s “game” folder, read for everything the base game defines.'
        )}
        {row(
          'Your mods',
          settings?.modDir,
          'Documents\\Paradox Interactive\\Crusader Kings III\\mod — where your mods live.'
        )}
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => void detect()}>
            {busy ? <Spinner /> : <Sparkles />}
            Find them for me
          </Button>
          <Button asChild variant="outline">
            <Link to="/settings">
              <Settings />
              Choose in Settings
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export default function HomePage(): React.JSX.Element {
  const { settings, selectedMod } = useApp()
  const configured = Boolean(settings?.gameDir && settings?.modDir)
  return (
    <div className="mx-auto max-w-5xl space-y-5 p-7 pt-6">
      <header>
        <h1 className="font-heading text-2xl font-semibold">
          {configured && selectedMod ? 'Home' : 'Welcome'}
        </h1>
        {!(configured && selectedMod) && (
          <p className="text-sm text-muted-foreground">
            Make and change Crusader Kings III mods — characters, titles, religions and cultures in
            forms, everything else as plain text and script.
          </p>
        )}
      </header>
      {!configured ? <Setup /> : !selectedMod ? <PickMod /> : <ModHome />}
    </div>
  )
}
