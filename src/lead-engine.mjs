import * as cheerio from "cheerio";

const SECRET_PATTERNS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/i,
  /\bsk-[a-z0-9_\-]{20,}\b/i,
  /\b(api[_-]?key|secret|token|password)\b\s*[:=]\s*["']?[a-z0-9_.\-]{16,}/i,
  /\beyJ[a-z0-9_\-]{20,}\.[a-z0-9_\-]{20,}\.[a-z0-9_\-]{10,}\b/i
];

const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_PATTERN = /(?:\+?\d[\d\s().-]{7,}\d)/g;
const DEFAULT_MODEL = "gpt-5.4-mini";

export function defaultInput() {
  return {
    startUrls: [{ url: "https://example.com" }],
    offerDescription: "We help B2B teams turn public website research into clear lead briefs and personalized outbound drafts.",
    targetBuyer: "founder or growth lead",
    tone: "concise",
    language: "English",
    maxPagesPerSite: 3,
    maxCharsPerSite: 14000,
    includeFollowUp: true
  };
}

function env(name, fallback = "") {
  return process.env[name] || fallback;
}

function normalizeApiBaseUrl(value) {
  const stripped = String(value || "")
    .trim()
    .replace(/\/$/, "")
    .replace(/\/chat\/completions$/, "");

  try {
    const parsed = new URL(stripped);
    if (parsed.pathname === "/" || parsed.pathname === "") {
      parsed.pathname = "/v1";
      return parsed.href.replace(/\/$/, "");
    }
  } catch {
    return stripped;
  }

  return stripped;
}

function isDryRun() {
  return String(env("DRY_RUN", "true")).toLowerCase() !== "false";
}

