export type PaymentEvent = {
  id: number
  date: string
  createdAt: string
  updatedAt: string
  amount: number
  isPeriodic: boolean
  moveToWorkday: boolean
  name: string
  description: string | null
  meta: Record<string, unknown>
}

export function formatDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function paymentEventsRange(first: Date, last: Date) {
  return {
    from: formatDate(first),
    to: formatDate(last),
  }
}

export async function fetchPaymentEvents(first: Date, last: Date) {
  const { from, to } = paymentEventsRange(first, last)
  const params = new URLSearchParams({
    from: `${from}T00:00:00`,
    to: `${to}T23:59:59.999`,
  })
  const response = await fetch(`/api/payment-events?${params}`)

  if (!response.ok) {
    throw new Error('Не удалось загрузить платежные события')
  }

  return (await response.json()) as PaymentEvent[]
}

export type NewPaymentEventBody = {
  date: string
  name: string
  amount: number
  description: string | null
  isPeriodic: boolean
  moveToWorkday: boolean
}

export async function createPaymentEvent(body: NewPaymentEventBody) {
  const response = await fetch('/api/payment-events', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    throw new Error('Не удалось создать платежное событие')
  }

  return (await response.json()) as PaymentEvent
}

export async function updatePaymentEvent(id: number, body: NewPaymentEventBody) {
  const response = await fetch(`/api/payment-events/${id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    throw new Error('Не удалось изменить платежное событие')
  }

  return (await response.json()) as PaymentEvent
}

export async function deletePaymentEvent(id: number) {
  const response = await fetch(`/api/payment-events/${id}`, {
    method: 'DELETE',
  })

  if (!response.ok) {
    throw new Error('Не удалось удалить платежное событие')
  }
}
