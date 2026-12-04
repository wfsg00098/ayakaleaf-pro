import _ from 'lodash'
import settings from '@overleaf/settings'
import moment from 'moment'
import EmailMessageHelper from './EmailMessageHelper.mjs'
import { emailText, localizeEmail } from './EmailLocalization.mjs'
import StringHelper from '../Helpers/StringHelper.mjs'
import BaseEmailLayout from './Layouts/BaseEmailLayout.mjs'
import SpamSafe from './SpamSafe.mjs'
import ctaEmailBody from './Bodies/cta-email.mjs'
import NoCTAEmailBody from './Bodies/NoCTAEmailBody.mjs'
import { formatUserName } from '../User/UserName.mjs'

function _emailBodyPlainText(content, opts, ctaEmail) {
  const t = emailText(opts)
  let emailBody = `${content.greeting(opts, true)}`
  emailBody += `\r\n\r\n`
  emailBody += `${content.message(opts, true).join('\r\n\r\n')}`

  if (ctaEmail) {
    emailBody += `\r\n\r\n`
    emailBody += `${content.ctaText(opts, true)}: ${content.ctaURL(opts, true)}`
  }

  if (
    content.secondaryMessage(opts, true) &&
    content.secondaryMessage(opts, true).length > 0
  ) {
    emailBody += `\r\n\r\n`
    emailBody += `${content.secondaryMessage(opts, true).join('\r\n\r\n')}`
  }

  emailBody += `\r\n\r\n`
  emailBody += t`Regards,` + '\r\n' + t`The ${settings.appName} Team - ${settings.siteUrl}`

  if (
    settings.email &&
    settings.email.template &&
    settings.email.template.customFooter
  ) {
    emailBody += `\r\n\r\n`
    emailBody += settings.email.template.customFooter
  }

  const footerMessage = content.footerMessage(opts, true)
  if (footerMessage) {
    emailBody += `\r\n\r\n`
    emailBody += footerMessage
  }

  return emailBody
}

function ctaTemplate(content) {
  if (
    !content.ctaURL ||
    !content.ctaText ||
    !content.message ||
    !content.subject
  ) {
    throw new Error('missing required CTA email content')
  }
  if (!content.title) {
    content.title = () => {}
  }
  if (!content.greeting) {
    content.greeting = opts => emailText(opts)`Hi,`
  }
  if (!content.secondaryMessage) {
    content.secondaryMessage = () => []
  }
  if (!content.gmailGoToAction) {
    content.gmailGoToAction = () => {}
  }
  if (!content.footerMessage) {
    content.footerMessage = () => {}
  }
  return {
    subject(opts) {
      return content.subject(opts)
    },
    layout(opts) {
      return BaseEmailLayout(opts)
    },
    footerMessage(opts) {
      return content.footerMessage(opts)
    },
    plainTextTemplate(opts) {
      return _emailBodyPlainText(content, opts, true)
    },
    compiledTemplate(opts) {
      return ctaEmailBody({
        title: content.title(opts),
        greeting: content.greeting(opts),
        message: content.message(opts),
        secondaryMessage: content.secondaryMessage(opts),
        ctaText: content.ctaText(opts),
        ctaURL: content.ctaURL(opts),
        copyLinkText: emailText(opts)`If the button above does not appear, please copy and paste this link into your browser's address bar:`,
        gmailGoToAction: content.gmailGoToAction(opts),
        StringHelper,
      })
    },
  }
}

function NoCTAEmailTemplate(content) {
  if (content.greeting == null) {
    content.greeting = opts => emailText(opts)`Hi,`
  }
  if (!content.message) {
    throw new Error('missing message')
  }
  if (!content.secondaryMessage) {
    content.secondaryMessage = () => []
  }
  if (!content.footerMessage) {
    content.footerMessage = () => {}
  }
  return {
    subject(opts) {
      return content.subject(opts)
    },
    layout(opts) {
      return BaseEmailLayout(opts)
    },
    footerMessage(opts) {
      return content.footerMessage(opts)
    },
    plainTextTemplate(opts) {
      return _emailBodyPlainText(content, opts, false)
    },
    compiledTemplate(opts) {
      return NoCTAEmailBody({
        title:
          typeof content.title === 'function' ? content.title(opts) : undefined,
        greeting: content.greeting(opts),
        highlightedText:
          typeof content.highlightedText === 'function'
            ? content.highlightedText(opts)
            : undefined,
        message: content.message(opts),
        StringHelper,
      })
    },
  }
}

function buildEmail(templateName, opts) {
  const template = templates[templateName]
  opts.body = template.compiledTemplate(opts)
  opts.footerMessage = template.footerMessage
    ? template.footerMessage(opts)
    : ''
  return {
    subject: template.subject(opts),
    html: template.layout(opts),
    text: template.plainTextTemplate && template.plainTextTemplate(opts),
  }
}

const templates = {}

templates.registered = ctaTemplate({
  subject(opts) {
    return emailText(opts)`Activate your ${settings.appName} Account`
  },
  message(opts) {
    const t = emailText(opts)
    return [
      t`Congratulations, you've just had an account created for you on ${
        settings.appName
      } with the email address '${_.escape(opts.to)}'.`,
      t`Click here to set your password and log in:`,
    ]
  },
  secondaryMessage(opts) {
    return [
      emailText(opts)`If you have any questions or problems, please contact ${settings.adminEmail}`,
    ]
  },
  ctaText(opts) {
    return emailText(opts)`Set password`
  },
  ctaURL(opts) {
    return opts.setNewPasswordUrl
  },
})

templates.canceledSubscription = ctaTemplate({
  subject(opts) {
    return emailText(opts)`${settings.appName} thoughts`
  },
  message(opts) {
    return [
      emailText(opts)`We are sorry to see you cancelled your ${settings.appName} premium subscription. Would you mind giving us some feedback on what the site is lacking at the moment via this quick survey?`,
    ]
  },
  secondaryMessage(opts) {
    return [emailText(opts)`Thank you in advance!`]
  },
  ctaText(opts) {
    return emailText(opts)`Leave feedback`
  },
  ctaURL(opts) {
    return 'https://docs.google.com/forms/d/e/1FAIpQLSfa7z_s-cucRRXm70N4jEcSbFsZeb0yuKThHGQL8ySEaQzF0Q/viewform?usp=sf_link'
  },
})

templates.canceledSubscriptionOrAddOn = ctaTemplate({
  subject(opts) {
    return emailText(opts)`${settings.appName} thoughts`
  },
  message(opts) {
    return [
      emailText(opts)`We are sorry to see you cancelled your ${settings.appName} subscription. Would you mind giving us some feedback on what the site is lacking at the moment via this quick survey?`,
    ]
  },
  secondaryMessage(opts) {
    return [emailText(opts)`Thank you in advance!`]
  },
  ctaText(opts) {
    return emailText(opts)`Leave feedback`
  },
  ctaURL(opts) {
    return 'https://digitalscience.qualtrics.com/jfe/form/SV_2n2aSlWgvoxXdGK'
  },
})

