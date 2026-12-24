import { useCallback, useEffect, useState } from 'react'
import { ChevronRight, Copy, FileCode, Languages, RotateCcw, Save, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import type { EntityKey } from '@crusaderpope/shared/api'
import type { DefSiteView, EntityDetail, EntryText, OverridePlan } from '@shared/types'
import { useApp } from '@/AppContext'
import FormSection from '@/components/FormSection'
import Hint from '@/components/Hint'
import { modTouchLabel, siteLabel } from '@/lib/indexLinks'
import { cn } from '@/lib/utils'
import { errorText } from '@/components/mods/modParts'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { FieldLabel } from '@/components/ui/field'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'

/**
 * The reader's Edit view: any entry the game index knows, changed where it is
 * written. Its texts in game (name, description, an event's title, texts and
 * options) are edited as plain text; its script as written, in the selected
 * mod's own file — a definition the mod doesn't have yet (the game's, another
 * mod's) is copied into it first. Every save is one undo step, through
 * CrusaderPope's writers (the statement is found again by its text, so an edit
 * elsewhere in the file doesn't block it).
 */

const sameMod = (a: string | undefined, b: string | null): boolean =>
  !!a && !!b && a.toLowerCase() === b.toLowerCase()

/** Tab inserts a tab and Ctrl+S saves, in a script or text box */
function editKeys(
  e: React.KeyboardEvent<HTMLTextAreaElement>,
  value: string,
  set: (v: string) => void,
  save: () => void
): void {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault()
    save()
    return
  }
  if (e.key !== 'Tab' || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return
  e.preventDefault()
  const el = e.currentTarget
  const { selectionStart: s, selectionEnd: end } = el
  set(value.slice(0, s) + '\t' + value.slice(end))
  requestAnimationFrame(() => el.setSelectionRange(s + 1, s + 1))
}

/** One of the entry's texts in game, saved into the selected mod */
function TextRow({
  text,
  modId,
  onSaved
}: {
  text: EntryText
  modId: string | null
  onSaved: () => void
}): React.JSX.Element {
  const [draft, setDraft] = useState(text.text ?? '')
  const [busy, setBusy] = useState(false)
  // (a fresh read after a save, or the file changed under it)
  useEffect(() => setDraft(text.text ?? ''), [text.text])
  const dirty = draft !== (text.text ?? '')
  const own = sameMod(text.mod, modId)
  const save = async (): Promise<void> => {
    if (!dirty || busy) return
    setBusy(true)
    try {
      const r = await window.ck3tools.editLoc(text.key, draft)
      toast.success(`Saved the text of ${text.key}`, {
        description: [`${r.rel}:${r.line}`, ...r.notes].join(' — ')
      })
      onSaved()
    } catch (e) {
      toast.error(`Couldn't save ${text.key}`, { description: errorText(e) })
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <FieldLabel>{text.role}</FieldLabel>
        <code className="truncate font-mono text-xs text-muted-foreground" title={text.key}>
          {text.key}
        </code>
      </div>
      <Textarea
        value={draft}
        rows={1}
        placeholder={text.text === undefined ? 'No text yet — type one to add it' : undefined}
        disabled={busy}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          // (a text is one line in the file: Enter saves, Shift+Enter is a line break)
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            void save()
          } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
            e.preventDefault()
            void save()
          }
        }}
      />
      <div className="flex items-start justify-between gap-2">
        <Hint
          value={
            own
              ? `In your mod — ${text.rel}:${text.line}`
              : text.rel
                ? `The game's text (${siteLabel(text.rel, text.line ?? 0)}) — saving writes your own version into your mod's localization/replace folder`
                : "No file has this text yet — saving adds it to your mod's localization file"
          }
        />
        {dirty && (
          <div className="flex shrink-0 gap-1.5">
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => setDraft(text.text ?? '')}>
              <RotateCcw />
              Revert
            </Button>
            <Button size="sm" disabled={busy} onClick={() => void save()}>
              {busy ? <Spinner /> : <Save />}
              Save
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

/** A definition the selected mod has: its script as written, editable */
function OwnScript({
  entry,
  def,
  onChanged
}: {
  entry: EntityKey
  def: DefSiteView
  onChanged: () => void
}): React.JSX.Element {
  const at = def.src!
  const [original, setOriginal] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let live = true
    void window.ck3tools.scriptText(at).then((t) => {
      if (!live) return
      setProblem(t.problem ?? null)
      setOriginal(t.problem ? null : t.text)
      setDraft(t.problem ? '' : t.text)
    })
    return () => {
      live = false
    }
    // (the anchor moves with every save: its offsets and checksums are new)
  }, [at.file, at.s, at.e, at.hash])

  const dirty = original !== null && draft !== original
  const save = async (): Promise<void> => {
    if (!dirty || busy) return
    setBusy(true)
    try {
      const r = await window.ck3tools.editScript({
        op: 'replace',
        at,
        text: draft,
        label: `Edited ${entry.name}`
      })
      toast.success(`Saved ${entry.name}`, {
        description: [`${r.rel}:${r.line}`, ...r.notes].join(' — ')
      })
      onChanged()
    } catch (e) {
      toast.error(`Couldn't save ${entry.name}`, { description: errorText(e) })
    } finally {
      setBusy(false)
    }
  }
  const remove = async (): Promise<void> => {
    setBusy(true)
    try {
      const r = await window.ck3tools.editScript({
        op: 'removeDef',
        at,
        label: `Removed ${entry.name}`
      })
      toast.success(`Removed ${entry.name} from ${r.mod.name}`, {
        description: 'Undo in the sidebar brings it back.'
      })
      onChanged()
    } catch (e) {
      toast.error(`Couldn't remove ${entry.name}`, { description: errorText(e) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="truncate font-mono" title={def.file}>
          {siteLabel(def.file, def.line)}
        </span>
        <Button
          size="xs"
          variant="ghost"
          title="Open the file in your text editor"
          onClick={() =>
            void window.ck3tools
              .openInEditor(def.absPath, def.line)
              .then((r) => !r.ok && toast.error(r.error))
          }
        >
          <FileCode />
          Text editor
        </Button>
      </div>
      {problem !== null ? (
        <Alert variant="destructive">
          <AlertTitle>Can't edit this here</AlertTitle>
          <AlertDescription>{problem}</AlertDescription>
        </Alert>
      ) : original === null ? (
        <Spinner />
      ) : (
        <Textarea
          value={draft}
          wrap="off"
          spellCheck={false}
          disabled={busy}
          aria-label={`Script of ${entry.name}`}
          // (a fixed, resizable box that scrolls inside itself: sized to a long script it would stretch the sheet)
          className="h-[55vh] min-h-40 min-w-0 resize-y overflow-auto font-mono text-xs leading-relaxed whitespace-pre field-sizing-fixed [tab-size:4]"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => editKeys(e, draft, setDraft, () => void save())}
        />
      )}
      <div className="flex items-center gap-1.5">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button size="sm" variant="ghost" disabled={busy || original === null}>
              <Trash2 />
              Remove from mod
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove {entry.name} from your mod?</AlertDialogTitle>
              <AlertDialogDescription>
                Its whole definition is cut from {def.file}. If the game has its own, the game's
                comes back into effect. Undo in the sidebar takes this back.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep it</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={() => void remove()}>
                Remove
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <div className="ml-auto flex gap-1.5">
          {dirty && (
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => setDraft(original!)}>
              <RotateCcw />
              Revert
            </Button>
          )}
          <Button size="sm" disabled={!dirty || busy} onClick={() => void save()}>
            {busy ? <Spinner /> : <Save />}
            Save script
          </Button>
        </div>
      </div>
      <Hint value="Ctrl+S saves. The script is checked for unbalanced braces and quotes before it's written." />
    </div>
  )
}

