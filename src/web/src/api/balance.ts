import { formatDate } from './payment-events.ts'

export type BalanceByDay = {
  date: string
  balance: number
}

export type PeriodBalance = {
  revenues: number
  expenses: number
  byDays: BalanceByDay[]
}

function dayRangeParams(monthStart: Date, monthEnd: Date): URLSearchParams {
  const from = formatDate(monthStart)
  const to = formatDate(monthEnd)
  return new URLSearchParams({
    from: `${from}T00:00:00`,
    to: `${to}T23:59:59.999`,
  })
}

export function normalizePeriodBalance(raw: {
  revenues: number
  expenses: number
  byDays: Array<{ date: string; balance: number }>
}): PeriodBalance {
  return {
    revenues: raw.revenues,
    expenses: raw.expenses,
    byDays: raw.byDays.map((item) => ({
      date: item.date.includes('T') ? item.date.slice(0, 10) : item.date,
      balance: item.balance,
    })),
  }
}

export async function fetchPeriodBalance(
  monthStart: Date,
  monthEnd: Date,
): Promise<PeriodBalance> {
  const params = dayRangeParams(monthStart, monthEnd)
  const response = await fetch(`/api/balance/details?${params}`)

  if (!response.ok) {
    throw new Error('Не удалось загрузить баланс за период')
  }

  const data = (await response.json()) as {
    revenues: number
    expenses: number
    byDays: Array<{ date: string; balance: number }>
  }

  return normalizePeriodBalance(data)
}