import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import {
  createPaymentEvent,
  formatDate,
  updatePaymentEvent,
  type PaymentEvent,
} from '../api/payment-events.ts'
import { invalidatePaymentData } from '../api/query-invalidation.ts'

type CreatePaymentEventDialogProps = {
  date: Date
  event?: PaymentEvent
  onClose: () => void
}

export function CreatePaymentEventDialog({
  date,
  event,
  onClose,
}: CreatePaymentEventDialogProps) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(event?.name ?? '')
  const [amount, setAmount] = useState(event ? String(event.amount) : '')
  const [description, setDescription] = useState(event?.description ?? '')
  const [isPeriodic, setIsPeriodic] = useState(event?.isPeriodic ?? false)
  const [moveToWorkday, setMoveToWorkday] = useState(
    event?.moveToWorkday ?? false,
  )

  const saveEvent = useMutation({
    mutationFn: (body: Parameters<typeof createPaymentEvent>[0]) =>
      event ? updatePaymentEvent(event.id, body) : createPaymentEvent(body),
    onSuccess: async () => {
      await invalidatePaymentData(queryClient)
      onClose()
    },
  })

  const parsedAmount = amount.trim() === '' ? 0 : Number(amount.replace(',', '.'))
  const amountInvalid = !Number.isFinite(parsedAmount)
  const eventDate = event?.date ?? formatDate(date)

  function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    if (amountInvalid) return
    saveEvent.mutate({
      date: eventDate,
      name: name.trim(),
      amount: parsedAmount,
      description: description.trim() === '' ? null : description.trim(),
      isPeriodic,
      moveToWorkday: isPeriodic ? moveToWorkday : false,
    })
  }

  return (
    <div className="modal">
      <button
        type="button"
        className="modal__scrim"
        aria-label="Закрыть окно"
        onClick={onClose}
      />
      <form className="modal__panel" onSubmit={submit}>
        <h2>
          {event
            ? 'Редактировать платежное событие'
            : 'Новое платежное событие'}
        </h2>
        <p className="modal__date">{eventDate}</p>

        <label className="modal__field">
          Название
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            autoFocus
          />
        </label>

        <label className="modal__field">
          Сумма
          <input
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            inputMode="decimal"
            placeholder="0"
          />
        </label>

        <label className="modal__field">
          Описание
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
          />
        </label>

        <label className="modal__switch">
          <span>Периодическое</span>
          <button
            type="button"
            className={isPeriodic ? 'switch switch--on' : 'switch'}
            role="switch"
            aria-checked={isPeriodic}
            onClick={() => {
              if (isPeriodic) setMoveToWorkday(false)
              setIsPeriodic((value) => !value)
            }}
          />
        </label>

        <label className="modal__switch">
          <span>Сдвиг на будний день</span>
          <button
            type="button"
            className={moveToWorkday ? 'switch switch--on' : 'switch'}
            role="switch"
            aria-checked={moveToWorkday}
            disabled={!isPeriodic}
            onClick={() => setMoveToWorkday((value) => !value)}
          />
        </label>

        {saveEvent.isError ? (
          <p className="modal__error">{saveEvent.error.message}</p>
        ) : null}

        <div className="modal__actions">
          <button type="button" className="modal__cancel" onClick={onClose}>
            Отмена
          </button>
          <button
            type="submit"
            className="modal__submit"
            disabled={
              saveEvent.isPending || name.trim() === '' || amountInvalid
            }
          >
            Сохранить
          </button>
        </div>
      </form>
    </div>
  )
}
