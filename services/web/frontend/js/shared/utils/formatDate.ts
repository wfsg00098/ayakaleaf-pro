import type moment from 'moment'
import { formatDate } from '../../utils/dates'

export function formatLocalDate(date: moment.MomentInput) {
  return formatDate(date, 'D MMM YYYY, HH:mm:ss Z')
}