templates.reactivatedSubscription = ctaTemplate({
  subject(opts) {
    return emailText(opts)`Subscription Reactivated - ${settings.appName}`
  },
  message(opts) {
    return [emailText(opts)`Your subscription was reactivated successfully.`]
  },
  ctaText(opts) {
    return emailText(opts)`View Subscription Dashboard`
  },
  ctaURL(opts) {
    return `${settings.siteUrl}/user/subscription`
  },
})

templates.passwordResetRequested = ctaTemplate({
  subject(opts) {
    return emailText(opts)`Password Reset - ${settings.appName}`
  },
  title(opts) {
    return emailText(opts)`Password Reset`
  },
  message(opts) {
    return [emailText(opts)`We got a request to reset your ${settings.appName} password.`]
  },
  secondaryMessage(opts) {
    const t = emailText(opts)
    return [
      t`If you ignore this message, your password won't be changed.`,
      t`If you didn't request a password reset, let us know.`,
    ]
  },
  ctaText(opts) {
    return emailText(opts)`Reset password`
  },
  ctaURL(opts) {
    return opts.setNewPasswordUrl
  },
})

templates.confirmCode = NoCTAEmailTemplate({
  greeting(opts) {
    return ''
  },
  subject(opts) {
    return emailText(opts)`Confirm your email address on Overleaf (${opts.confirmCode})`
  },
  title(opts) {
    return emailText(opts)`Confirm your email address`
  },
  message(opts, isPlainText) {
    const t = emailText(opts)
    const msg = opts.welcomeUser
      ? [
          t`Welcome to Overleaf! We're so glad you joined us.`,
          t`Use this 6-digit confirmation code to finish your setup.`,
        ]
      : [t`Use this 6-digit code to confirm your email address.`]

    if (isPlainText && opts.confirmCode) {
      msg.push(opts.confirmCode)
    }
    return msg
  },
  highlightedText(opts) {
    return opts.confirmCode
  },
})

templates.projectInvite = ctaTemplate({
  subject(opts) {
    const t = emailText(opts)
    const safeName = SpamSafe.isSafeProjectName(opts.project.name)
    const safeEmail = SpamSafe.isSafeEmail(opts.owner.email)

    if (safeName && safeEmail) {
      return t`"${opts.project.name}" — shared by ${_.escape(opts.owner.email)}`
    }
    if (safeName) {
      return t`${settings.appName} project shared with you — "${_.escape(
        opts.project.name
      )}"`
    }
    if (safeEmail) {
      return t`${_.escape(opts.owner.email)} shared an ${
        settings.appName
      } project with you`
    }

    return t`An ${settings.appName} project has been shared with you`
  },
  title(opts) {
    return emailText(opts)`Project Invite`
  },
  greeting(opts) {
    return ''
  },
  message(opts, isPlainText) {
    const t = emailText(opts)
    // build message depending on spam-safe variables
    const message = [t`You have been invited to an ${settings.appName} project.`]

    if (SpamSafe.isSafeProjectName(opts.project.name)) {
      message.push(t`<br/> Project:`)
      message.push(`<b>${_.escape(opts.project.name)}</b>`)
    }

    if (SpamSafe.isSafeEmail(opts.owner.email)) {
      message.push(t`<br/> Shared by:`)
      message.push(`<b>${_.escape(opts.owner.email)}</b>`)
    }

    if (message.length === 1) {
      message.push(t`<br/> Please view the project to find out more.`)
    }

    return message.map(m => {
      return EmailMessageHelper.cleanHTML(m, isPlainText)
    })
  },
  ctaText(opts) {
    return emailText(opts)`View project`
  },
  ctaURL(opts) {
    return opts.inviteUrl
  },
  gmailGoToAction(opts) {
    const t = emailText(opts)
    return {
      target: opts.inviteUrl,
      name: t`View project`,
      description: t`Join ${_.escape(
        SpamSafe.safeProjectName(opts.project.name, t`project`)
      )} at ${settings.appName}`,
    }
  },
})

templates.verifyEmailToJoinTeam = ctaTemplate({
  subject(opts) {
    const t = emailText(opts)
    return t`${opts.reminder ? t`Reminder: ` : ''}${_.escape(
      _formatUserNameAndEmail(
        opts.inviter,
        t`A collaborator`,
        opts.languageCode
      )
    )} has invited you to join a group subscription on ${settings.appName}`
  },
  title(opts) {
    const t = emailText(opts)
    return t`${opts.reminder ? t`Reminder: ` : ''}${_.escape(
      _formatUserNameAndEmail(
        opts.inviter,
        t`A collaborator`,
        opts.languageCode
      )
    )} has invited you to join a group subscription on ${settings.appName}`
  },
  message(opts) {
    return [
      emailText(opts)`Please click the button below to join the group subscription and enjoy the benefits of an upgraded ${settings.appName} account.`,
    ]
  },
  ctaText(opts) {
    return emailText(opts)`Join now`
  },
  ctaURL(opts) {
    return opts.acceptInviteUrl
  },
})

templates.verifyEmailToJoinManagedUsers = ctaTemplate({
  subject(opts) {
    const t = emailText(opts)
    return t`${
      opts.reminder ? t`Reminder: ` : ''
    }You’ve been invited by ${_.escape(
      _formatUserNameAndEmail(
        opts.inviter,
        t`a collaborator`,
        opts.languageCode
      )
    )} to join an ${settings.appName} group subscription.`
  },
  title(opts) {
    const t = emailText(opts)
    return t`${
      opts.reminder ? t`Reminder: ` : ''
    }You’ve been invited by ${_.escape(
      _formatUserNameAndEmail(
        opts.inviter,
        t`a collaborator`,
        opts.languageCode
      )
    )} to join an ${settings.appName} group subscription.`
  },
  message(opts) {
    return [
      emailText(opts)`By joining this group, you'll have access to ${settings.appName} premium features such as additional collaborators, greater maximum compile time, and real-time track changes.`,
    ]
  },
  secondaryMessage(opts, isPlainText) {
    const t = emailText(opts)
    const changeProjectOwnerLink = EmailMessageHelper.displayLink(
      t`change project owner`,
      `${settings.siteUrl}/learn/how-to/How_to_Transfer_Project_Ownership`,
      isPlainText
    )

    return [
      t`<b>User accounts in this group are managed by ${_.escape(
        _formatUserNameAndEmail(opts.admin, t`an admin`, opts.languageCode)
      )}</b>`,
      t`If you accept, you’ll transfer the management of your ${settings.appName} account to the owner of the group subscription, who will then have admin rights over your account and control over your stuff.`,
      t`If you have personal projects in your ${settings.appName} account that you want to keep separate, that’s not a problem. You can set up another account under a personal email address and change the ownership of your personal projects to the new account. Find out how to ${changeProjectOwnerLink}.`,
    ]
  },
  ctaURL(opts) {
    return opts.acceptInviteUrl
  },
  ctaText(opts) {
    return emailText(opts)`Accept invitation`
  },
  greeting() {
    return ''
  },
})

