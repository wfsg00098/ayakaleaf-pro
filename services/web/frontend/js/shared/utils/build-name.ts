import { formatUserName } from '@/shared/utils/user-name'

export const buildName = (user: {
  first_name?: string
  last_name?: string
  email?: string
}) => {
  const name = formatUserName(user)

  if (name) {
    return name
  }

  if (user.email) {
    return user.email.split('@')[0]
  }

  return 'Unknown'
}
