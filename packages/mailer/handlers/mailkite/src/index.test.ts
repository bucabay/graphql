import { afterEach, describe, expect, it, vi } from 'vitest'

import type { MailSendOptionsComplete } from '@redwoodjs/mailer-core'

import { MailkiteMailHandler } from './index'

const sendOptions: MailSendOptionsComplete = {
  to: ['user@example.com'],
  cc: ['cc@example.com'],
  bcc: ['bcc@example.com'],
  from: 'Open SaaS App <app@example.com>',
  replyTo: 'reply@example.com',
  subject: 'Welcome!',
  headers: { 'X-Tag': 'welcome' },
  attachments: [{ filename: 'hello.txt', content: 'hello world' }],
}

describe('MailkiteMailHandler', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sends the rendered content and options to POST /v1/send', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: 'msg_123', status: 'sent' }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const handler = new MailkiteMailHandler({ apiKey: 'mk_live_test' })

    const result = await handler.send(
      { html: '<p>hi</p>', text: 'hi' },
      sendOptions,
    )

    expect(fetchMock).toHaveBeenCalledTimes(1)

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.mailkite.dev/v1/send')

    expect(init.headers).toEqual({
      Authorization: 'Bearer mk_live_test',
      'Content-Type': 'application/json',
    })

    const body = JSON.parse(init.body)
    expect(body).toMatchObject({
      from: 'Open SaaS App <app@example.com>',
      to: ['user@example.com'],
      cc: ['cc@example.com'],
      bcc: ['bcc@example.com'],
      replyTo: 'reply@example.com',
      subject: 'Welcome!',
      html: '<p>hi</p>',
      text: 'hi',
      headers: { 'X-Tag': 'welcome' },
    })

    // attachments are base64-encoded for the MailKite API
    expect(body.attachments).toEqual([
      {
        filename: 'hello.txt',
        content: Buffer.from('hello world', 'utf8').toString('base64'),
      },
    ])

    expect(result).toEqual({
      messageID: 'msg_123',
      handlerInformation: { id: 'msg_123', status: 'sent' },
    })
  })

  it('strips a trailing slash from apiUrl', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: 'msg_456' }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const handler = new MailkiteMailHandler({
      apiKey: 'mk_live_test',
      apiUrl: 'https://api.mailkite.dev/',
    })

    await handler.send({ html: '', text: '' }, sendOptions)

    expect(fetchMock.mock.calls[0][0]).toBe('https://api.mailkite.dev/v1/send')
  })

  it('throws when the API returns an error status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        text: async () => 'invalid key',
      }),
    )

    const handler = new MailkiteMailHandler({ apiKey: 'mk_live_bad' })

    await expect(
      handler.send({ html: '', text: '' }, sendOptions),
    ).rejects.toThrow(/401/)
  })
})