templates.inviteNewUserToJoinManagedUsers = ctaTemplate({
  subject(opts) {
    const t = emailText(opts)
    return t`${
      opts.reminder ? t`Reminder: ` : ''
    }You’ve been invited by ${_.escape(
      _formatUserNameAndEmail(
        opts.inviter,
        t`a collaborator`,
        opts.languageCode
      )
    )} to join an ${settings.appName} group subscription.`
  },
  title(opts) {
    const t = emailText(opts)
    return t`${
      opts.reminder ? t`Reminder: ` : ''
    }You’ve been invited by ${_.escape(
      _formatUserNameAndEmail(
        opts.inviter,
        t`a collaborator`,
        opts.languageCode
      )
    )} to join an ${settings.appName} group subscription.`
  },
  message(opts) {
    return ['']
  },
  secondaryMessage(opts) {
    const t = emailText(opts)
    return [
      t`<b>User accounts in this group are managed by ${_.escape(
        _formatUserNameAndEmail(opts.admin, t`an admin`, opts.languageCode)
      )}.</b>`,
      t`If you accept, the owner of the group subscription will have admin rights over your account and control over your stuff.`,
      t`<b>What is ${settings.appName}?</b>`,
      t`${settings.appName} is the collaborative online LaTeX editor loved by researchers and technical writers. With thousands of ready-to-use templates and an array of LaTeX learning resources you’ll be up and running in no time.`,
    ]
  },
  ctaURL(opts) {
    return opts.acceptInviteUrl
  },
  ctaText(opts) {
    return emailText(opts)`Accept invitation`
  },
  greeting() {
    return ''
  },
})

templates.groupSSOLinkingInvite = ctaTemplate({
  subject(opts) {
    const t = emailText(opts)
    const subjectPrefix = opts.reminder ? t`Reminder: ` : t`Action required: `
    return t`${subjectPrefix}Authenticate your Overleaf account`
  },
  title(opts) {
    const t = emailText(opts)
    const titlePrefix = opts.reminder ? t`Reminder: ` : ''
    return t`${titlePrefix}Single sign-on enabled`
  },
  message(opts) {
    return [
      emailText(opts)`Hi,
      <div>
        Your group administrator has enabled single sign-on for your group.
      </div>
      </br>
      <div>
        <strong>What does this mean for you?</strong>
      </div>
      </br>
      <div>
        You won't need to remember a separate email address and password to sign in to Overleaf.
        All you need to do is authenticate your existing Overleaf account with your SSO provider.
      </div>
      `,
    ]
  },
  secondaryMessage(opts) {
    return [``]
  },
  ctaURL(opts) {
    return opts.authenticateWithSSO
  },
  ctaText(opts) {
    return emailText(opts)`Authenticate with SSO`
  },
  greeting() {
    return ''
  },
})

templates.groupSSOReauthenticate = ctaTemplate({
  subject(opts) {
    return emailText(opts)`Action required: Reauthenticate your Overleaf account`
  },
  title(opts) {
    return emailText(opts)`Action required: Reauthenticate SSO`
  },
  message(opts) {
    return [
      emailText(opts)`Hi,
      <div>
      Single sign-on for your Overleaf group has been updated.
      This means you need to reauthenticate your Overleaf account with your group’s SSO provider.
      </div>
      `,
    ]
  },
  secondaryMessage(opts) {
    if (!opts.isManagedUser) {
      return ['']
    } else {
      const passwordResetUrl = `${settings.siteUrl}/user/password/reset`
      return [
        emailText(opts)`If you’re not currently logged in to Overleaf, you'll need to <a href="${passwordResetUrl}">set a new password</a> to reauthenticate.`,
      ]
    }
  },
  ctaURL(opts) {
    return opts.authenticateWithSSO
  },
  ctaText(opts) {
    return emailText(opts)`Reauthenticate now`
  },
  greeting() {
    return ''
  },
})

templates.groupSSODisabled = ctaTemplate({
  subject(opts) {
    const t = emailText(opts)
    if (opts.userIsManaged) {
      return t`Action required: Set your Overleaf password`
    } else {
      return t`A change to your Overleaf login options`
    }
  },
  title(opts) {
    return emailText(opts)`Single sign-on disabled`
  },
  message(opts, isPlainText) {
    const t = emailText(opts)
    const loginUrl = `${settings.siteUrl}/login`
    let whatDoesThisMeanExplanation = [
      t`You can still log in to Overleaf using one of our other <a href="${loginUrl}" style="color: #0F7A06; text-decoration: none;">login options</a> or with your email address and password.`,
      t`If you don't have a password, you can set one now.`,
    ]
    if (opts.userIsManaged) {
      whatDoesThisMeanExplanation = [
        t`You now need an email address and password to sign in to your Overleaf account.`,
      ]
    }

    const message = [
      t`Your group administrator has disabled single sign-on for your group.`,
      '<br/>',
      t`<b>What does this mean for you?</b>`,
      ...whatDoesThisMeanExplanation,
    ]

    return message.map(m => {
      return EmailMessageHelper.cleanHTML(m, isPlainText)
    })
  },
  secondaryMessage(opts) {
    return [``]
  },
  ctaURL(opts) {
    return opts.setNewPasswordUrl
  },
  ctaText(opts) {
    return emailText(opts)`Set your new password`
  },
})