/** A definition the selected mod doesn't have, read-only */
function OtherScript({ def, open }: { def: DefSiteView; open?: boolean }): React.JSX.Element {
  const [shown, setShown] = useState(open ?? false)
  return (
    <Collapsible open={shown} onOpenChange={setShown}>
      <CollapsibleTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center gap-1.5 text-left text-xs text-muted-foreground hover:text-foreground"
        >
          <ChevronRight className={cn('size-3.5 transition-transform', shown && 'rotate-90')} />
          <Badge variant={def.origin?.mod ? 'default' : 'secondary'}>
            {def.origin?.name ?? 'Game'}
          </Badge>
          <span className="truncate font-mono" title={def.file}>
            {siteLabel(def.file, def.line)}
          </span>
          {def.overridden && <span className="shrink-0">(replaced by a later definition)</span>}
          {def.origin?.hiddenBy && (
            <span className="shrink-0">(file hidden by {def.origin.hiddenBy.name})</span>
          )}
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <pre className="mt-2 max-h-96 overflow-auto rounded-md border bg-muted/40 p-2 font-mono text-xs leading-relaxed [tab-size:4]">
          {def.source}
        </pre>
      </CollapsibleContent>
    </Collapsible>
  )
}

/** Copies the entry into the selected mod, after showing where it would go */
function CopyIntoMod({
  entry,
  onCopied
}: {
  entry: EntityKey
  onCopied: () => void
}): React.JSX.Element | null {
  const [plan, setPlan] = useState<OverridePlan | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let live = true
    void window.ck3tools
      .overridePlan(entry.type, entry.name)
      .then((p) => live && setPlan(p))
      .catch(
        (e: Error) =>
          live &&
          setPlan({ problem: errorText(e), merging: false, loc: false, copy: { notes: [] }, file: { notes: [] } })
      )
    return () => {
      live = false
    }
  }, [entry.type, entry.name])
  if (!plan) return <Spinner />
  const blocked = plan.problem ?? plan.copy.disabled
  const copy = async (): Promise<void> => {
    setBusy(true)
    try {
      const r = await window.ck3tools.overrideEntry({ type: entry.type, name: entry.name, mode: 'copy' })
      toast.success(
        r.action === 'opened' ? `${entry.name} is in your mod already` : `Copied ${entry.name} into ${r.mod.name}`,
        { description: [`${r.rel}${r.line ? `:${r.line}` : ''}`, ...r.notes].join(' — ') }
      )
      onCopied()
    } catch (e) {
      toast.error(`Couldn't copy ${entry.name}`, { description: errorText(e) })
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="space-y-2 rounded-md border border-dashed p-3">
      <p className="text-sm">
        Your mod doesn't change {entry.name} yet. To edit it, copy it into your mod first, then
        change the copy here.{' '}
        {plan.merging
          ? 'Your copy adds to the game’s own (these merge) instead of replacing it.'
          : 'In game, your copy replaces the original.'}
      </p>
      {blocked ? (
        <Hint value={blocked} />
      ) : (
        <>
          {plan.copy.target && <Hint label="Goes into" value={<code className="font-mono">{plan.copy.target}</code>} />}
          {plan.copy.notes.map((n) => (
            <Hint key={n} value={n} />
          ))}
        </>
      )}
      <Button size="sm" disabled={busy || !!blocked} onClick={() => void copy()}>
        {busy ? <Spinner /> : <Copy />}
        Copy into my mod
      </Button>
    </div>
  )
}

