import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { fetchPeriodBalance } from '../api/balance.ts'
import {
  deletePaymentEvent,
  fetchPaymentEvents,
  formatDate,
  type PaymentEvent,
} from '../api/payment-events.ts'
import { invalidatePaymentData } from '../api/query-invalidation.ts'
import { CreatePaymentEventDialog } from './CreatePaymentEventDialog.tsx'
import './calendar.css'

const MONTHS = [
  'январь',
  'февраль',
  'март',
  'апрель',
  'май',
  'июнь',
  'июль',
  'август',
  'сентябрь',
  'октябрь',
  'ноябрь',
  'декабрь',
]

const WEEKDAYS = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс']
const MOBILE_BREAKPOINT = 720
const SHEET_COLLAPSED_MIN_PX = 180
const SHEET_COLLAPSED_VH = 0.24

type DayCell = {
  date: Date
  inMonth: boolean
}

function buildMonth(year: number, month: number): DayCell[] {
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7
  const start = new Date(year, month, 1 - firstWeekday)

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + index,
    )
    return { date, inMonth: date.getMonth() === month }
  })
}

function sameDay(left: Date, right: Date) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  )
}

function formatLong(date: Date) {
  return date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function formatAmount(amount: number) {
  const formatted = new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: 2,
  }).format(Math.abs(amount))
  if (amount > 0) return `+${formatted}`
  if (amount < 0) return `−${formatted}`
  return formatted
}

function amountClass(amount: number) {
  if (amount > 0) return 'day__amount day__amount--plus'
  if (amount < 0) return 'day__amount day__amount--minus'
  return 'day__amount'
}

function EventList({
  title,
  events,
  onEdit,
  onDelete,
}: {
  title: string
  events: PaymentEvent[]
  onEdit: (event: PaymentEvent) => void
  onDelete: (event: PaymentEvent) => void
}) {
  const total = events.reduce((sum, event) => sum + event.amount, 0)

  return (
    <section className="day__group">
      <h3>{title}</h3>
      <ul className="day__events">
        {events.map((event) => (
          <li key={event.id} className="day__event">
            <span>{event.name}</span>
            <span className="day__event-actions">
              <span className={amountClass(event.amount)}>
                {formatAmount(event.amount)}
              </span>
              <button
                type="button"
                className="day__action day__action--edit"
                aria-label={`Изменить ${event.name}`}
                onClick={() => onEdit(event)}
              >
                <Pencil size={16} strokeWidth={2} />
              </button>
              <button
                type="button"
                className="day__action day__action--delete"
                aria-label={`Удалить ${event.name}`}
                onClick={() => onDelete(event)}
              >
                <Trash2 size={16} strokeWidth={2} />
              </button>
            </span>
          </li>
        ))}
      </ul>
      <p className="day__total">
        <span>Итого</span>
        <span className={amountClass(total)}>{formatAmount(total)}</span>
      </p>
    </section>
  )
}

