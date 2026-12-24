import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import type { NewEntryPlan } from '@shared/types'
import Hint from './Hint'
import { errorText } from './mods/modParts'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'

/**
 * A new entry of any script type in the selected mod — an event, a decision,
 * a trait, a modifier … — written from the game's own template for that type
 * (CrusaderPope's createEntry: the definition in the mod's file for the type,
 * its name text in the mod's localization), then opened to edit. One undo step.
 */
export default function NewEntryDialog({
  type,
  label,
  onClose,
  onCreated
}: {
  /** Index type id ("events", "decisions", "traits" …) */
  type: string
  /** The type's name in words, singular ("event") */
  label: string
  onClose: () => void
  onCreated: (key: string) => void
}): React.JSX.Element {
  const [plan, setPlan] = useState<NewEntryPlan | null>(null)
  const [key, setKey] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    void window.ck3tools
      .newEntryPlan(type)
      .then((p) => {
        if (!live) return
        setPlan(p)
        if (p.key) setKey(p.key)
      })
      .catch((e: Error) => live && setPlan({ type, label, problem: errorText(e), name: false }))
    return () => {
      live = false
    }
  }, [type, label])

  const problem = plan?.problem ?? (plan?.nested ? nestedProblem(plan) : undefined)
  const keyProblem =
    key.trim() === ''
      ? null
      : !/^[A-Za-z0-9_.\-:]+$/.test(key.trim())
        ? 'Letters, digits, _ . - : only — no spaces'
        : null

  const create = async (): Promise<void> => {
    if (!plan || problem || !key.trim() || keyProblem) return
    setBusy(true)
    setError(null)
    try {
      const r = await window.ck3tools.createEntry({
        type,
        key: key.trim(),
        ...(plan.name && name.trim() ? { name: name.trim() } : {})
      })
      toast.success(`Created ${r.key}`, { description: `${r.rel}:${r.line}` })
      onCreated(r.key)
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New {label}</DialogTitle>
          <DialogDescription>
            Starts from the game's own pattern for a {label}, written into your mod — then opens so
            you can fill it in.
          </DialogDescription>
        </DialogHeader>
        {!plan ? (
          <Spinner />
        ) : problem ? (
          <Hint value={problem} />
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              void create()
            }}
          >
            <Field>
              <FieldLabel htmlFor="new-entry-key">Key</FieldLabel>
              <Input
                id="new-entry-key"
                className="font-mono"
                autoFocus
                value={key}
                placeholder={type === 'events' ? 'my_mod.0001' : `my_${label.replace(/\s+/g, '_')}`}
                aria-invalid={keyProblem !== null}
                onChange={(e) => setKey(e.target.value)}
              />
              <FieldDescription>
                {keyProblem ??
                  (type === 'events'
                    ? 'namespace.number — the first free id of your namespace is filled in'
                    : 'How script names it. Prefix it with your mod’s name to avoid clashes.')}
              </FieldDescription>
            </Field>
            {plan.name && (
              <Field>
                <FieldLabel htmlFor="new-entry-name">Name in game</FieldLabel>
                <Input
                  id="new-entry-name"
                  value={name}
                  placeholder="Defaults to the key made readable"
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
            )}
            {plan.rel && <Hint label="Goes into" value={<code className="font-mono">{plan.rel}</code>} />}
            {error && <p className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy || !key.trim() || keyProblem !== null}>
                {busy ? <Spinner /> : <Plus />}
                Create
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** Entries written inside another definition: where to add one instead */
function nestedProblem(plan: NewEntryPlan): string {
  const n = plan.nested!
  return `A ${plan.label.toLowerCase()} is written inside a ${n.holderLabel.toLowerCase()}: open the ${n.holderLabel.toLowerCase()} it belongs to, and add it in its script (Edit view).`
}
