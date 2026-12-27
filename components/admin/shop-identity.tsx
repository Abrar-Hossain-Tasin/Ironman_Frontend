'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { useLocale } from 'next-intl'
import { ImagePlus } from 'lucide-react'
import { ChangeList } from '@/components/ui/change-list'
import { Field, inputStyle, labelStyle, mainButton, plainButton, Problem, ReasonField } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { colorVariables, contrast, isColor, READABLE, SEEN, standardColors } from '@/lib/colors'
import { logoFile } from '@/lib/photo'
import { inLanguage, learnShop, logoUrl } from '@/lib/shop'
import { useAction } from '@/lib/use-action'
import { cn, formatBdt } from '@/lib/utils'
import type { IdentityResponse, ShopLogo } from '@/types/shop'

const card = 'card p-5 sm:p-6'

/** Pairs that go well together, for somebody who does not want to mix. The first one is the business card. */
export const palettes: { name: string; main: string; accent: string }[] = [
  { name: 'Business card', main: standardColors.main, accent: standardColors.accent },
  { name: 'Green and orange', main: '#082a1f', accent: '#cc4a0a' },
  { name: 'Blue and light blue', main: '#08203a', accent: '#0c76b0' },
  { name: 'Violet and pink', main: '#240c52', accent: '#cf2468' },
  { name: 'Black and gold', main: '#1c1917', accent: '#a06a08' }
]

const textFields = ['name', 'nameBn', 'tagline', 'taglineBn', 'address', 'addressBn', 'city', 'cityBn'] as const
type TextField = (typeof textFields)[number]

/** Name, address, logo and colours. The website, the app, receipts and e-mails show them as soon as they are saved. */
export function ShopIdentity() {
  const [answer, setAnswer] = useState<IdentityResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    () =>
      apiFetch<IdentityResponse>('/admin/shop').then(
        (next) => (setAnswer(next), setError(null)),
        (err) => setError(err instanceof Error ? err.message : 'The name and the look could not be loaded.')
      ),
    []
  )
  useEffect(() => {
    void load()
  }, [load])

  if (!answer) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={6} />
  return (
    <div className="space-y-6">
      <IdentityForm
        key={answer.changes[0]?.at ?? 'first'}
        now={answer}
        onSaved={(next) => {
          setAnswer(next)
          learnShop(next.shop)
        }}
      />
      <ChangeList changes={answer.changes.map((change) => (change.what === 'logo' ? { ...change, about: '', oldValue: change.oldValue && 'one logo', newValue: change.newValue && 'another logo' } : { ...change, about: '' }))} />
    </div>
  )
}

function IdentityForm({ now, onSaved }: { now: IdentityResponse; onSaved: (next: IdentityResponse) => void }) {
  const { shop } = now
  const [texts, setTexts] = useState(() => Object.fromEntries(textFields.map((field) => [field, shop[field] ?? ''])) as Record<TextField, string>)
  const [main, setMain] = useState(shop.mainColor ?? standardColors.main)
  const [accent, setAccent] = useState(shop.accentColor ?? standardColors.accent)
  const [logo, setLogo] = useState<ShopLogo | null>(shop.logo)
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  const readable = (color: string) => isColor(color) && contrast(color, '#ffffff') >= READABLE
  const areGood = readable(main) && readable(accent)
  const own = (color: string, standard: string) => (color.toLowerCase() === standard ? '' : color.toLowerCase())

  function save(event: FormEvent) {
    event.preventDefault()
    if (!areGood) return
    void run(async () => {
      const body = { ...texts, mainColor: own(main, standardColors.main), accentColor: own(accent, standardColors.accent), logoId: logo?.id ?? null, reason: reason.trim() }
      onSaved(await apiFetch<IdentityResponse>('/admin/shop', { method: 'PUT', body }))
    }, 'Saved. Every page shows it from now on')
  }

  const text = (field: TextField, label: string, standard: string, max = 60) => (
    <Field label={label}>
      <input className={inputStyle} lang={field.endsWith('Bn') ? 'bn' : 'en'} maxLength={max} placeholder={standard} translate="no" value={texts[field]} onChange={(event) => setTexts({ ...texts, [field]: event.target.value })} />
    </Field>
  )

  return (
    <form onSubmit={save} className="space-y-6">
      <section className={card} aria-label="Name and address">
        <h2 className="heading">Name and address</h2>
        <p className="mt-1 text-sm text-muted">An empty field shows the text in grey.</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {text('name', 'Name of the shop in English', 'IRONMAN Laundry')}
          {text('nameBn', 'Name of the shop in Bangla', 'আয়রনম্যান লন্ড্রি')}
          {text('tagline', 'Short line for receipts and e-mails, in English', 'Premium laundry, delivered.', 120)}
          {text('taglineBn', 'Short line for receipts and e-mails, in Bangla', '', 120)}
          {text('address', 'Address in English', 'Dhaka, Bangladesh', 200)}
          {text('addressBn', 'Address in Bangla', 'ঢাকা, বাংলাদেশ', 200)}
          {text('city', 'City of the customers, in English', 'Dhaka')}
          {text('cityBn', 'City of the customers, in Bangla', 'ঢাকা')}
        </div>
        <p className="mt-3 text-sm text-muted">The city is written into new addresses, and the map looks there. The phone number and the email address are on the page “Prices”, under “Delivery charges and settings”.</p>
      </section>

      <section className={card} aria-label="Logo and colours">
        <h2 className="heading">Logo and colours</h2>
        <div className="mt-3 grid gap-6 lg:grid-cols-2">
          <div className="space-y-5">
            <LogoField logo={logo} onChange={setLogo} />
            <div role="group" aria-label="Colours that go well together">
              <p className={labelStyle}>Colours that go well together</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {palettes.map((one) => (
                  <button key={one.name} type="button" className="btn-plain px-3" aria-pressed={main === one.main && accent === one.accent} onClick={() => (setMain(one.main), setAccent(one.accent))}>
                    <span className="flex" aria-hidden>
                      <span className="h-5 w-5 rounded-l" style={{ background: one.main }} />
                      <span className="h-5 w-5 rounded-r" style={{ background: one.accent }} />
                    </span>
                    {one.name}
                  </button>
                ))}
              </div>
            </div>
            <ColorField label="Main colour, for large areas and text" value={main} onChange={setMain} isGood={readable(main)} />
            <ColorField label="Second colour, for buttons and signs" value={accent} onChange={setAccent} isGood={readable(accent)} />
            {areGood && contrast(main, accent) < SEEN ? <p className="note-warn text-sm">These two colours are close to each other. A button on the main colour is hard to see.</p> : null}
          </div>
          <Preview name={texts} main={areGood ? main : standardColors.main} accent={areGood ? accent : standardColors.accent} logo={logo} />
        </div>
        <p className="mt-4 text-sm text-muted">Red words for something wrong or late stay red, whatever colours you choose. The icon and the name of the app on a phone only change with a new version of the app.</p>
      </section>

      <section className={card} aria-label="Save">
        <ReasonField value={reason} onChange={setReason} often={['New name', 'New logo', 'New look', 'We have moved']} />
        <button type="submit" className={`${mainButton} mt-4`} disabled={busy || !areGood}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </section>
    </form>
  )
}

