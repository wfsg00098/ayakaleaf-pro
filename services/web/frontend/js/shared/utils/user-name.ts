export type UserNameParts = {
  firstName?: string | null
  lastName?: string | null
  first_name?: string | null
  last_name?: string | null
}

export function isFamilyNameFirst(
  languageCode = document.documentElement.lang || 'en'
): boolean {
  return languageCode.toLowerCase().startsWith('zh')
}

/**
 * Format a user's name for display without changing the meaning of the stored
 * first_name/last_name fields. Chinese UI locales join family name and given
 * name directly. Other locales put the given name first with a space.
 */
export function formatUserName(
  user: UserNameParts,
  languageCode = document.documentElement.lang || 'en'
): string {
  const givenName = user.firstName ?? user.first_name
  const familyName = user.lastName ?? user.last_name
  const familyNameFirst = isFamilyNameFirst(languageCode)
  const parts = familyNameFirst ? [familyName, givenName] : [givenName, familyName]

  return parts
    .map(part => part?.trim())
    .filter(Boolean)
    .join(familyNameFirst ? '' : ' ')
}
