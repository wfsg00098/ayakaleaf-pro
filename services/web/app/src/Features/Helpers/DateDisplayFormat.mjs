const chineseDate = 'YYYY年MM月DD日'
const chineseTime = 'HH:mm:ss'
const chineseDateTime = chineseDate + ' ' + chineseTime

const localizedFormats = new Map([
  ['h:mm a', ['LTS', chineseTime]],
  ['LL', ['LL', chineseDate]],
  ['Do MMM YYYY', ['LL', chineseDate]],
  ['Do MMMM', ['LL', chineseDate]],
  ['MMMM Do', ['LL', chineseDate]],
  ['MMMM D', ['LL', chineseDate]],
  ['MMMM Do, YYYY', ['LL', chineseDate]],
  ['Do MMM YYYY, h:mm a', ['LL LTS', chineseDateTime]],
  ['D MMMM YYYY, h:mm a', ['LL LTS', chineseDateTime]],
  ['D MMMM, h:mm a', ['LL LTS', chineseDateTime]],
  ['Do MMMM, h:mm a', ['LL LTS', chineseDateTime]],
  ['Do MMMM · h:mm a', ['LL · LTS', chineseDateTime]],
  ['D MMM YYYY, HH:mm:ss Z', ['LL LTS Z', chineseDateTime + ' Z']],
  ['MMMM Do, YYYY h:mm A [UTC]', ['LL LTS [UTC]', chineseDateTime + ' [UTC]']],
])

/** @param {string} [languageCode] */
export function isChineseDateLocale(languageCode) {
  return /^zh(?:-|$)/i.test(languageCode || '')
}

/**
 * @param {string} format
 * @param {string} [languageCode]
 */
export function localizedDateFormat(format, languageCode) {
  const formats = localizedFormats.get(format)
  if (!formats || !languageCode || languageCode === 'en') return format
  return isChineseDateLocale(languageCode) ? formats[1] : formats[0]
}