function compactWhitespace(text) {
  return String(text || "")
    .replace(/\u0000/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(text, maxChars) {
  const value = compactWhitespace(text);
  if (value.length <= maxChars) return value;
  return `${value.slice(0, maxChars)}\n\n[Truncated at ${maxChars} characters]`;
}

function containsSensitive(text) {
  return SECRET_PATTERNS.some((pattern) => pattern.test(text));
}

function scrubContactDetails(text) {
  return compactWhitespace(text)
    .replace(EMAIL_PATTERN, "[email redacted]")
    .replace(PHONE_PATTERN, "[phone redacted]");
}

function hostLooksPrivate(host) {
  const value = host.toLowerCase();
  return value === "localhost"
    || value === "127.0.0.1"
    || value === "::1"
    || value.endsWith(".local")
    || value.startsWith("10.")
    || value.startsWith("192.168.")
    || /^172\.(1[6-9]|2\d|3[0-1])\./.test(value)
    || /^169\.254\./.test(value);
}

function assertPublicUrl(value, label = "url") {
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${label} must be a valid URL.`);
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error(`${label} must use http or https.`);
  }
  if (parsed.username || parsed.password) {
    throw new Error(`${label} must not include usernames or passwords.`);
  }
  if (hostLooksPrivate(parsed.hostname)) {
    throw new Error(`${label} must be a public URL, not a local or private network address.`);
  }
  parsed.hash = "";
  return parsed;
}

function normalizeStartUrls(value) {
  const raw = Array.isArray(value) ? value : defaultInput().startUrls;
  const urls = raw
    .map((item) => typeof item === "string" ? item : item?.url)
    .filter(Boolean)
    .map((url, index) => assertPublicUrl(url, `startUrls[${index}]`).href);

  return [...new Set(urls)].slice(0, 25);
}

function normalizeInput(input = {}) {
  return {
    ...defaultInput(),
    ...input,
    startUrls: normalizeStartUrls(input.startUrls),
    offerDescription: truncate(input.offerDescription || defaultInput().offerDescription, 2000),
    targetBuyer: truncate(input.targetBuyer || defaultInput().targetBuyer, 200),
    tone: ["concise", "friendly", "direct", "consultative"].includes(input.tone) ? input.tone : "concise",
    language: ["English", "Spanish", "French", "German"].includes(input.language) ? input.language : "English",
    maxPagesPerSite: Math.min(Math.max(Number(input.maxPagesPerSite || 3), 1), 5),
    maxCharsPerSite: Math.min(Math.max(Number(input.maxCharsPerSite || 14000), 4000), 24000),
    includeFollowUp: input.includeFollowUp !== false
  };
}

function linkPriority(parsedUrl, anchorText = "") {
  const text = `${parsedUrl.pathname} ${anchorText}`.toLowerCase();
  const priorities = [
    [/\/($|\?)/, 0],
    [/(product|platform|solution|service|features)/, 1],
    [/(pricing|plans)/, 2],
    [/(customers|case-stud|reviews|testimonials)/, 3],
    [/(about|company|team)/, 4],
    [/(industries|use-cases|usecases)/, 5]
  ];
  const match = priorities.find(([pattern]) => pattern.test(text));
  return match ? match[1] : 20;
}

function shouldSkipUrl(parsedUrl) {
  const path = parsedUrl.pathname.toLowerCase();
  return /\.(pdf|zip|png|jpg|jpeg|webp|gif|svg|mp4|mov|mp3|css|js|xml)$/i.test(path)
    || path.includes("/login")
    || path.includes("/signin")
    || path.includes("/sign-in")
    || path.includes("/account")
    || path.includes("/admin")
    || path.includes("/cart")
    || path.includes("/checkout")
    || path.includes("/privacy")
    || path.includes("/terms");
}

function extractInternalLinks($, pageUrl) {
  const base = new URL(pageUrl);
  const links = [];
  $("a[href]").each((_, element) => {
    const href = $(element).attr("href");
    if (!href) return;
    let parsed;
    try {
      parsed = new URL(href, base);
    } catch {
      return;
    }
    if (parsed.origin !== base.origin) return;
    parsed.hash = "";
    if (shouldSkipUrl(parsed)) return;
    links.push({
      url: parsed.href,
      priority: linkPriority(parsed, $(element).text())
    });
  });

  return links
    .sort((a, b) => a.priority - b.priority || a.url.length - b.url.length)
    .map((item) => item.url);
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 18000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchPage(url, maxChars) {
  const response = await fetchWithTimeout(url, {
    headers: {
      "User-Agent": "website-lead-brief-actor/0.1 (+https://apify.com)"
    },
    redirect: "follow"
  });

  if (!response.ok) {
    throw new Error(`Could not fetch ${url}: HTTP ${response.status}`);
  }

  const contentType = response.headers.get("content-type") || "";
  const raw = await response.text();
  if (containsSensitive(raw)) {
    throw new Error(`Fetched content from ${url} appears to contain sensitive material. Refusing to process.`);
  }

  if (contentType.includes("text/html") || raw.includes("<html")) {
    const $ = cheerio.load(raw);
    const title = compactWhitespace($("title").first().text());
    const description = compactWhitespace($('meta[name="description"]').attr("content") || "");
    $("script, style, noscript, svg, form, input, textarea, select").remove();
    const headings = $("h1,h2,h3")
      .map((_, element) => compactWhitespace($(element).text()))
      .get()
      .filter(Boolean)
      .slice(0, 40);
    const body = scrubContactDetails($("body").text());
    const text = truncate([
      title ? `Title: ${title}` : "",
      description ? `Meta description: ${description}` : "",
      headings.length ? `Headings: ${headings.join(" | ")}` : "",
      body
    ].filter(Boolean).join("\n"), maxChars);

    return {
      url,
      title,
      description,
      headings,
      text,
      chars: text.length,
      links: extractInternalLinks($, url)
    };
  }

  const text = truncate(scrubContactDetails(raw), maxChars);
  return {
    url,
    title: "",
    description: "",
    headings: [],
    text,
    chars: text.length,
    links: []
  };
}

async function crawlPublicSite(startUrl, input, hooks = {}) {
  const queue = [assertPublicUrl(startUrl).href];
  const visited = new Set();
  const pages = [];
  const pageCharCap = Math.min(9000, input.maxCharsPerSite);

  while (queue.length && pages.length < input.maxPagesPerSite) {
    const url = queue.shift();
    if (visited.has(url)) continue;
    visited.add(url);
    hooks.onFetch?.({ url, pageIndex: pages.length + 1 });

    const page = await fetchPage(url, pageCharCap);
    pages.push(page);

    for (const link of page.links) {
      if (!visited.has(link) && !queue.includes(link) && queue.length < 25) {
        queue.push(link);
      }
    }
  }

  const sourceText = truncate(pages.map((page, index) => [
    `Source page ${index + 1}: ${page.url}`,
    page.text
  ].join("\n")).join("\n\n"), input.maxCharsPerSite);

  return {
    startUrl,
    pages,
    sourceText
  };
}

function buildPrompt({ input, site }) {
  return [
    "Create a lead brief and outbound draft from public website text.",
    "",
    "Rules:",
    "- Use only the supplied public website text. Clearly mark uncertainty.",
    "- Do not output scraped email addresses, phone numbers, personal data, private data, or contact details.",
    "- Do not invent customers, revenue, funding, compliance status, metrics, or technology claims.",
    "- Keep the outreach useful and specific without sounding spammy.",
    "- If the website content is thin, say so and lower confidence.",
    `- Write in ${input.language}.`,
    "",
    `Seller offer: ${input.offerDescription}`,
    `Target buyer: ${input.targetBuyer}`,
    `Tone: ${input.tone}`,
    `Include follow-up email: ${input.includeFollowUp ? "yes" : "no"}`,
    "",
    "Public website text:",
    site.sourceText,
    "",
    "Return strict JSON only, with this shape:",
    JSON.stringify({
      companyName: "string",
      whatTheyDo: "string",
      targetCustomer: "string",
      buyingSignals: ["string"],
      painPoints: ["string"],
      recommendedAngle: "string",
      confidence: "low|medium|high",
      subjectLines: ["string", "string", "string"],
      coldEmail: {
        subject: "string",
        body: "string"
      },
      linkedinMessage: "string",
      followUpEmail: {
        subject: "string",
        body: "string"
      },
      caveats: ["string"]
    }, null, 2)
  ].join("\n");
}

function fallbackCompanyName(site) {
  const first = site.pages[0];
  if (!first) return new URL(site.startUrl).hostname.replace(/^www\./, "");
  const title = first.title.split(/[|-]/)[0]?.trim();
  return title || new URL(site.startUrl).hostname.replace(/^www\./, "");
}

function dryRunLeadBrief({ input, site }) {
  const companyName = fallbackCompanyName(site);
  const first = site.pages[0];
  const shortDesc = first?.description || first?.headings?.[0] || "The website is public and fetchable, but the dry run did not call a model for semantic analysis.";

  return {
    companyName,
    whatTheyDo: shortDesc,
    targetCustomer: "Likely buyers are inferred only after enabling a model-backed run.",
    buyingSignals: [
      "Public website was reachable.",
      `Fetched ${site.pages.length} public page(s).`,
      "Dry-run mode confirms output format without spending model credits."
    ],
    painPoints: [
      "Replace dry-run output with model-backed analysis before sending outreach.",
      "Public website copy may not expose the full business context."
    ],
    recommendedAngle: `Position the offer around saving research time for ${input.targetBuyer}.`,
    confidence: "low",
    subjectLines: [
      `Quick idea for ${companyName}`,
      `Public site research for ${companyName}`,
      "A shorter way to prep outreach"
    ],
    coldEmail: {
      subject: `Quick idea for ${companyName}`,
      body: `Hi there,\n\nI reviewed the public pages for ${companyName} and noticed an opportunity to turn website research into a short lead brief before writing outbound.\n\n${input.offerDescription}\n\nWould it be useful if I sent a one-page example based only on public information?\n\nBest,\ncity in the sky`
    },
    linkedinMessage: `I looked at ${companyName}'s public site and had a concise idea around lead research and outbound prep. Open to a one-page example?`,
    followUpEmail: input.includeFollowUp
      ? {
          subject: `Re: quick idea for ${companyName}`,
          body: "Hi there,\n\nJust following up in case this is relevant. I can turn one public website into a concise lead brief and outreach draft so your team can judge fit before spending time on manual research.\n\nBest,\ncity in the sky"
        }
      : {
          subject: "",
          body: ""
        },
    caveats: [
      "This is dry-run output and did not call a model.",
      "No private pages, accounts, contact details, or customer data were processed."
    ]
  };
}

function extractJson(text) {
  const value = String(text || "").trim();
  const fenced = value.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : value;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Model did not return a JSON object.");
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

function normalizeModelBrief(brief, input) {
  return {
    companyName: compactWhitespace(brief.companyName),
    whatTheyDo: compactWhitespace(brief.whatTheyDo),
    targetCustomer: compactWhitespace(brief.targetCustomer),
    buyingSignals: Array.isArray(brief.buyingSignals) ? brief.buyingSignals.map(compactWhitespace).filter(Boolean).slice(0, 8) : [],
    painPoints: Array.isArray(brief.painPoints) ? brief.painPoints.map(compactWhitespace).filter(Boolean).slice(0, 8) : [],
    recommendedAngle: compactWhitespace(brief.recommendedAngle),
    confidence: ["low", "medium", "high"].includes(brief.confidence) ? brief.confidence : "medium",
    subjectLines: Array.isArray(brief.subjectLines) ? brief.subjectLines.map(compactWhitespace).filter(Boolean).slice(0, 5) : [],
    coldEmail: {
      subject: compactWhitespace(brief.coldEmail?.subject),
      body: scrubContactDetails(brief.coldEmail?.body || "")
    },
    linkedinMessage: scrubContactDetails(brief.linkedinMessage || ""),
    followUpEmail: input.includeFollowUp
      ? {
          subject: compactWhitespace(brief.followUpEmail?.subject),
          body: scrubContactDetails(brief.followUpEmail?.body || "")
        }
      : {
          subject: "",
          body: ""
        },
    caveats: Array.isArray(brief.caveats) ? brief.caveats.map(compactWhitespace).filter(Boolean).slice(0, 6) : []
  };
}

async function modelLeadBrief({ input, site }) {
  const baseUrl = normalizeApiBaseUrl(env("LLM_BASE_URL", env("UPSTREAM_BASE_URL", "https://xcode.best/v1")));
  const apiKey = env("LLM_API_KEY", env("UPSTREAM_API_KEY"));
  const model = env("LLM_MODEL", env("DEFAULT_MODEL", DEFAULT_MODEL));
  if (!apiKey) throw new Error("LLM_API_KEY is required when DRY_RUN=false.");

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "system",
          content: "You write evidence-based B2B lead briefs and concise outbound drafts from public website text."
        },
        {
          role: "user",
          content: buildPrompt({ input, site })
        }
      ],
      temperature: Number(env("LLM_TEMPERATURE", "0.25")),
      max_tokens: Number(env("MAX_OUTPUT_TOKENS", "1400"))
    })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`Model request failed: HTTP ${response.status} ${data.error?.message || data.error || ""}`.trim());
  }

  const content = data.choices?.[0]?.message?.content || "";
  return {
    brief: normalizeModelBrief(extractJson(content), input),
    model,
    usage: data.usage || null
  };
}

