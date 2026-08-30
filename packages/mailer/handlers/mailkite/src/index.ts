import { readFile } from 'node:fs/promises'

import { AbstractMailHandler } from '@redwoodjs/mailer-core'
import type {
  MailRenderedContent,
  MailResult,
  MailSendOptionsComplete,
} from '@redwoodjs/mailer-core'

export type MailkiteMailHandlerConfig = {
  /** Your MailKite API key (mk_live_…), a session token, or an OAuth access token. */
  apiKey: string
  /** Override the API base URL. Defaults to https://api.mailkite.dev. */
  apiUrl?: string
}

type MailkiteAttachment = {
  filename?: string
  content?: string
}

/**
 * Sends mail through MailKite's HTTP API (`POST /v1/send`).
 *
 * MailKite (https://mailkite.dev) is an inbound-first email platform: it sends
 * transactional mail, and also receives mail and delivers the parsed body plus
 * an auth verdict as one signed webhook.
 */
export class MailkiteMailHandler extends AbstractMailHandler {
  private apiKey: string
  private apiUrl: string

  constructor(config: MailkiteMailHandlerConfig) {
    super()

    this.apiKey = config.apiKey
    this.apiUrl = (config.apiUrl ?? 'https://api.mailkite.dev').replace(
      /\/+$/,
      '',
    )
  }

  async send(
    content: MailRenderedContent,
    sendOptions: MailSendOptionsComplete,
  ): Promise<MailResult> {
    const response = await fetch(`${this.apiUrl}/v1/send`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: sendOptions.from,
        to: sendOptions.to,
        cc: sendOptions.cc,
        bcc: sendOptions.bcc,
        replyTo: sendOptions.replyTo,
        subject: sendOptions.subject,
        html: content.html,
        text: content.text,
        headers: sendOptions.headers,
        attachments: await this.transformAttachments(sendOptions.attachments),
      }),
    })

    if (!response.ok) {
      const responseBody = await response.text()
      throw new Error(
        `MailKite send failed (${response.status}): ${responseBody}`,
      )
    }

    const data = (await response.json()) as { id?: string }

    return {
      messageID: data.id,
      handlerInformation: data,
    }
  }

  private async transformAttachments(
    attachments: MailSendOptionsComplete['attachments'],
  ): Promise<MailkiteAttachment[]> {
    return Promise.all(
      attachments.map(async (attachment) => {
        const mailkiteAttachment: MailkiteAttachment = {
          filename: attachment.filename,
        }

        if (attachment.content !== undefined) {
          mailkiteAttachment.content = Buffer.isBuffer(attachment.content)
            ? attachment.content.toString('base64')
            : Buffer.from(attachment.content, 'utf8').toString('base64')
        } else if (attachment.path) {
          mailkiteAttachment.content = (await readFile(attachment.path)).toString(
            'base64',
          )
        }

        return mailkiteAttachment
      }),
    )
  }

  internal() {
    return {
      apiUrl: this.apiUrl,
    }
  }
}
