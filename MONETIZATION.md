# Monetization Notes

Maker: `city in the sky`

## Product Positioning

Name:

```text
Website Lead Brief + Outreach Generator
```

Short pitch:

```text
Turn public company websites into lead briefs, buying angles, subject lines, and cold email drafts.
```

Primary buyer:

- small B2B agencies;
- cold email operators;
- SDR teams;
- founders doing manual sales;
- AI automation freelancers.

## Pricing

Start conservative until real model cost and conversion are known.

Apify Store:

- USD 0.05 per successful lead brief for the first listing test;
- raise toward USD 0.10-0.20 if output quality is strong;
- charge only after one website succeeds.

Recommended Apify event:

```text
apify-default-dataset-item
```

Use the synthetic default dataset item event first because this Actor writes one dataset item per successful website. The custom `lead-brief-generated` event is available in code only for later manual PPE setups.

Manual starter offer:

- USD 9 for 10 lead briefs;
- USD 19 for 25 lead briefs;
- USD 49 for 25 lead briefs plus a cleaned outbound sequence.

Crypto-first order terms:

- USDT or USDC preferred;
- PayPal available as backup;
- buyer provides only public website URLs and public offer context.

## Distribution

Low-friction first channels:

- Apify Actor Store listing;
- GitHub README with sample output;
- X demo post from the public account;
- direct replies to relevant founder/agency posts;
- domestic service post adapted into English sample delivery, if needed.

## Why This Is Better Than Raw API Resale

- Customers pay for a finished workflow, not tokens.
- The output saves manual research time.
- Costs can be capped by page and character limits.
- It can run as an Apify dataset workflow that buyers already understand.

## What Not To Accept

- requests to scrape personal emails, phone numbers, accounts, verification codes, or private pages;
- guaranteed lead quality or guaranteed sales claims;
- spam campaign sending;
- KYC, banking, wallet, rebate, captcha, or account work;
- unclear jobs that require hidden data or identity abuse.
