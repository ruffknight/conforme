// Services that read or write on the visitor's device and are not needed to
// show the page. Matched against script addresses and inline snippets.
export const TRACKERS = [
  ["Google Analytics", /google-analytics\.com|googletagmanager\.com\/gtag\/js|gtag\(\s*['"]config['"]\s*,\s*['"](?:G|UA)-/i],
  ["Google Ads", /googleadservices\.com|googlesyndication\.com|doubleclick\.net|gtag\(\s*['"]config['"]\s*,\s*['"]AW-/i],
  ["Google Tag Manager", /googletagmanager\.com\/(?:gtm\.js|ns\.html)/i],
  ["Meta Pixel", /connect\.facebook\.net\/[^"']*\/fbevents\.js|fbq\(\s*['"]init/i],
  ["TikTok Pixel", /analytics\.tiktok\.com/i],
  ["LinkedIn Insight", /snap\.licdn\.com|_linkedin_partner_id/i],
  ["Hotjar", /static\.hotjar\.com|hjid\s*:/i],
  ["Microsoft Clarity", /clarity\.ms\/tag/i],
  ["Pinterest Tag", /s\.pinimg\.com\/ct/i],
  ["HubSpot", /js(?:-[a-z0-9]+)?\.hs-scripts\.com/i],
  ["Klaviyo", /static\.klaviyo\.com/i],
];

export const CONSENT_TOOLS = [
  ["Cookiebot", /consent\.cookiebot\.(?:com|eu)/i],
  ["OneTrust", /cdn\.cookielaw\.org|onetrust/i],
  ["iubenda", /iubenda\.com/i],
  ["Complianz", /complianz/i],
  ["CookieYes", /cookieyes|cookie-law-info/i],
  ["Usercentrics", /usercentrics/i],
  ["CookieScript", /cookie-script\.com/i],
  ["Didomi", /didomi/i],
  ["Axeptio", /axeptio/i],
  ["Klaro", /klaro(?:\.min)?\.js/i],
  ["Cookie Consent", /cookieconsent(?:\.umd|\.min)?\.js|cookieconsent/i],
  ["Shopify customer privacy", /consent-tracking-api|customerPrivacy/i],
  ["Google consent mode", /gtag\(\s*['"]consent['"]\s*,\s*['"]default['"]/i],
];

const TRACKING_COOKIES = /^(?:_ga|_gid|_gcl|_fbp|_fbc|_hj|_clck|_clsk|_ttp|_pin_|IDE$|hubspotutk)/;

export function scan(page) {
  const active = new Set();
  const held = new Set();
  for (const s of page.root.querySelectorAll("script")) {
    const type = (s.getAttribute("type") ?? "").toLowerCase();
    const runs = !type || /javascript|module/.test(type);
    const src = s.getAttribute("src") ?? "";
    const code = `${src}\n${s.rawText}`;
    for (const [name, re] of TRACKERS) {
      if (re.test(code)) (runs ? active : held).add(name);
      else if (re.test(s.getAttribute("data-src") ?? "")) held.add(name);
    }
  }
  const consent = CONSENT_TOOLS.filter(([, re]) => re.test(page.html)).map(([name]) => name);
  const cookies = page.setCookies.map((c) => c.split("=")[0].trim()).filter((n) => TRACKING_COOKIES.test(n));
  const embeds = new Set();
  for (const f of page.root.querySelectorAll("iframe[src]")) {
    const src = f.getAttribute("src");
    if (/youtube\.com\/embed/i.test(src)) embeds.add("YouTube");
    if (/google\.[a-z.]+\/maps|maps\.google\./i.test(src)) embeds.add("Google Maps");
    if (/player\.vimeo\.com/i.test(src) && !/[?&]dnt=1/.test(src)) embeds.add("Vimeo");
  }
  return { active, held, consent, cookies, embeds };
}
