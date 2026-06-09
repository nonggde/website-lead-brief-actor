# Apify Creator / Developer Publishing Request

Status: email sent to `support@apify.com` on 2026-06-10.

## Why This Was Needed

The Actor was built, tested, pushed, and configured for pay-per-event pricing, but publishing was blocked by the Apify account feature gate for selected public developer Actors.

Observed account condition:

- username: `city-in-the-sky`
- Actor ID: `ncghpS6L1gWU5rLMP`
- Actor path: `city-in-the-sky/website-lead-brief-generator`
- listing could not be made public while `ACTORS_PUBLIC_DEVELOPER` was disabled

The support request asked Apify to enable Creator Plan or developer Actor publishing for the account.

## Email Sent

```text
Subject: Request to enable Creator Plan / Developer Actor publishing

Hi Apify team,

I would like to publish and monetize my own Actor on Apify Store, but my account currently does not have the developer public publishing feature enabled.

My Apify username is: city-in-the-sky

Could you please enable Creator Plan or developer Actor publishing for my account?

The Actor I want to publish is:
Website Lead Brief Generator
https://github.com/nonggde/website-lead-brief-actor

Thank you.
```

## Next Check

After Apify replies or the feature flag changes:

1. Re-check `ACTORS_PUBLIC_DEVELOPER`.
2. Confirm pay-per-event pricing still exists.
3. Set the Actor public only if paid pricing is active.
4. Verify the public URL resolves.