templates.surrenderAccountForManagedUsers = ctaTemplate({
  subject(opts) {
    const t = emailText(opts)
    const admin = _.escape(
      _formatUserNameAndEmail(opts.admin, t`an admin`, opts.languageCode)
    )

    const toGroupName = opts.groupName ? t` to ${opts.groupName}` : ''

    return t`${
      opts.reminder ? t`Reminder: ` : ''
    }You’ve been invited by ${admin} to transfer management of your ${
      settings.appName
    } account${toGroupName}`
  },
  title(opts) {
    const t = emailText(opts)
    const admin = _.escape(
      _formatUserNameAndEmail(opts.admin, t`an admin`, opts.languageCode)
    )

    const toGroupName = opts.groupName ? t` to ${opts.groupName}` : ''

    return t`${
      opts.reminder ? t`Reminder: ` : ''
    }You’ve been invited by ${admin} to transfer management of your ${
      settings.appName
    } account${toGroupName}`
  },
  message(opts, isPlainText) {
    const t = emailText(opts)
    const admin = _.escape(
      _formatUserNameAndEmail(opts.admin, t`an admin`, opts.languageCode)
    )

    const managedUsersLink = EmailMessageHelper.displayLink(
      t`user account management`,
      `${settings.siteUrl}/learn/how-to/Understanding_Managed_Overleaf_Accounts`,
      isPlainText
    )

    return [
      t`Your ${settings.appName} account ${_.escape(
        opts.to
      )} is part of ${admin}'s group. They’ve now enabled ${managedUsersLink} for the group. This will ensure that projects aren’t lost when someone leaves the group.`,
    ]
  },
  secondaryMessage(opts, isPlainText) {
    const t = emailText(opts)
    const transferProjectOwnershipLink = EmailMessageHelper.displayLink(
      t`change project owner`,
      `${settings.siteUrl}/learn/how-to/How_to_Transfer_Project_Ownership`,
      isPlainText
    )

    return [
      t`<b>What does this mean for you?</b>`,
      t`If you accept, you’ll transfer the management of your ${settings.appName} account to the owner of the group subscription, who will then have admin rights over your account and control over your stuff.`,
      t`If you have personal projects in your ${settings.appName} account that you want to keep separate, that’s not a problem. You can set up another account under a personal email address and change the ownership of your personal projects to the new account. Find out how to ${transferProjectOwnershipLink}.`,
      t`If you think this invitation has been sent in error please contact your group administrator.`,
    ]
  },
  ctaURL(opts) {
    return opts.acceptInviteUrl
  },
  ctaText(opts) {
    return emailText(opts)`Accept invitation`
  },
  greeting() {
    return ''
  },
})

templates.domainReverificationFailed = ctaTemplate({
  subject(opts) {
    const t = emailText(opts)
    if (opts.capturedByGroup) {
      return t`Action needed: re-verify ${opts.domain} to keep adding users automatically`
    }
    return t`${opts.domain} needs re-verifying`
  },
  title(opts) {
    const t = emailText(opts)
    const domain = _.escape(opts.domain)
    if (opts.capturedByGroup) {
      return t`Action needed: re-verify ${domain}`
    }
    return t`${domain} needs re-verifying`
  },
  greeting(opts, isPlainText) {
    const t = emailText(opts)
    const greeting = opts.firstName ? t`Hi ${opts.firstName},` : t`Hi,`
    return EmailMessageHelper.cleanHTML(greeting, isPlainText)
  },
  message(opts) {
    const t = emailText(opts)
    const domain = _.escape(opts.domain)
    if (opts.capturedByGroup) {
      const date = moment(opts.gracePeriodEndDate).format(t`MMMM D, YYYY`)
      return [
        t`We weren't able to verify your domain ${domain} during our latest check, so its verification has lapsed.`,
        t`Right now, anyone with an email address at ${domain} is added to your group automatically. If the domain isn't re-verified by ${date}, we'll stop adding them. Existing members aren't affected.`,
        t`To fix this, check that your DNS TXT record still matches the one shown in your group settings. Once it's in place, we'll re-verify the domain automatically.`,
      ]
    }
    return [
      t`We weren't able to verify your domain ${domain} during our latest check, so it's no longer verified.`,
      t`To re-verify it, check that your DNS TXT record still matches the one shown in your group settings. Once it's in place, we'll verify it automatically.`,
    ]
  },
  ctaURL(opts) {
    return opts.domainSettingsUrl
  },
  ctaText(opts) {
    return emailText(opts)`Go to group settings`
  },
})

templates.testEmail = ctaTemplate({
  subject(opts) {
    return emailText(opts)`A Test Email from ${settings.appName}`
  },
  title(opts) {
    return emailText(opts)`A Test Email from ${settings.appName}`
  },
  greeting(opts) {
    return emailText(opts)`Hi,`
  },
  message(opts) {
    return [emailText(opts)`This is a test Email from ${settings.appName}`]
  },
  ctaText(opts) {
    return emailText(opts)`Open ${settings.appName}`
  },
  ctaURL() {
    return settings.siteUrl
  },
})

templates.ownershipTransferConfirmationPreviousOwner = NoCTAEmailTemplate({
  subject(opts) {
    return emailText(opts)`Project ownership transfer - ${settings.appName}`
  },
  title(opts) {
    const t = emailText(opts)
    const projectName = _.escape(
      SpamSafe.safeProjectName(opts.project.name, t`Your project`)
    )
    return t`${projectName} - Owner change`
  },
  message(opts, isPlainText) {
    const t = emailText(opts)
    const nameAndEmail = _.escape(
      _formatUserNameAndEmail(
        opts.newOwner,
        t`a collaborator`,
        opts.languageCode
      )
    )
    const projectName = _.escape(
      SpamSafe.safeProjectName(opts.project.name, t`your project`)
    )
    const projectNameDisplay = isPlainText
      ? projectName
      : `<b>${projectName}</b>`
    return [
      t`As per your request, we have made ${nameAndEmail} the owner of ${projectNameDisplay}.`,
      t`If you haven't asked to change the owner of ${projectNameDisplay}, please get in touch with us via ${settings.adminEmail}.`,
    ]
  },
})

templates.ownershipTransferConfirmationNewOwner = ctaTemplate({
  subject(opts) {
    return emailText(opts)`Project ownership transfer - ${settings.appName}`
  },
  title(opts) {
    const t = emailText(opts)
    const projectName = _.escape(
      SpamSafe.safeProjectName(opts.project.name, t`Your project`)
    )
    return t`${projectName} - Owner change`
  },
  message(opts, isPlainText) {
    const t = emailText(opts)
    const nameAndEmail = _.escape(
      _formatUserNameAndEmail(
        opts.previousOwner,
        t`A collaborator`,
        opts.languageCode
      )
    )
    const projectName = _.escape(
      SpamSafe.safeProjectName(opts.project.name, t`a project`)
    )
    const projectNameEmphasized = isPlainText
      ? projectName
      : `<b>${projectName}</b>`
    return [
      t`${nameAndEmail} has made you the owner of ${projectNameEmphasized}. You can now manage ${projectName} sharing settings.`,
    ]
  },
  ctaText(opts) {
    return emailText(opts)`View project`
  },
  ctaURL(opts) {
    const projectUrl = `${
      settings.siteUrl
    }/project/${opts.project._id.toString()}`
    return projectUrl
  },
})

