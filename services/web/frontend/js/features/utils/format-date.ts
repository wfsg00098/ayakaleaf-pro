import moment from 'moment'
import { dateInDisplayLocale, formatDate } from '../../utils/dates'

moment.updateLocale('en', {
  calendar: {
    lastDay: '[Yesterday]',
    sameDay: '[Today]',
    nextDay: '[Tomorrow]',
    lastWeek: 'ddd, Do MMM YY',
    nextWeek: 'ddd, Do MMM YY',
    sameElse: 'ddd, Do MMM YY',
  },
})

export function formatTime(
  date: moment.MomentInput,
  format = 'h:mm a',
  utc = false
) {
  return formatDate(date, format, utc)
}

export function relativeDate(date: moment.MomentInput) {
  return dateInDisplayLocale(date).calendar()
}

export function formatTimeBasedOnYear(date: moment.MomentInput) {
  const currentDate = moment()

  return currentDate.diff(date, 'years') > 0
    ? formatTime(date, 'D MMMM YYYY, h:mm a')
    : formatTime(date, 'D MMMM, h:mm a')
}
