# Intern Insider demo

A small demo for Intern Insider, built for a 60 second video.

A role that fits you opens. It calls you, texts you the details, you reply "yeah", and it applies.

It is a throwaway demo. It does not apply to anything real.

## How it works

1. You press Enter in the terminal to "drop" a new role.
2. It calls your phone and says a short line about the role.
3. It texts you the role and the details it would submit, then asks "this right?"
4. It checks Telnyx every couple of seconds for your reply.
5. Reply `yeah` (or `yes`, `yep`, `ya`) and the local form page fills itself in and submits.
6. You get a "done, you're in" text and a confirmation email.

Reply `nah`, `no` or `nope`, or say nothing for 5 minutes, and nothing is submitted. Texts from any other number are ignored.

## Stack

- Node.js, with no libraries and no database
- One plain HTML page for the form
- Telnyx for the call and the texts
- Resend for the email

## Running it

You need Node 20.12 or newer, a Telnyx account and a Resend account.

**Telnyx**

1. Create an API key.
2. Get a number that can send and receive SMS, and attach it to a messaging profile.
3. For the call (optional): create a TeXML application with an outbound voice profile, and note its ID and your account SID.
4. On a trial account, verify your own phone number first. Trial limits are tight, and some countries need sender registration before texts are delivered.

**Resend**

1. Create an API key.
2. Without your own domain, send from `onboarding@resend.dev`. It only delivers to the email on your Resend account.

**Config**

```
cp .env.example .env
```

| Variable | What it is |
| --- | --- |
| `TELNYX_API_KEY` | Telnyx API key |
| `TELNYX_FROM` | Your Telnyx number, like `+1XXXXXXXXXX` |
| `MY_NUMBER` | Your phone number, same format |
| `RESEND_API_KEY` | Resend API key |
| `EMAIL_FROM` | Sender address |
| `MY_EMAIL` | Where the confirmation goes, also shown on the form |
| `TELNYX_TEXML_APP_ID` | TeXML application ID (optional) |
| `TELNYX_ACCOUNT_SID` | Telnyx account SID (optional) |

Leave either of the last two empty to skip the call.

**Start**

```
npm start
```

Keep the form page open at http://127.0.0.1:3000 (it opens by itself on Linux), then press Enter in the terminal. This places a real call and sends real texts and email.

```
npm test
```

The tests fake all sending, so they cost nothing and contact nobody.

## What's fake

- The application form is a dummy page on your own machine.
- The role is hardcoded: Nvidia, Software Engineering Intern, Summer 2027.
- The profile is demo data. Edit it in `src/demo-data.js`.
- Nothing is sent to Nvidia or any other employer. This project is not affiliated with Nvidia.

## What a real version would need

- Webhooks for replies instead of polling.
- Real application support for systems like Workday and Greenhouse.
- Clear consent before calling or texting anyone, an easy way to opt out, and compliance with the calling and texting rules where they live.
