'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { WorkIcon } from '@/components/ui/cloth-icon'
import { Choice } from '@/components/ui/choice'
import { Dialog, Field, inputStyle, mainButton, plainButton, ReasonField } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import { cn } from '@/lib/utils'
import type { PartKind } from '@/types'
import type { ServiceResponse, WorkIconName } from '@/types/shop'

const icons: [WorkIconName, string][] = [
  ['wash', 'Washing machine'],
  ['wash_iron', 'Shirt'],
  ['iron', 'Iron'],
  ['dry_clean', 'Sparkles'],
  ['steam', 'Steam'],
  ['home', 'Picture of a house'],
  ['shoe', 'Shoe'],
  ['bag', 'Bag'],
  ['star', 'Picture of a star']
]

/** The ways through the shop. Every one is a chain of steps that the staff has on the screen already. */
const ways = {
  clean: { name: 'Clean only', steps: 'Sorting, cleaning, final check and packing', needsCleaning: true, needsIroning: false },
  both: { name: 'Clean and iron', steps: 'Sorting, cleaning, ironing, final check and packing', needsCleaning: true, needsIroning: true },
  iron: { name: 'Iron only', steps: 'Sorting, ironing, final check and packing', needsCleaning: false, needsIroning: true }
} as const
type Way = keyof typeof ways

const wayOf = (service: ServiceResponse): Way => (service.needsCleaning ? (service.needsIroning ? 'both' : 'clean') : 'iron')