templates.accessRequest = ctaTemplate({
  subject(opts) {
    const t = emailText(opts)
    const requester = _.escape(
      _formatUserNameAndEmail(
        opts.requester,
        t`A collaborator`,
        opts.languageCode
      )
    )
    const role = opts.privilegeLevel === 'review' ? t`reviewer` : t`editor`
    const projectName = _.escape(
      SpamSafe.safeProjectName(opts.project.name, t`your project`)
    )
    return t`${requester} requested ${role} access to ${projectName} - ${settings.appName}`
  },
  title(opts) {
    const t = emailText(opts)
    const projectName = _.escape(
      SpamSafe.safeProjectName(opts.project.name, t`Your project`)
    )
    return t`${projectName} - Access request`
  },
  message(opts, isPlainText) {
    const t = emailText(opts)
    const requester = _.escape(
      _formatUserNameAndEmail(
        opts.requester,
        t`A collaborator`,
        opts.languageCode
      )
    )
    const role = opts.privilegeLevel === 'review' ? t`reviewer` : t`editor`
    const projectName = _.escape(
      SpamSafe.safeProjectName(opts.project.name, t`your project`)
    )
    const projectNameDisplay = isPlainText
      ? projectName
      : `<b>${projectName}</b>`
    return [
      t`${requester} has requested ${role} access to ${projectNameDisplay}.`,
      t`Open the share settings to grant access, or dismiss the request if you don’t want to share.`,
    ]
  },
  ctaText(opts) {
    return emailText(opts)`Manage sharing`
  },
  ctaURL(opts) {
    return `${settings.siteUrl}/project/${opts.project._id.toString()}?share=1`
  },
})

templates.accessRequestGranted = ctaTemplate({
  subject(opts) {
    const t = emailText(opts)
    const projectName = _.escape(
      SpamSafe.safeProjectName(opts.project.name, t`a project`)
    )
    return t`Your access request to ${projectName} was granted - ${settings.appName}`
  },
  title(opts) {
    const t = emailText(opts)
    const projectName = _.escape(
      SpamSafe.safeProjectName(opts.project.name, t`A project`)
    )
    return t`${projectName} - Access granted`
  },
  message(opts, isPlainText) {
    const t = emailText(opts)
    const role = opts.privilegeLevel === 'review' ? t`reviewer` : t`editor`
    const projectName = _.escape(
      SpamSafe.safeProjectName(opts.project.name, t`a project`)
    )
    const projectNameDisplay = isPlainText
      ? projectName
      : `<b>${projectName}</b>`
    return [
      t`Your access request to ${projectNameDisplay} was granted. You now have ${role} access.`,
    ]
  },
  ctaText(opts) {
    return emailText(opts)`Open project`
  },
  ctaURL(opts) {
    return `${settings.siteUrl}/project/${opts.project._id.toString()}`
  },
})

templates.accessRequestDeclined = NoCTAEmailTemplate({
  subject(opts) {
    const t = emailText(opts)
    const projectName = _.escape(
      SpamSafe.safeProjectName(opts.project.name, t`a project`)
    )
    return t`Your access request to ${projectName} was declined - ${settings.appName}`
  },
  title(opts) {
    const t = emailText(opts)
    const projectName = _.escape(
      SpamSafe.safeProjectName(opts.project.name, t`A project`)
    )
    return t`${projectName} - Access request declined`
  },
  message(opts, isPlainText) {
    const t = emailText(opts)
    const projectName = _.escape(
      SpamSafe.safeProjectName(opts.project.name, t`a project`)
    )
    const projectNameDisplay = isPlainText
      ? projectName
      : `<b>${projectName}</b>`
    return [
      t`Your request for additional access to ${projectNameDisplay} was declined by the project owner. You still have your current access.`,
    ]
  },
})

templates.userOnboardingEmail = NoCTAEmailTemplate({
  subject(opts) {
    return emailText(opts)`Getting more out of ${settings.appName}`
  },
  greeting(opts) {
    return ''
  },
  title(opts) {
    return emailText(opts)`Getting more out of ${settings.appName}`
  },
  message(opts, isPlainText) {
    const t = emailText(opts)
    const learnLatexLink = EmailMessageHelper.displayLink(
      t`Learn LaTeX in 30 minutes`,
      `${settings.siteUrl}/learn/latex/Learn_LaTeX_in_30_minutes?utm_source=overleaf&utm_medium=email&utm_campaign=onboarding`,
      isPlainText
    )
    const templatesLinks = EmailMessageHelper.displayLink(
      t`Find a beautiful template`,
      `${settings.siteUrl}/latex/templates?utm_source=overleaf&utm_medium=email&utm_campaign=onboarding`,
      isPlainText
    )
    const collaboratorsLink = EmailMessageHelper.displayLink(
      t`Work with your collaborators`,
      `${settings.siteUrl}/learn/how-to/Sharing_a_project?utm_source=overleaf&utm_medium=email&utm_campaign=onboarding`,
      isPlainText
    )
    const siteLink = EmailMessageHelper.displayLink(
      'www.overleaf.com',
      settings.siteUrl,
      isPlainText
    )
    const userSettingsLink = EmailMessageHelper.displayLink(
      t`here`,
      `${settings.siteUrl}/user/email-preferences`,
      isPlainText
    )
    const onboardingSurveyLink = EmailMessageHelper.displayLink(
      t`Join our user feedback program`,
      'https://forms.gle/DB7pdk2B1VFQqVVB9',
      isPlainText
    )
    return [
      t`Thanks for signing up for ${settings.appName} recently. We hope you've been finding it useful! Here are some key features to help you get the most out of the service:`,
      t`${learnLatexLink}: In this tutorial we provide a quick and easy first introduction to LaTeX with no prior knowledge required. By the time you are finished, you will have written your first LaTeX document!`,
      t`${templatesLinks}: If you're looking for a template or example to get started, we've a large selection available in our template gallery, including CVs, project reports, journal articles and more.`,
      t`${collaboratorsLink}: One of the key features of Overleaf is the ability to share projects and collaborate on them with other users. Find out how to share your projects with your colleagues in this quick how-to guide.`,
      t`${onboardingSurveyLink} to help us make Overleaf even better!`,
      t`Thanks again for using Overleaf :)`,
      `Lee`,
      t`Lee Shalit<br />CEO<br />${siteLink}<hr>`,
      t`You're receiving this email because you've recently signed up for an Overleaf account. If you've previously subscribed to emails about product offers and company news and events, you can unsubscribe ${userSettingsLink}.`,
    ]
  },
})

