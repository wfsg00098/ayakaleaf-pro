import settings from '@overleaf/settings'
import chinese from './locales/zh-CN.json' with { type: 'json' }

export function emailLanguage(languageCode) {
  const locale = languageCode ?? settings.i18n?.defaultLng
  return /^zh(?:-|$)/i.test(locale || '') ? 'zh-CN' : 'en'
}

export function localizeEmail(opts, text) {
  return emailLanguage(opts?.languageCode) === 'zh-CN' &&
    Object.hasOwn(chinese, text)
    ? chinese[text]
    : text
}

// Use the English template as the lookup key. Placeholders are replaced once,
// so values such as names, codes and links retain their original escaping.
export function emailText(opts) {
  const useChinese = emailLanguage(opts?.languageCode) === 'zh-CN'
  return (parts, ...values) => {
    if (useChinese) {
      const source = parts.reduce(
        (text, part, i) => text + '{' + i + '}' + part
      )
      if (Object.hasOwn(chinese, source)) {
        return chinese[source].replace(/\{([1-9]\d*)\}/g, (_, index) =>
          String(values[Number(index) - 1])
        )
      }
    }
    return parts.reduce((text, part, i) => text + String(values[i - 1]) + part)
  }
}
