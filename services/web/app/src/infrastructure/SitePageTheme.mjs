import logger from '@overleaf/logger'
import SessionManager from '../Features/Authentication/SessionManager.mjs'
import UserSettingsHelper from '../Features/Project/UserSettingsHelper.mjs'
import UserGetter from '../Features/User/UserGetter.mjs'

export function applySitePageTheme(req, res, next) {
  const render = res.render
  res.render = (view, ...args) => {
    const userId = SessionManager.getLoggedInUserId(req.session)
    const options = args[0]
    if (
      !userId ||
      res.statusCode >= 500 ||
      options?.initialTheme ||
      options?.initialLoadingScreenTheme
    ) {
      return render.call(res, view, ...args)
    }

    // Only read the preference when rendering HTML. A failed lookup falls
    // back to the system theme, including on error pages.
    UserGetter.promises
      .getUser(userId, { 'ace.overallTheme': 1, signUpDate: 1 })
      .then(user => {
        if (user) {
          res.locals.sitePageTheme = UserSettingsHelper.getInitialTheme(
            UserSettingsHelper.getOverallTheme(user)
          )
        }
      })
      .catch(error => {
        logger.warn({ err: error, userId }, 'could not load site page theme')
      })
      .then(() => render.call(res, view, ...args))
      .catch(next)
  }
  next()
}