templates.securityAlert = NoCTAEmailTemplate({
  subject(opts) {
    return emailText(opts)`Overleaf security note: ${opts.action}`
  },
  title(opts) {
    return opts.action.charAt(0).toUpperCase() + opts.action.slice(1)
  },
  message(opts, isPlainText) {
    const t = emailText(opts)
    const now = moment.utc()
    const dateFormatted = now.format(t`dddd D MMMM YYYY`)
    const timeFormatted = now.format(t`HH:mm`)
    const helpLink = EmailMessageHelper.displayLink(
      t`quick guide`,
      `${settings.siteUrl}/learn/how-to/Keeping_your_account_secure`,
      isPlainText
    )

    const actionDescribed = EmailMessageHelper.cleanHTML(
      opts.actionDescribed,
      isPlainText
    )

    if (!opts.message) {
      opts.message = []
    }
    const message = opts.message.map(m => {
      return EmailMessageHelper.cleanHTML(m, isPlainText)
    })

    return [
      t`We are writing to let you know that ${actionDescribed} on ${dateFormatted} at ${timeFormatted} GMT.`,
      ...message,
      t`If this was you, you can ignore this email.`,
      t`If this was not you, we recommend getting in touch with our support team at ${settings.adminEmail} to report this as potentially suspicious activity on your account.`,
      t`We also encourage you to read our ${helpLink} to keeping your ${settings.appName} account safe.`,
    ]
  },
})

const GIT_TOKEN_DOCS_URL =
  'https://docs.overleaf.com/integrations-and-add-ons/git-integration-and-github-synchronization/git-integration/git-integration-authentication-tokens#how-to-generate-authentication-tokens'

templates.gitTokenExpiringSoon = NoCTAEmailTemplate({
  subject(opts) {
    return emailText(opts)`Your Overleaf token is about to expire`
  },
  title(opts) {
    return emailText(opts)`Your token is about to expire`
  },
  greeting(opts) {
    const t = emailText(opts)
    return opts.firstName ? t`Hi ${opts.firstName},` : t`Hi,`
  },
  message(opts, isPlainText) {
    const t = emailText(opts)
    const settingsLink = EmailMessageHelper.displayLink(
      t`account settings`,
      `${settings.siteUrl}/user/settings`,
      isPlainText
    )
    const docsLink = EmailMessageHelper.displayLink(
      t`our docs`,
      GIT_TOKEN_DOCS_URL,
      isPlainText
    )
    return [
      t`One of your Git authentication tokens is about to expire. This means you won't be able to use your token to authenticate when performing git operations.`,
      t`If you haven't already, you'll need to generate a new token in your ${settingsLink}.`,
      t`Take a look at ${docsLink} if you need more help.`,
      t`All the best,`,
      t`Team Overleaf`,
    ]
  },
})

templates.gitTokenExpired = NoCTAEmailTemplate({
  subject(opts) {
    return emailText(opts)`Your Overleaf token has expired`
  },
  title(opts) {
    return emailText(opts)`Token expired`
  },
  greeting(opts) {
    const t = emailText(opts)
    return opts.firstName ? t`Hi ${opts.firstName},` : t`Hi,`
  },
  message(opts, isPlainText) {
    const t = emailText(opts)
    const settingsLink = EmailMessageHelper.displayLink(
      t`account settings`,
      `${settings.siteUrl}/user/settings`,
      isPlainText
    )
    const docsLink = EmailMessageHelper.displayLink(
      t`our docs`,
      GIT_TOKEN_DOCS_URL,
      isPlainText
    )
    return [
      t`One of your Git authentication tokens has expired. This means you won't be able to use it to authenticate when performing git operations.`,
      t`If you haven't already, you'll need to generate a new token in your ${settingsLink}.`,
      t`Take a look at ${docsLink} if you need more help.`,
      t`All the best,`,
      t`Team Overleaf`,
    ]
  },
})

templates.SAMLDataCleared = ctaTemplate({
  subject(opts) {
    return emailText(opts)`Institutional Login No Longer Linked - ${settings.appName}`
  },
  title(opts) {
    return emailText(opts)`Institutional Login No Longer Linked`
  },
  message(opts, isPlainText) {
    const t = emailText(opts)
    return [
      t`We're writing to let you know that due to a bug on our end, we've had to temporarily disable logging into your ${settings.appName} through your institution.`,
      t`To get it going again, you'll need to relink your institutional email address to your ${settings.appName} account via your settings.`,
    ]
  },
  secondaryMessage(opts) {
    const t = emailText(opts)
    return [
      t`If you ordinarily log in to your ${settings.appName} account through your institution, you may need to set or reset your password to regain access to your account first.`,
      t`This bug did not affect the security of any accounts, but it may have affected license entitlements for a small number of users. We are sorry for any inconvenience that this may cause for you.`,
      t`If you have any questions, please get in touch with our support team at ${settings.adminEmail} or by replying to this email.`,
    ]
  },
  ctaText(opts) {
    return emailText(opts)`Update my emails and affiliations`
  },
  ctaURL(opts) {
    return `${settings.siteUrl}/user/settings`
  },
})

templates.welcomeWithoutCTA = NoCTAEmailTemplate({
  subject(opts) {
    return emailText(opts)`Welcome to ${settings.appName}`
  },
  title(opts) {
    return emailText(opts)`Welcome to ${settings.appName}`
  },
  greeting(opts) {
    return emailText(opts)`Hi,`
  },
  message(opts, isPlainText) {
    const t = emailText(opts)
    const logInAgainDisplay = EmailMessageHelper.displayLink(
      t`log in again`,
      `${settings.siteUrl}/login`,
      isPlainText
    )
    const helpGuidesDisplay = EmailMessageHelper.displayLink(
      t`Help Guides`,
      `${settings.siteUrl}/learn`,
      isPlainText
    )
    const templatesDisplay = EmailMessageHelper.displayLink(
      t`Templates`,
      `${settings.siteUrl}/templates`,
      isPlainText
    )

    return [
      t`Thanks for signing up to ${settings.appName}! If you ever get lost, you can ${logInAgainDisplay} with the email address '${opts.to}'.`,
      t`If you're new to LaTeX, take a look at our ${helpGuidesDisplay} and ${templatesDisplay}.`,
      t`PS. We love talking to our users about ${settings.appName}. Reply to this email to get in touch with us directly, whatever the reason. Questions, comments, problems, suggestions, all welcome!`,
    ]
  },
})

templates.removeGroupMember = NoCTAEmailTemplate({
  subject(opts) {
    return emailText(opts)`Your ${settings.appName} account has been removed from ${opts.adminName}’s group`
  },
  title(opts) {
    return emailText(opts)`Your ${settings.appName} account has been removed from ${opts.adminName}’s group`
  },
  greeting() {
    return ''
  },
  message(opts) {
    const t = emailText(opts)
    const passwordResetUrl = `${settings.siteUrl}/user/password/reset`

    return [
      t`Don’t worry, your account and projects are still accessible. But there are a few changes to be aware of:`,
      '<ul>' +
        t`<li>Your account will have reverted to a free ${settings.appName} plan.</li>`,
      t`<li>Any project collaborators have been set to read-only (you can invite one collaborator per project on the free plan).</li>`,
      t`<li>If you previously logged in via SSO, you’ll need to <a href="${passwordResetUrl}">set a password</a> to access your account.</li>` +
        '</ul>',
      t`If you think this has been done in error, please contact your group admin.`,
      t`Thanks!`,
      t`Team ${settings.appName}`,
    ]
  },
})