/** What the shop does with clothes. Without a price nobody can book it. */
export function Services({ onPrices }: { onPrices: () => void }) {
  const [services, setServices] = useState<ServiceResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<ServiceResponse | 'new' | null>(null)

  const load = useCallback(
    () =>
      apiFetch<ServiceResponse[]>('/admin/pricing/services').then(
        (answer) => (setServices(answer), setError(null)),
        (err) => setError(err instanceof Error ? err.message : 'The services could not be loaded.')
      ),
    []
  )
  useEffect(() => {
    void load()
  }, [load])

  if (!services) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={5} />
  return (
    <section aria-label="Services">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          A new service can be booked as soon as it has a price.{' '}
          <button type="button" className="btn-text" onClick={onPrices}>
            To the prices
          </button>
        </p>
        <button type="button" className={mainButton} onClick={() => setOpen('new')}>
          Add a service
        </button>
      </div>
      <ul className="card lines mt-3">
        {services.map((service) => (
          <li key={service.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="tile">
                <WorkIcon name={service.name} icon={service.icon} className="h-5 w-5" />
              </span>
              <div>
                <p className="font-bold" translate="no">
                  {service.name} <span className="font-normal text-muted">{service.nameBn}</span>
                </p>
                <p className="text-sm text-muted">
                  {service.part === 'dry_cleaning' ? 'Dry cleaning' : ways[wayOf(service)].name}, {service.days === 1 ? '1 day' : `${service.days} days`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {service.offered ? null : <Badge label="Not offered" tone="gray" />}
              <button type="button" className={plainButton} aria-label={`Change ${service.name}`} onClick={() => setOpen(service)}>
                Change
              </button>
            </div>
          </li>
        ))}
      </ul>
      {open ? <OneService service={open === 'new' ? null : open} place={services.length + 1} onSaved={(next) => (setServices(next), setOpen(null))} onClose={() => setOpen(null)} /> : null}
    </section>
  )
}

type OneServiceProps = { service: ServiceResponse | null; place: number; onSaved: (services: ServiceResponse[]) => void; onClose: () => void }

function OneService({ service, place, onSaved, onClose }: OneServiceProps) {
  const [name, setName] = useState(service?.name ?? '')
  const [nameBn, setNameBn] = useState(service?.nameBn ?? '')
  const [description, setDescription] = useState(service?.description ?? '')
  const [descriptionBn, setDescriptionBn] = useState(service?.descriptionBn ?? '')
  const [icon, setIcon] = useState<WorkIconName>(service?.icon ?? 'star')
  const [way, setWay] = useState<Way>(service ? wayOf(service) : 'clean')
  const [part, setPart] = useState<PartKind>(service?.part ?? 'laundry')
  const [days, setDays] = useState(String(service?.days ?? 3))
  const [offered, setOffered] = useState(service?.offered ?? true)
  const [displayOrder, setDisplayOrder] = useState(String(service?.displayOrder ?? place))
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const { needsCleaning, needsIroning } = ways[way]
      const own = { name: name.trim(), nameBn: nameBn.trim(), description: description.trim(), descriptionBn: descriptionBn.trim(), icon, offered, displayOrder: Number(displayOrder), reason: reason.trim() }
      const body = { ...own, part, needsCleaning, needsIroning, days: Number(days), sameDayHours: service?.sameDayHours ?? 0 }
      onSaved(await apiFetch<ServiceResponse[]>(service ? `/admin/pricing/services/${service.id}` : '/admin/pricing/services', { method: service ? 'PUT' : 'POST', body }))
    }, service ? 'Saved' : 'Added. Now give it a price')
  }

  return (
    <Dialog title={service?.name ?? 'Add a service'} save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={onClose}>
      <Field label="Name in English">
        <input className={inputStyle} required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label="Name in Bangla">
        <input className={inputStyle} required maxLength={60} lang="bn" value={nameBn} onChange={(event) => setNameBn(event.target.value)} />
      </Field>
      <Field label="Short description in English">
        <input className={inputStyle} maxLength={200} value={description} onChange={(event) => setDescription(event.target.value)} />
      </Field>
      <Field label="Short description in Bangla">
        <input className={inputStyle} maxLength={200} lang="bn" value={descriptionBn} onChange={(event) => setDescriptionBn(event.target.value)} />
      </Field>
      <div role="group" aria-label="Picture">
        <p className="font-bold">Picture</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {icons.map(([one, label]) => (
            <button key={one} type="button" aria-pressed={icon === one} aria-label={label} title={label} className="btn-plain px-3" onClick={() => setIcon(one)}>
              <WorkIcon name="" icon={one} className="h-6 w-6" />
            </button>
          ))}
        </div>
      </div>
      {service ? (
        <p className="well p-4 text-sm text-muted">
          In the shop: {ways[way].steps}. This stays, because orders in work go by it. The shift lead changes the days on the page of the shop, under “Limits”.
        </p>
      ) : (
        <>
          <div>
            <Choice label="What happens in the shop?" options={(Object.keys(ways) as Way[]).filter((one) => part === 'laundry' || one !== 'iron').map((one) => [one, ways[one].name])} chosen={[way]} onChoose={setWay} />
            <p className={cn('mt-2 text-sm text-muted')}>{ways[way].steps}. It cannot be changed later.</p>
          </div>
          <Choice
            label="Who cleans it?"
            options={[
              ['laundry', 'The washers'],
              ['dry_cleaning', 'The stain expert, as dry cleaning']
            ]}
            chosen={[part]}
            onChoose={(next) => {
              setPart(next)
              if (next === 'dry_cleaning' && way === 'iron') setWay('both')
            }}
          />
          <Field label="Days for the work">
            <input type="number" inputMode="numeric" min={1} max={30} required className={inputStyle} value={days} onChange={(event) => setDays(event.target.value)} />
          </Field>
        </>
      )}
      <Field label="Position in the list (1 is first)">
        <input type="number" inputMode="numeric" min={0} max={1000} required className={inputStyle} value={displayOrder} onChange={(event) => setDisplayOrder(event.target.value)} />
      </Field>
      <label className="tap-target flex items-center gap-3">
        <input type="checkbox" checked={offered} onChange={(event) => setOffered(event.target.checked)} />
        Customers can book it
      </label>
      <ReasonField value={reason} onChange={setReason} often={['Customers ask for it', 'Name corrected', 'No longer offered']} />
    </Dialog>
  )
}