export default function EntryEditor({ entry }: { entry: EntityKey }): React.JSX.Element {
  const { selectedMod, indexStatus } = useApp()
  const modId = selectedMod ? `mod/${selectedMod.file}` : null
  const [detail, setDetail] = useState<EntityDetail | null | undefined>(undefined)
  const [texts, setTexts] = useState<EntryText[] | null>(null)

  const load = useCallback(async () => {
    const [d, t] = await Promise.all([
      window.ck3tools.getEntryDetail(entry.type, entry.name),
      window.ck3tools.getEntryTexts(entry.type, entry.name)
    ])
    setDetail(d)
    setTexts(t)
  }, [entry.type, entry.name])

  useEffect(() => {
    void load().catch(() => setDetail(null))
    // (the index took in a change — this view's, another editor's, an undo)
  }, [load, indexStatus.revision])

  if (indexStatus.state !== 'ready') {
    return (
      <p className="text-sm text-muted-foreground">
        {indexStatus.state === 'indexing'
          ? 'The game index is still being built — editing opens when it is ready.'
          : 'Editing needs the game index (Settings → Game index).'}
      </p>
    )
  }
  if (detail === undefined) return <Spinner />
  if (detail === null) {
    return <p className="text-sm text-muted-foreground">The index doesn't know {entry.name}.</p>
  }

  const own = detail.defs.filter((d) => d.src && sameMod(d.src.mod ?? d.origin?.mod, modId))
  const others = detail.defs.filter((d) => !own.includes(d))
  const touch = modTouchLabel(detail.mod)
  const scriptless = detail.type === 'localization'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="secondary">{detail.typeLabel}</Badge>
        {detail.display && detail.display !== detail.name && (
          <span className="text-sm font-medium">{detail.display}</span>
        )}
        {touch && (
          <Badge variant="outline" title={touch.detail}>
            {touch.label}
          </Badge>
        )}
      </div>

      {!selectedMod && (
        <Alert>
          <AlertTitle>No mod selected</AlertTitle>
          <AlertDescription>Pick the mod to edit in the sidebar first.</AlertDescription>
        </Alert>
      )}

      {texts && texts.length > 0 && (
        <FormSection
          title={
            <span className="inline-flex items-center gap-1.5">
              <Languages className="size-4" />
              Texts in game
            </span>
          }
        >
          {texts.map((t) => (
            <TextRow key={t.key} text={t} modId={modId} onSaved={() => void load()} />
          ))}
        </FormSection>
      )}

      {!scriptless && (
        <FormSection title="Script">
          {own.map((d) => (
            <OwnScript key={`${d.file}:${d.line}`} entry={entry} def={d} onChanged={() => void load()} />
          ))}
          {own.length === 0 && selectedMod && <CopyIntoMod entry={entry} onCopied={() => void load()} />}
          {others.length > 0 && (
            <div className="space-y-2">
              {own.length > 0 && (
                <p className="text-xs text-muted-foreground">Other definitions of {entry.name}:</p>
              )}
              {others.map((d, i) => (
                <OtherScript
                  key={`${d.file}:${d.line}`}
                  def={d}
                  open={own.length === 0 && i === others.length - 1}
                />
              ))}
            </div>
          )}
        </FormSection>
      )}
    </div>
  )
}