function ColorField({ label, value, onChange, isGood }: { label: string; value: string; onChange: (color: string) => void; isGood: boolean }) {
  return (
    <div role="group" aria-label={label}>
      <p className={labelStyle}>{label}</p>
      <div className="mt-1 flex items-center gap-3">
        <input type="color" aria-label={`${label}: choose`} className="h-12 w-16 flex-none cursor-pointer rounded-btn border border-edge bg-surface p-1" value={isColor(value) ? value : '#000000'} onChange={(event) => onChange(event.target.value)} />
        <input className={cn(inputStyle, 'mt-0 max-w-40')} aria-label={`${label}: code`} maxLength={7} spellCheck={false} value={value} onChange={(event) => onChange(event.target.value.trim())} />
      </div>
      <Problem text={isGood ? null : isColor(value) ? 'This colour is too light. White words on it cannot be read. Please choose a darker one.' : 'Please enter a colour like #231d5d.'} />
    </div>
  )
}

function LogoField({ logo, onChange }: { logo: ShopLogo | null; onChange: (logo: ShopLogo | null) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const { busy, run } = useAction()

  function send(file: File | undefined) {
    if (!file) return
    void run(async () => {
      const body = new FormData()
      body.append('file', await logoFile(file), 'logo.png')
      onChange(await apiFetch<ShopLogo>('/admin/shop/logo', { method: 'POST', body }))
    })
  }

  return (
    <div role="group" aria-label="Logo">
      <p className={labelStyle}>Logo</p>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="Logo"
        onChange={(event) => {
          send(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className={plainButton}>
          <ImagePlus className="h-5 w-5" aria-hidden />
          {busy ? 'Sending…' : 'Choose a logo'}
        </button>
        {logo ? (
          <button type="button" onClick={() => onChange(null)} className="btn-text">
            Back to the first logo
          </button>
        ) : null}
      </div>
      <p className="mt-1 text-sm text-muted">Best is a wide PNG with a transparent background. On dark areas it is shown in white.</p>
    </div>
  )
}

/** The colours and the logo as a page will show them, before anybody else sees them. */
function Preview({ name, main, accent, logo }: { name: { name: string; nameBn: string }; main: string; accent: string; logo: ShopLogo | null }) {
  const language = useLocale()
  const shown = inLanguage(language, name.name, name.nameBn) ?? 'IRONMAN Laundry'
  const picture = logo ? logoUrl(logo.id) : '/Ironman-logo.png'
  const isWhite = !logo || logo.clear
  return (
    <div role="group" aria-label="Preview" className="self-start" style={colorVariables({ mainColor: main, accentColor: accent }) as CSSProperties}>
      <p className={labelStyle}>Preview</p>
      <div className="mt-2 overflow-hidden rounded-xl border border-line">
        <div className="flex items-center justify-between gap-3 bg-surface p-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- it comes from the backend */}
          <img src={picture} alt={shown} className="aspect-[3.8] w-32 object-contain object-left" />
          <span className="btn-main pointer-events-none">Book a pickup</span>
        </div>
        <div className="navy space-y-3 p-5">
          {/* eslint-disable-next-line @next/next/no-img-element -- it comes from the backend */}
          <img src={picture} alt="" className={cn('aspect-[3.8] w-32 object-contain object-left', isWhite ? 'brightness-0 invert' : 'rounded-lg bg-white p-1.5')} />
          <p className="text-xl font-bold" translate="no">
            {shown}
          </p>
          <p>
            <span className="mark font-bold">Pickup and return</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 bg-page p-4 text-ironman-navy">
          <span className="tile">
            <ImagePlus className="h-5 w-5" aria-hidden />
          </span>
          <span className="font-bold text-ironman-red-dark">From {formatBdt(20)}</span>
          <span className="btn-plain pointer-events-none">View prices</span>
        </div>
      </div>
    </div>
  )
}