export function CalendarPage() {
  const [today] = useState(() => new Date())
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [selected, setSelected] = useState(today)
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<PaymentEvent | null>(null)
  const [pendingDelete, setPendingDelete] = useState<PaymentEvent | null>(null)
  const [isMobile, setIsMobile] = useState(false)
  const [sidebarExpanded, setSidebarExpanded] = useState(false)
  const [sheetTop, setSheetTop] = useState(0)
  const [sheetTopPx, setSheetTopPx] = useState<number | null>(null)
  const [isSheetDragging, setIsSheetDragging] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  const sheetBoundsRef = useRef({ expanded: 0, collapsed: 0 })
  const sheetDragStartY = useRef(0)
  const sheetDragStartTop = useRef(0)
  const queryClient = useQueryClient()

  function getSheetBounds() {
    const viewportHeight = window.innerHeight
    const collapsedHeight = Math.max(
      SHEET_COLLAPSED_MIN_PX,
      viewportHeight * SHEET_COLLAPSED_VH,
    )
    const expanded = sheetTop > 0 ? sheetTop : 96
    const collapsed = viewportHeight - collapsedHeight
    return { expanded, collapsed }
  }

  useEffect(() => {
    const media = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`)
    const syncMobile = () => {
      setIsMobile(media.matches)
      if (!media.matches) {
        setSidebarExpanded(false)
      }
    }
    syncMobile()
    media.addEventListener('change', syncMobile)
    return () => media.removeEventListener('change', syncMobile)
  }, [])

  function onSheetTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    if (!isMobile) return
    const bounds = getSheetBounds()
    sheetBoundsRef.current = bounds
    const currentTop =
      sheetTopPx ??
      (sidebarExpanded ? bounds.expanded : bounds.collapsed)
    sheetDragStartY.current = event.touches[0]?.clientY ?? 0
    sheetDragStartTop.current = currentTop
    setSheetTopPx(currentTop)
    setIsSheetDragging(true)
  }

  function onSheetTouchMove(event: React.TouchEvent<HTMLDivElement>) {
    if (!isMobile || !isSheetDragging) return
    const touchY = event.touches[0]?.clientY
    if (touchY === undefined) return
    event.preventDefault()
    const { expanded, collapsed } = sheetBoundsRef.current
    const nextTop = Math.min(
      collapsed,
      Math.max(expanded, sheetDragStartTop.current + (touchY - sheetDragStartY.current)),
    )
    setSheetTopPx(nextTop)
  }

  function onSheetTouchEnd() {
    if (!isMobile || !isSheetDragging) return
    const { expanded, collapsed } = sheetBoundsRef.current
    const currentTop =
      sheetTopPx ??
      (sidebarExpanded ? expanded : collapsed)
    const snapExpanded =
      currentTop < (expanded + collapsed) / 2
    setIsSheetDragging(false)
    setSidebarExpanded(snapExpanded)
    setSheetTopPx(snapExpanded ? expanded : collapsed)
  }
  const removeEvent = useMutation({
    mutationFn: deletePaymentEvent,
    onSuccess: async () => {
      await invalidatePaymentData(queryClient)
      setPendingDelete(null)
    },
  })

  const days = useMemo(() => buildMonth(year, month), [year, month])
  const rangeStart = days[0].date
  const rangeEnd = days[days.length - 1].date
  const monthStart = useMemo(() => new Date(year, month, 1), [year, month])
  const monthEnd = useMemo(() => new Date(year, month + 1, 0), [year, month])

  const periodBalance = useQuery({
    queryKey: ['period-balance', year, month],
    queryFn: () => fetchPeriodBalance(monthStart, monthEnd),
  })

  const paymentEvents = useQuery({
    queryKey: [
      'payment-events',
      rangeStart.getFullYear(),
      rangeStart.getMonth(),
      rangeStart.getDate(),
      rangeEnd.getFullYear(),
      rangeEnd.getMonth(),
      rangeEnd.getDate(),
    ],
    queryFn: () => fetchPaymentEvents(rangeStart, rangeEnd),
  })

  useEffect(() => {
    if (!isMobile) return

    const updateSheetTop = () => {
      const header = headerRef.current
      if (!header) return
      setSheetTop(header.getBoundingClientRect().bottom + 8)
    }

    updateSheetTop()
    window.addEventListener('resize', updateSheetTop)
    return () => window.removeEventListener('resize', updateSheetTop)
  }, [isMobile, year, month, periodBalance.isFetching, paymentEvents.isFetching])

  useEffect(() => {
    if (!isMobile || isSheetDragging) return
    const bounds = getSheetBounds()
    sheetBoundsRef.current = bounds
    setSheetTopPx(sidebarExpanded ? bounds.expanded : bounds.collapsed)
  }, [isMobile, sheetTop, sidebarExpanded, isSheetDragging])

  const selectedDate = formatDate(selected)
  const dayEvents = (paymentEvents.data ?? []).filter(
    (event) => event.date === selectedDate,
  )
  const negativeEvents = dayEvents.filter((event) => event.amount < 0)
  const positiveEvents = dayEvents.filter((event) => event.amount > 0)
  const balanceByDay = useMemo(() => {
    const map = new Map<string, number>()
    for (const item of periodBalance.data?.byDays ?? []) {
      map.set(item.date, item.balance)
    }
    return map
  }, [periodBalance.data?.byDays])
  const selectedDayBalance = balanceByDay.get(selectedDate) ?? 0
  const balanceUnavailable =
    periodBalance.isError ||
    (periodBalance.isSuccess && periodBalance.data === undefined)
  const balanceAmountLabel = (
    amount: number | undefined,
    fallback = '—',
  ): string => {
    if (periodBalance.isPending) return '—'
    if (balanceUnavailable) return fallback
    return formatAmount(amount ?? 0)
  }
  const dayMarks = useMemo(() => {
    const marks = new Map<string, { plus: boolean; minus: boolean }>()
    for (const event of paymentEvents.data ?? []) {
      const mark = marks.get(event.date) ?? { plus: false, minus: false }
      if (event.amount > 0) mark.plus = true
      if (event.amount < 0) mark.minus = true
      marks.set(event.date, mark)
    }
    return marks
  }, [paymentEvents.data])
  const years = useMemo(() => {
    const start = Math.min(today.getFullYear(), year) - 20
    const end = Math.max(today.getFullYear(), year) + 20
    return Array.from({ length: end - start + 1 }, (_, index) => start + index)
  }, [today, year])

  function shiftMonth(offset: number) {
    const next = new Date(year, month + offset, 1)
    setYear(next.getFullYear())
    setMonth(next.getMonth())
  }

  function pickDay(date: Date) {
    setYear(date.getFullYear())
    setMonth(date.getMonth())
    setSelected(date)
  }

  return (
    <main
      className={[
        'calendar',
        isMobile ? 'calendar--mobile-sheet' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <header ref={headerRef} className="calendar__header">
        <div className="calendar__headline">
          <div className="calendar__nav">
            <button
              type="button"
              className="calendar__step"
              aria-label="Предыдущий месяц"
              onClick={() => shiftMonth(-1)}
            >
              ‹
            </button>
            <h1 className="calendar__month">{MONTHS[month]}</h1>
            <button
              type="button"
              className="calendar__step"
              aria-label="Следующий месяц"
              onClick={() => shiftMonth(1)}
            >
              ›
            </button>
          </div>
          <div
            className="calendar__period-totals"
            aria-busy={periodBalance.isFetching}
          >
            <p className="calendar__period-total">
              <span>Расходы</span>
              <span className={amountClass(periodBalance.data?.expenses ?? 0)}>
                {balanceAmountLabel(periodBalance.data?.expenses)}
              </span>
            </p>
            <p className="calendar__period-total">
              <span>Пополнения</span>
              <span className={amountClass(periodBalance.data?.revenues ?? 0)}>
                {balanceAmountLabel(periodBalance.data?.revenues)}
              </span>
            </p>
          </div>
        </div>
        <label className="calendar__year">
          <span>Год</span>
          <select
            value={year}
            onChange={(event) => {
              setYear(Number(event.target.value))
            }}
          >
            {years.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </header>

      <section
        className="calendar__board"
        aria-label="Месяц"
        aria-busy={paymentEvents.isFetching}
      >
        <div className="calendar__weekdays">
          {WEEKDAYS.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        <div className="calendar__days">
          {days.map(({ date, inMonth }) => {
            const isToday = sameDay(date, today)
            const isSelected = sameDay(date, selected)
            const mark = dayMarks.get(formatDate(date))
            return (
              <button
                key={date.toISOString()}
                type="button"
                className={[
                  'calendar__day',
                  inMonth ? '' : 'calendar__day--outside',
                  isToday ? 'calendar__day--today' : '',
                  isSelected ? 'calendar__day--selected' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => pickDay(date)}
                aria-pressed={isSelected}
                aria-label={formatLong(date)}
              >
                <span>{date.getDate()}</span>
                <span className="calendar__marks" aria-hidden="true">
                  {mark?.plus ? (
                    <span className="calendar__mark calendar__mark--plus" />
                  ) : null}
                  {mark?.minus ? (
                    <span className="calendar__mark calendar__mark--minus" />
                  ) : null}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <aside
        className={[
          'day',
          isMobile ? 'day--sheet' : '',
          isMobile && isSheetDragging ? 'day--sheet-dragging' : '',
          isMobile && sidebarExpanded ? 'day--expanded' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-label="Выбранный день"
        style={
          isMobile && sheetTopPx !== null
            ? { top: `${sheetTopPx}px` }
            : undefined
        }
      >
        <button
          type="button"
          className="day__add"
          aria-label="Добавить платежное событие"
          onClick={() => setCreating(true)}
        >
          +
        </button>
        <div
          className="day__sheet-grab"
          onTouchStart={onSheetTouchStart}
          onTouchMove={onSheetTouchMove}
          onTouchEnd={onSheetTouchEnd}
          onTouchCancel={onSheetTouchEnd}
        >
          <div className="day__sheet-handle" aria-hidden="true" />
          <div className="day__head">
            <div className="day__title">
              <p className="day__weekday">
                {selected.toLocaleDateString('ru-RU', { weekday: 'long' })}
              </p>
              <h2>{formatLong(selected)}</h2>
            </div>
            <p className="day__total day__total--all">
              <span>На текущий день</span>
              <span className={amountClass(selectedDayBalance)}>
                {balanceAmountLabel(selectedDayBalance)}
              </span>
            </p>
          </div>
        </div>
        <div className="day__lists">
          <EventList
            title="Отрицательные"
            events={negativeEvents}
            onEdit={setEditing}
            onDelete={setPendingDelete}
          />
          <EventList
            title="Положительные"
            events={positiveEvents}
            onEdit={setEditing}
            onDelete={setPendingDelete}
          />
        </div>
      </aside>
      {creating ? (
        <CreatePaymentEventDialog
          date={selected}
          onClose={() => setCreating(false)}
        />
      ) : null}
      {editing ? (
        <CreatePaymentEventDialog
          date={selected}
          event={editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {pendingDelete ? (
        <div className="modal">
          <button
            type="button"
            className="modal__scrim"
            aria-label="Закрыть окно"
            onClick={() => setPendingDelete(null)}
          />
          <div className="modal__panel">
            <h2>Точно хотите удалить?</h2>
            <p className="modal__date">{pendingDelete.name}</p>
            {removeEvent.isError ? (
              <p className="modal__error">{removeEvent.error.message}</p>
            ) : null}
            <div className="modal__actions">
              <button
                type="button"
                className="modal__cancel"
                onClick={() => setPendingDelete(null)}
              >
                Отмена
              </button>
              <button
                type="button"
                className="modal__submit"
                disabled={removeEvent.isPending}
                onClick={() => removeEvent.mutate(pendingDelete.id)}
              >
                Удалить
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  )
}
