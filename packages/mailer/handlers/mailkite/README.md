# Mailer - Handler - MailKite

Sends mail through [MailKite](https://mailkite.dev), an inbound-first email
platform for developers. MailKite sends transactional email and also *receives*
mail, delivering the parsed body plus an auth verdict as one signed webhook —
useful for support inboxes, reply-to-thread, and agent mailboxes without a
second vendor.

## Prerequisites

We assume you have the basic boilerplate for the Redwood mailer present, and
that you have a [MailKite](https://mailkite.dev) account with a verified domain
and an API key.

## Setup

Install this handler package as a production dependency of the API side:

```bash
yarn workspace api add @redwoodjs/mailer-handler-mailkite
```

Then import it into your `api/src/lib/mailer.ts` file and create an instance
with your API key:

```typescript
import { MailkiteMailHandler } from '@redwoodjs/mailer-handler-mailkite'

// ...

const handlers = {
  // ...
  mailkite: new MailkiteMailHandler({
    apiKey: process.env.MAILKITE_API_KEY,
  }),
  // ...
}

// ...

export const mailer = new Mailer({
  // ...
  handlers,
  // ...
})
```

## Usage

You should be able to use this newly configured handler like any other handler
and should require no changes to the rest of your mailer code.
