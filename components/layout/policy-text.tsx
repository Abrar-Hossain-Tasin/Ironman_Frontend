'use client'

import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { useLocale } from 'next-intl'
import { DeliveryRule, SameDayRule, ShopFact, StopRule, ThirdVisitRule } from '@/components/layout/shop-facts'
import { DetailSkeleton } from '@/components/ui/skeleton'
import { apiFetch, endpoints } from '@/lib/api'
import { fullDay } from '@/lib/days'
import { sectionsOf, standardPolicies, standardSince, type PolicyName } from '@/lib/policies'
import { inLanguage } from '@/lib/shop'
import type { PolicyResponse } from '@/types/shop'

const facts: Record<string, ReactNode> = {
  'report hours': <ShopFact of="claimHours" />,
  'answer hours': <ShopFact of="answerHours" />,
  'search hours': <ShopFact of="searchHours" />,
  'wait minutes': <ShopFact of="doorWaitMinutes" />,
  'refund days': <ShopFact of="refundDays" />,
  'loss limit': <ShopFact of="lossFactor" />,
  'third visit price': <ShopFact of="extraTripCharge" />,
  'third visit rule': <ThirdVisitRule />,
  'stop rule': <StopRule />
}

/** "…within {report hours} hours…", with the numbers of today. */
function Paragraph({ text }: { text: string }) {
  if (text === '{delivery rule}') return <DeliveryRule />
  if (text === '{same day rule}') return <SameDayRule />
  return (
    <p translate="no">
      {text.split(/\{([a-z ]+)\}/).map((part, index) => (
        <Fragment key={index}>{index % 2 ? (facts[part] ?? part) : part}</Fragment>
      ))}
    </p>
  )
}

export function PolicySections({ text }: { text: string }) {
  return sectionsOf(text).map((section, index) => (
    <section key={index}>
      {section.title ? (
        <h2 className="heading" translate="no">
          {section.title}
        </h2>
      ) : null}
      <div className="mt-2 space-y-3 leading-7">
        {section.paragraphs.map((paragraph, number) => (
          <Paragraph key={number} text={paragraph} />
        ))}
      </div>
    </section>
  ))
}

/** The own text of the shop, or the one that the system brings, and since when it counts. @param given From the server of the website. Null: the browser asks */
export function PolicyText({ of, given = null }: { of: PolicyName; given?: PolicyResponse | null }) {
  const language = useLocale()
  const [policy, setPolicy] = useState(given)

  useEffect(() => {
    if (given) return
    const nothing = { english: null, bangla: null, since: null }
    apiFetch<PolicyResponse>(endpoints.policy(of)).then(setPolicy, () => setPolicy(nothing))
  }, [of, given])

  if (!policy) return <DetailSkeleton />
  return (
    <>
      <PolicySections text={inLanguage(language, policy.english, policy.bangla) ?? standardPolicies[of][language === 'bn' ? 'bn' : 'en']} />
      <p className="text-sm text-muted">Effective <span translate="no">{fullDay(policy.since ?? standardSince[of], language)}</span></p>
    </>
  )
}
