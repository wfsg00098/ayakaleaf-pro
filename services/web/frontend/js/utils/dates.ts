import moment from 'moment'
import {
  isChineseDateLocale,
  localizedDateFormat,
} from '../../../app/src/Features/Helpers/DateDisplayFormat.mjs'

function pageDateLocale() {
  const pageLanguage =
    typeof document === 'undefined' ? '' : document.documentElement.lang
  return pageLanguage || moment.locale()
}

export function usesChineseDates() {
  return isChineseDateLocale(pageDateLocale())
}

export function dateInDisplayLocale(date: moment.MomentInput, utc = false) {
  return (utc ? moment.utc(date) : moment(date)).locale(pageDateLocale())
}

export function formatDate(
  date: moment.MomentInput,
  format = 'Do MMM YYYY, h:mm a',
  utc = false
) {
  if (date == null || date === '') return 'N/A'
  return dateInDisplayLocale(date, utc).format(
    localizedDateFormat(format, pageDateLocale())
  )
}

export function fromNowDate(date: moment.MomentInput) {
  return dateInDisplayLocale(date).fromNow()
}