templates.taxExemptCertificateRequired = NoCTAEmailTemplate({
  subject(opts) {
    return emailText(opts)`Action required: Tax exemption verification for Overleaf [${opts.ein}]`
  },
  title(opts) {
    return emailText(opts)`Action required: Tax exemption verification`
  },
  greeting() {
    return ''
  },
  message(opts) {
    const t = emailText(opts)
    return [
      t`Thanks for letting us know your organization is tax exempt. To confirm this, we need some additional verification.`,
      t`Please reply to this email with one of the following documents attached:`,
      '<ul>',
      t`<li>Your IRS determination letter (for non-profits and similar organizations)</li>`,
      t`<li>Your state resale or exemption certificate</li>`,
      '</ul>',
      t`These should match the EIN you provided: ${opts.ein}.`,
      t`If you have any questions, let us know by replying to this email.`,
      '<br/>',
      t`Best wishes,`,
      t`Team Overleaf`,
      '<br/>',
      t`Our reference: ${opts.stripeCustomerId}`,
    ]
  },
})

function taxIdInvalidTemplate({ noun, descriptor }) {
  return ctaTemplate({
    subject(opts) {
      return emailText(opts)`Action required: Update your ${localizeEmail(opts, noun)} on ${settings.appName}`
    },
    title(opts) {
      return emailText(opts)`Action required: Update your ${localizeEmail(opts, noun)}`
    },
    greeting(opts) {
      return emailText(opts)`Hi,`
    },
    message(opts) {
      const t = emailText(opts)
      return [
        t`We're writing to let you know that the ${localizeEmail(opts, descriptor)} you entered did not validate successfully.`,
        t`Please update your ${localizeEmail(opts, noun)} on your billing information page:`,
      ]
    },
    secondaryMessage(opts) {
      const t = emailText(opts)
      return [
        t`If you do not update your ${localizeEmail(opts, noun)}, your next invoice may be subject to additional taxes.`,
        t`If you require a new invoice, please let us know by replying to this email.`,
      ]
    },
    ctaText(opts) {
      return emailText(opts)`Update ${localizeEmail(opts, noun)}`
    },
    ctaURL() {
      return `${settings.siteUrl}/user/subscription`
    },
    footerMessage(opts) {
      return emailText(opts)`Our reference: ${opts.stripeCustomerId}`
    },
  })
}

templates.taxIdInvalidVat = taxIdInvalidTemplate({
  noun: 'VAT number',
  descriptor: 'VAT number',
})

templates.taxIdInvalidNonVat = taxIdInvalidTemplate({
  noun: 'tax ID',
  descriptor: 'tax identifier',
})

templates.groupMemberLimitWarning = ctaTemplate({
  subject(opts) {
    return emailText(opts)`Action needed: your Overleaf group is nearly out of licenses`
  },
  title(opts) {
    return emailText(opts)`Action needed: your Overleaf group is nearly out of licenses`
  },
  greeting(opts) {
    const t = emailText(opts)
    return opts.firstName ? t`Hi ${opts.firstName},` : t`Hi there,`
  },
  message(opts) {
    const t = emailText(opts)
    return [
      t`Your Overleaf group <b>${opts.groupName}</b> is close to its license limit.`,
      t`<b>${opts.currentMembers} of ${opts.membersLimit} licenses are in use (${opts.remainingSeats} remaining).</b>`,
      t`Because domain capture is enabled, users from your domain can join automatically via SSO.` +
        '<br/>' +
        t`<b>Once all licenses are used, new users won’t be able to join.</b>`,
      t`<b>What you can do now:</b>`,
      '<ul>' +
        (opts.canUseFlexibleLicensing
          ? t`<li>Add more licenses, or</li>`
          : t`<li>Contact us to add more licenses, or</li>`) +
        t`<li>Remove inactive users to free up licenses</li>` +
        '</ul>',
    ]
  },
  ctaText(opts) {
    const t = emailText(opts)
    return opts.canUseFlexibleLicensing ? t`Add licenses` : t`Contact us`
  },
  ctaURL(opts) {
    return opts.canUseFlexibleLicensing
      ? `${settings.siteUrl}/user/subscription/group/add-users`
      : `${settings.siteUrl}/contact`
  },
})

templates.groupMemberLimitReached = ctaTemplate({
  subject(opts) {
    return emailText(opts)`Action needed: your Overleaf group is out of licenses`
  },
  title(opts) {
    return emailText(opts)`Action needed: your Overleaf group is out of licenses`
  },
  greeting(opts) {
    const t = emailText(opts)
    return opts.firstName ? t`Hi ${opts.firstName},` : t`Hi there,`
  },
  message(opts) {
    const t = emailText(opts)
    return [
      t`Your Overleaf group <b>${opts.groupName}</b> has used all ${opts.membersLimit} of its licenses.`,
      t`Because domain capture is enabled, new users from your domain can no longer ` +
        t`join automatically.`,
      t`<b>What you can do now:</b>`,
      '<ul>' +
        (opts.canUseFlexibleLicensing
          ? t`<li>Add more licenses, or</li>`
          : t`<li>Contact us to add more licenses, or</li>`) +
        t`<li>Remove inactive users to free up licenses</li>` +
        '</ul>',
    ]
  },
  ctaText(opts) {
    const t = emailText(opts)
    return opts.canUseFlexibleLicensing ? t`Add licenses` : t`Contact us`
  },
  ctaURL(opts) {
    return opts.canUseFlexibleLicensing
      ? `${settings.siteUrl}/user/subscription/group/add-users`
      : `${settings.siteUrl}/contact`
  },
})

templates.groupAiFeaturesDisabled = NoCTAEmailTemplate({
  subject(opts) {
    return emailText(opts)`AI features have been disabled for your ${settings.appName} group`
  },
  title(opts) {
    return emailText(opts)`AI features disabled`
  },
  greeting(opts) {
    const t = emailText(opts)
    return opts.firstName ? t`Hi ${opts.firstName},` : t`Hi there,`
  },
  message(opts) {
    const t = emailText(opts)
    return [
      t`Your organization has disabled AI features for your ${settings.appName} group. This means you won't see AI Assistant or other ${settings.appName} AI tools in the editor.`,
      t`If you have questions about this change, please contact your group administrator.`,
    ]
  },
})

templates.groupAiFeaturesEnabled = NoCTAEmailTemplate({
  subject(opts) {
    return emailText(opts)`AI features have been enabled for your ${settings.appName} group`
  },
  title(opts) {
    return emailText(opts)`AI features enabled`
  },
  greeting(opts) {
    const t = emailText(opts)
    return opts.firstName ? t`Hi ${opts.firstName},` : t`Hi there,`
  },
  message(opts) {
    const t = emailText(opts)
    return [
      t`Your organization has enabled AI features for your ${settings.appName} group. You now have access to AI Assistant and other ${settings.appName} AI tools in the editor.`,
      t`If you have questions about this change, please contact your group administrator.`,
    ]
  },
})