function sourcePagesForOutput(pages) {
  return pages.map((page) => ({
    url: page.url,
    title: page.title,
    description: page.description,
    chars: page.chars
  }));
}

async function processUrl(url, input, hooks = {}) {
  const site = await crawlPublicSite(url, input, hooks);
  const modelResult = isDryRun()
    ? { brief: dryRunLeadBrief({ input, site }), model: "dry-run", usage: null }
    : await modelLeadBrief({ input, site });

  return {
    status: "succeeded",
    url,
    normalizedUrl: assertPublicUrl(url).href,
    dryRun: isDryRun(),
    model: modelResult.model,
    usage: modelResult.usage,
    ...modelResult.brief,
    sourcePages: sourcePagesForOutput(site.pages),
    createdAt: new Date().toISOString()
  };
}

export async function createLeadRun(rawInput, hooks = {}) {
  const input = normalizeInput(rawInput);
  if (containsSensitive(input.offerDescription)) {
    throw new Error("offerDescription appears to contain sensitive material. Remove secrets before running.");
  }

  const records = [];
  for (const url of input.startUrls) {
    try {
      records.push(await processUrl(url, input, hooks));
    } catch (error) {
      records.push({
        status: "failed",
        url,
        error: error.message,
        dryRun: isDryRun(),
        createdAt: new Date().toISOString()
      });
    }
  }

  return {
    summary: {
      totalUrls: records.length,
      succeeded: records.filter((record) => record.status === "succeeded").length,
      failed: records.filter((record) => record.status === "failed").length,
      dryRun: isDryRun(),
      model: isDryRun() ? "dry-run" : env("LLM_MODEL", env("DEFAULT_MODEL", DEFAULT_MODEL))
    },
    input: {
      startUrls: input.startUrls,
      offerDescription: input.offerDescription,
      targetBuyer: input.targetBuyer,
      tone: input.tone,
      language: input.language,
      maxPagesPerSite: input.maxPagesPerSite,
      maxCharsPerSite: input.maxCharsPerSite,
      includeFollowUp: input.includeFollowUp
    },
    records,
    createdAt: new Date().toISOString()
  };
}

