import { expressify } from '@overleaf/promise-utils'
import SessionManager from '../Features/Authentication/SessionManager.mjs'
import UserSettingsHelper from '../Features/Project/UserSettingsHelper.mjs'
import UserGetter from '../Features/User/UserGetter.mjs'

export const loadSitePageTheme = expressify(async (req, res, next) => {
  const userId = SessionManager.getLoggedInUserId(req.session)
  const user =
    userId &&
    (await UserGetter.promises.getUser(userId, {
      'ace.overallTheme': 1,
      signUpDate: 1,
    }))
  res.locals.sitePageTheme = user
    ? UserSettingsHelper.getInitialTheme(UserSettingsHelper.getOverallTheme(user))
    : 'system'
  next()
})