templates.groupSharedWorkspaceDisabledForOwner = ctaTemplate({
  subject(opts) {
    return emailText(opts)`Your shared workspace has been disabled`
  },
  title(opts) {
    return emailText(opts)`Your projects are back in your personal list.`
  },
  greeting(opts) {
    const t = emailText(opts)
    return opts.firstName ? t`Hi ${opts.firstName},` : t`Hi there,`
  },
  message(opts) {
    const t = emailText(opts)
    const groupName = _.escape(opts.groupName)
    return [
      t`Your group administrator has disabled the shared workspace for ${groupName}.`,
      t`Projects you owned in the workspace have been returned to your personal projects list. They’re no longer visible to the whole group — only collaborators you’d actively shared them with still have access.`,
      t`You don’t need to do anything. You can find your projects in your projects list as usual.`,
    ]
  },
  ctaText(opts) {
    return emailText(opts)`Open your projects`
  },
  ctaURL() {
    return `${settings.siteUrl}/project`
  },
})

templates.groupSharedWorkspaceDisabledForMember = ctaTemplate({
  subject(opts) {
    return emailText(opts)`Your group's shared workspace has been disabled`
  },
  title(opts) {
    return emailText(opts)`Here's what's changed for your group.`
  },
  greeting(opts) {
    const t = emailText(opts)
    return opts.firstName ? t`Hi ${opts.firstName},` : t`Hi there,`
  },
  message(opts) {
    const t = emailText(opts)
    const groupName = _.escape(opts.groupName)
    return [
      t`Your group administrator has disabled the shared workspace for ${groupName}.`,
      t`Projects that were in the shared workspace have been returned to their owners. You’ll still have access to any projects their owners have shared with you directly — but projects you could only see through the shared workspace may no longer be visible.`,
      t`You don’t need to do anything. If you’re not sure whether you still have access to a project, check with the project owner or your group administrator.`,
    ]
  },
  ctaText(opts) {
    return emailText(opts)`Open your projects`
  },
  ctaURL() {
    return `${settings.siteUrl}/project`
  },
})

templates.groupSharedWorkspaceDisabledForAdmin = ctaTemplate({
  subject(opts) {
    return emailText(opts)`Shared workspace disabled for ${opts.groupName}`
  },
  title(opts) {
    return emailText(opts)`Here's a summary of what changed for your group.`
  },
  greeting(opts) {
    const t = emailText(opts)
    return opts.firstName ? t`Hi ${opts.firstName},` : t`Hi there,`
  },
  message(opts) {
    const t = emailText(opts)
    const groupName = _.escape(opts.groupName)
    return [
      t`You’ve disabled the shared workspace for ${groupName}. Here's a summary of what happened.`,
      '<ul>' +
        t`<li>Projects in the workspace have been returned to their owners and are no longer visible to the whole group.</li>` +
        t`<li>Each project is now shared only with the collaborators the owner had already added.</li>` +
        t`<li>Group members have been notified of the change.</li>` +
        '</ul>',
      t`No further action is needed on your part.`,
    ]
  },
  ctaText(opts) {
    return emailText(opts)`Open your projects`
  },
  ctaURL() {
    return `${settings.siteUrl}/project`
  },
})

templates.groupDomainCapturedByGroupChanged = ctaTemplate({
  subject(opts) {
    const t = emailText(opts)
    return opts.domainCapturedByGroup
      ? t`Domain capture now active for ${opts.domain}`
      : t`Domain capture now inactive for ${opts.domain}`
  },
  title(opts) {
    const t = emailText(opts)
    return opts.domainCapturedByGroup
      ? t`Domain capture is active for ${_.escape(opts.domain)}`
      : t`Domain capture is inactive for ${_.escape(opts.domain)}`
  },
  greeting(opts, isPlainText) {
    const t = emailText(opts)
    const greeting = opts.firstName ? t`Hi ${opts.firstName},` : t`Hi,`
    return EmailMessageHelper.cleanHTML(greeting, isPlainText)
  },
  message(opts) {
    const t = emailText(opts)
    if (opts.domainCapturedByGroup) {
      return [
        t`Users with a <b>${_.escape(opts.domain)}</b> email address on their account will be able to join your group through domain capture.`,
      ]
    }
    return [
      t`Users with a <b>${_.escape(opts.domain)}</b> email address on their account will no longer be able to join your group through domain capture. Anyone already in your group is unaffected.`,
      t`If you didn't expect this or want to re-enable domain capture, please contact ${settings.adminEmail}.`,
    ]
  },
  ctaText(opts) {
    return emailText(opts)`Manage domains`
  },
  ctaURL(opts) {
    return `${settings.siteUrl}/manage/groups/${opts.groupId}/settings`
  },
})

templates.domainVerifiedForGroup = NoCTAEmailTemplate({
  subject(opts) {
    const t = emailText(opts)
    if (opts.capturedByGroup) {
      return t`Your domain is verified`
    } else {
      return t`Your domain is verified — ready to capture?`
    }
  },
  greeting(opts, isPlainText) {
    const t = emailText(opts)
    const greeting = opts.firstName ? t`Hi ${opts.firstName},` : t`Hi,`
    return EmailMessageHelper.cleanHTML(greeting, isPlainText)
  },
  message(opts, isPlainText) {
    const t = emailText(opts)
    const message = [
      t`We've verified <b>${_.escape(opts.domain)}</b> for your Overleaf group.`,
    ]

    if (opts.capturedByGroup) {
      message.push(t`Your group will continue capturing users with this domain.`)
    } else {
      message.push(
        t`To complete the capture, reply to this email and we'll take it from there.`,
        t`Once captured, existing Overleaf users with a <b>${_.escape(opts.domain)}</b> address will be invited to join your group. Until they accept, they won't be able to access Overleaf. New users who sign up with <b>${_.escape(opts.domain)}</b> will be added to your group automatically.`,
        t`You'll receive a confirmation email once the capture is active.`
      )
    }

    return message.map(m => {
      return EmailMessageHelper.cleanHTML(m, isPlainText)
    })
  },
})

function _formatUserNameAndEmail(user, placeholder, languageCode) {
  const fullName = formatUserName(user, languageCode)
  if (fullName) {
    if (SpamSafe.isSafeUserName(fullName)) {
      if (SpamSafe.isSafeEmail(user.email)) {
        return `${fullName} (${user.email})`
      } else {
        return fullName
      }
    }
  }
  return SpamSafe.safeEmail(user.email, placeholder)
}

export default {
  templates,
  ctaTemplate,
  NoCTAEmailTemplate,
  buildEmail,
}
