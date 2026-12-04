const HAN_NAME_PART = /^[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]+$/

export function isFamilyNameFirst(languageCode) {
  return languageCode?.toLowerCase().startsWith('zh') ?? false
}

/**
 * Format a user's name without changing the meaning of the stored first/last
 * name fields. When no locale is available, an all-Han name is treated as a
 * Chinese name so backend-generated display strings still use family-name
 * first order.
 *
 * @param {object} user
 * @param {string} [languageCode]
 * @return {string}
 */
export function formatUserName(user, languageCode) {
  const givenName = user?.firstName ?? user?.first_name
  const familyName = user?.lastName ?? user?.last_name
  const normalizedGivenName = givenName?.trim()
  const normalizedFamilyName = familyName?.trim()
  const availableParts = [normalizedFamilyName, normalizedGivenName].filter(
    Boolean
  )
  const allPartsAreHan =
    availableParts.length > 0 &&
    availableParts.every(part => HAN_NAME_PART.test(part))
  const familyNameFirst =
    isFamilyNameFirst(languageCode) ||
    (languageCode == null && allPartsAreHan)
  return familyNameFirst
    ? availableParts.join('')
    : availableParts.reverse().join(' ')
}