export function renderRunMarkdown(run) {
  const lines = [
    "# Website Lead Briefs",
    "",
    `Generated: ${run.createdAt}`,
    `Dry run: ${run.summary.dryRun}`,
    `Succeeded: ${run.summary.succeeded}/${run.summary.totalUrls}`,
    ""
  ];

  for (const record of run.records) {
    lines.push(`## ${record.status === "succeeded" ? record.companyName : record.url}`, "");
    if (record.status !== "succeeded") {
      lines.push(`Failed: ${record.error}`, "");
      continue;
    }
    lines.push(`URL: ${record.normalizedUrl}`);
    lines.push(`Confidence: ${record.confidence}`, "");
    lines.push("### What They Do", "", record.whatTheyDo || "Not enough public text.", "");
    lines.push("### Recommended Angle", "", record.recommendedAngle || "No angle generated.", "");
    lines.push("### Subject Lines", "");
    for (const subject of record.subjectLines || []) {
      lines.push(`- ${subject}`);
    }
    lines.push("", "### Cold Email", "", `Subject: ${record.coldEmail?.subject || ""}`, "", record.coldEmail?.body || "", "");
    if (record.followUpEmail?.body) {
      lines.push("### Follow Up", "", `Subject: ${record.followUpEmail.subject || ""}`, "", record.followUpEmail.body, "");
    }
    lines.push("### Caveats", "");
    for (const caveat of record.caveats || []) {
      lines.push(`- ${caveat}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}
