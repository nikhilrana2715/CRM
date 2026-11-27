import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, type ReactNode } from 'react'
import { Controller, useForm, type FieldValues, type Resolver } from 'react-hook-form'
import { toast } from 'sonner'
import type { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Drawer } from '@/components/ui/dialog'
import { Field, Input, Textarea } from '@/components/ui/field'
import { Select, type Option } from '@/components/ui/select'
import { ApiError } from '@/lib/api'
import { cn } from '@/lib/utils'

export interface FieldDef {
  name: string
  label: string
  type?:
    'text' | 'email' | 'tel' | 'url' | 'number' | 'date' | 'datetime-local' | 'textarea' | 'select'
  required?: boolean
  options?: Option[]
  placeholder?: string
  hint?: string
  /** Half-width on tablet and up. Fields are full width otherwise. */
  half?: boolean
  section?: string
  hidden?: boolean
}

export function FormDrawer<S extends z.ZodObject>({
  open,
  onOpenChange,
  title,
  description,
  schema,
  defaults,
  fields,
  submitLabel = 'Save',
  onSubmit,
  renderExtra,
  watchField,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  schema: S
  defaults: FieldValues
  /** A function when fields depend on current values (e.g. contacts of the selected account). */
  fields: FieldDef[] | ((values: FieldValues) => FieldDef[])
  submitLabel?: string
  onSubmit: (values: z.output<S>) => Promise<unknown>
  renderExtra?: (values: FieldValues) => ReactNode
  /** Reports one field to the parent and clears `clear` when it changes, for dependent selects. */
  watchField?: { name: string; clear: string; onChange: (value: string) => void }
}) {
  const form = useForm<FieldValues>({
    resolver: zodResolver(schema as never) as unknown as Resolver<FieldValues>,
    defaultValues: defaults,
  })

  useEffect(() => {
    if (open) form.reset(defaults)
    // Reset only when the drawer opens, not on every parent render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const values = form.watch()
  const watched: string = watchField ? (values[watchField.name] ?? '') : ''
  const lastWatched = useRef(watched)
  useEffect(() => {
    if (!watchField) return
    watchField.onChange(watched)
    if (lastWatched.current !== watched && !form.formState.isSubmitting) {
      const isReset = watched === (defaults[watchField.name] ?? '') && !form.formState.isDirty
      if (!isReset) form.setValue(watchField.clear, '')
    }
    lastWatched.current = watched
    // Runs only when the watched value changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watched])

  const defs = (typeof fields === 'function' ? fields(values) : fields).filter((f) => !f.hidden)
  const sections = [...new Set(defs.map((f) => f.section ?? ''))]

  const submit = form.handleSubmit(async (data) => {
    try {
      await onSubmit(data as z.output<S>)
      onOpenChange(false)
    } catch (error) {
      if (error instanceof ApiError && error.details) {
        Object.entries(error.details).forEach(([name, message]) => form.setError(name, { message }))
      } else {
        toast.error(error instanceof ApiError ? error.message : 'Could not save. Please try again.')
      }
    }
  })

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      footer={
        <>
          <Button onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            variant="primary"
            type="submit"
            form="form-drawer"
            loading={form.formState.isSubmitting}
          >
            {submitLabel}
          </Button>
        </>
      }
    >
      <form id="form-drawer" onSubmit={submit} noValidate className="flex flex-col gap-6">
        {renderExtra?.(values)}
        {sections.map((section) => (
          <fieldset key={section} className="flex flex-col gap-2">
            {section && <legend className="mb-2 text-sm font-semibold text-ink">{section}</legend>}
            <div className="grid gap-4 sm:grid-cols-2">
              {defs
                .filter((f) => (f.section ?? '') === section)
                .map((f) => {
                  const id = `field-${f.name}`
                  const error = form.formState.errors[f.name]?.message as string | undefined
                  return (
                    <Field
                      key={f.name}
                      label={f.label}
                      htmlFor={id}
                      required={f.required}
                      error={error}
                      hint={f.hint}
                      className={cn(!f.half && 'sm:col-span-2')}
                    >
                      {f.type === 'select' ? (
                        <Controller
                          control={form.control}
                          name={f.name}
                          render={({ field }) => (
                            <Select
                              id={id}
                              value={field.value}
                              onChange={field.onChange}
                              options={f.options ?? []}
                              placeholder={f.placeholder ?? 'Select'}
                              invalid={!!error}
                            />
                          )}
                        />
                      ) : f.type === 'textarea' ? (
                        <Textarea
                          id={id}
                          placeholder={f.placeholder}
                          aria-invalid={!!error}
                          {...form.register(f.name)}
                        />
                      ) : (
                        <Input
                          id={id}
                          type={f.type ?? 'text'}
                          min={f.type === 'number' ? 0 : undefined}
                          placeholder={f.placeholder}
                          aria-invalid={!!error}
                          {...form.register(f.name)}
                        />
                      )}
                    </Field>
                  )
                })}
            </div>
          </fieldset>
        ))}
      </form>
    </Drawer>
  )
}
