import type { QueryClient } from '@tanstack/react-query'

export async function invalidatePaymentData(
  queryClient: QueryClient,
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['payment-events'] }),
    queryClient.invalidateQueries({ queryKey: ['period-balance'] }),
  ])
}