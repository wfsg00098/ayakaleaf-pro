import type { DefaultNavbarMetadata } from '@/shared/components/types/default-navbar-metadata'
import getMeta from '@/utils/meta'
import type { CSSPropertiesWithVariables } from '../../../../../types/css-properties-with-variables'

export default function HeaderLogoOrTitle({
  overleafLogo,
  customLogo,
  customLogoDark,
  title,
}: Pick<DefaultNavbarMetadata, 'customLogo' | 'customLogoDark' | 'title'> & {
  overleafLogo?: string
}) {
  const { appName } = getMeta('ol-ExposedSettings')
  const logoUrl = customLogo ?? overleafLogo
  return (
    <a href="/" aria-label={appName} className="navbar-brand">
      {(customLogo || customLogoDark || !title) && (
        <div
          className="navbar-logo"
          style={
            {
              '--navbar-logo-light': logoUrl ? `url("${logoUrl}")` : undefined,
              '--navbar-logo-dark': customLogoDark
                ? `url("${customLogoDark}")`
                : undefined,
            } as CSSPropertiesWithVariables
          }
        />
      )}
      {title && (
        <div className="navbar-title">
          <span>{title}</span>
        </div>
      )}
    </a>
  )
}
