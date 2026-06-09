# Publishing Checklist

## Local Readiness

- Run `npm install`.
- Run `npm run check`.
- Run `npm run local-demo`.
- Review `dist/local-demo/LEAD_BRIEFS.md`.
- Confirm no `.env`, API key, token, cookie, wallet secret, or raw private data exists in files.

## Apify Private Test

1. Push the Actor from this directory.
2. Keep `DRY_RUN=true`.
3. Run one test with `https://example.com`.
4. Run one test with a harmless public SaaS homepage.
5. Confirm one dataset item is created per URL.

## Model Test

1. Add model settings as Apify secrets only:

```text
DRY_RUN=false
LLM_BASE_URL=https://your-openai-compatible-provider/v1
LLM_API_KEY=secret
LLM_MODEL=chosen-model
MAX_OUTPUT_TOKENS=1400
```

2. Process 1-3 public URLs.
3. Check quality, hallucination risk, and token cost.
4. Keep `maxPagesPerSite` and `maxCharsPerSite` capped.

## Monetization Setup

- Preferred first setup: use Apify's synthetic pay-per-event for default dataset items:

```text
apify-default-dataset-item
```

This charges one event for each successful website result written with `Actor.pushData`.

- Optional custom setup: use one explicit pay-per-event event for each successful website:

```text
lead-brief-generated
```

- Enable `ENABLE_PPE_CHARGE=true` only if the custom event is configured. Do not enable both the synthetic dataset event and the custom event at the same time, or buyers may be charged twice.
- Start at USD 0.05 per event for the first public test.
- Increase only after sample outputs are strong.

## Store Listing Copy

Title:

```text
Website Lead Brief + Outreach Generator
```

Subtitle:

```text
Generate lead briefs, buying angles, subject lines, and cold email drafts from public websites.
```

Use cases:

- prospect research;
- agency lead prep;
- founder-led sales;
- CRM enrichment from public company pages;
- outbound message drafting.

Boundaries:

- no private pages;
- no contact scraping;
- no account login;
- no sending emails;
- no guaranteed sales claims.

## Public Launch Assets

- GitHub repository with English README.
- One dry-run screenshot.
- One model-backed sample with a harmless public website.
- X post with a short demo clip or screenshot.
- Crypto-first manual order note for direct buyers.
