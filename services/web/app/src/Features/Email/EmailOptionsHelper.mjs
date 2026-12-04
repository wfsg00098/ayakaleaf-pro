import { emailText } from './EmailLocalization.mjs'

function _getIndefiniteArticle(providerName) {
  const vowels = ['a', 'e', 'i', 'o', 'u']

  return vowels.includes(providerName.charAt(0).toLowerCase()) ? 'an' : 'a'
}

function _actionBuilder(t, providerName, action, accountLinked) {
  if (providerName.toLowerCase() !== 'google') {
    return t`${providerName} account ${action}`
  }

  return accountLinked ? t`New account ${action}` : t`Account ${action}`
}

function linkOrUnlink(accountLinked, providerName, email) {
  const t = emailText()
  const action = accountLinked ? t`linked` : t`no longer linked`
  const indefiniteArticle = _getIndefiniteArticle(providerName)
  const actionDescribed = accountLinked
    ? t`${indefiniteArticle} ${providerName} account was linked to your account ${email}`
    : t`${indefiniteArticle} ${providerName} account was unlinked from your account ${email}`

  return {
    to: email,
    action: _actionBuilder(t, providerName, action, accountLinked),
    actionDescribed,
  }
}

export default {
  linkOrUnlink,
}
