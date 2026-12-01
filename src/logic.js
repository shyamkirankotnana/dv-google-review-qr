export const REVIEW_BASE = 'https://search.google.com/local/writereview?placeid=';

const PLACE_ID_RE = /^[A-Za-z0-9_-]{20,}$/;
const PLACEID_PARAM_RE = /[?&#]placeid=([A-Za-z0-9_-]+)/i;
const SHORT_LINK_RE = /^(https?:\/\/)?(www\.)?g\.page\/r\/[A-Za-z0-9_-]+(\/review)?\/?(\?.*)?$/i;

export function reviewUrl(placeId) {
  return REVIEW_BASE + placeId;
}

export function waLink(text, url) {
  return 'https://wa.me/?text=' + encodeURIComponent(text + ' ' + url);
}

export function parseInput(raw) {
  const input = String(raw ?? '').trim();
  if (!input) {
    return { ok: false, error: 'Paste your Place ID or Google review link first.' };
  }

  const param = input.match(PLACEID_PARAM_RE);
  if (param && PLACE_ID_RE.test(param[1])) {
    return { ok: true, type: 'placeId', placeId: param[1], reviewUrl: reviewUrl(param[1]) };
  }

  if (SHORT_LINK_RE.test(input)) {
    const link = /^https?:\/\//i.test(input) ? input : 'https://' + input;
    return { ok: true, type: 'link', placeId: null, reviewUrl: link };
  }

  if (PLACE_ID_RE.test(input)) {
    return { ok: true, type: 'placeId', placeId: input, reviewUrl: reviewUrl(input) };
  }

  if (/maps\.app\.goo\.gl|google\.[a-z.]+\/maps|goo\.gl\/maps/i.test(input)) {
    return {
      ok: false,
      error: 'That looks like a map link, not a review link. Use the Place ID Finder below to get your Place ID.',
    };
  }

  return {
    ok: false,
    error: "Hmm, that doesn't look like a Place ID or review link. A Place ID usually starts with \"ChIJ\".",
  };
}

export const LANGS = ['en', 'hi', 'mr'];

export const POSTER_COPY = {
  en: {
    headline: 'Loved our service?',
    line: 'Scan to leave us a Google review',
    small: 'It takes 30 seconds. Thank you!',
  },
  hi: {
    headline: 'हमारी सेवा पसंद आई?',
    line: 'स्कैन करें और Google पर रिव्यू दें',
    small: 'सिर्फ़ 30 सेकंड लगेंगे। धन्यवाद!',
  },
  mr: {
    headline: 'आमची सेवा आवडली?',
    line: 'स्कॅन करा आणि Google वर रिव्ह्यू द्या',
    small: 'फक्त 30 सेकंद लागतील. धन्यवाद!',
  },
};

export function messageText(lang, businessName) {
  const name = String(businessName ?? '').trim();
  if (lang === 'hi') {
    const visit = name ? `${name} में आने के लिए` : 'हमारे यहाँ आने के लिए';
    return `नमस्ते! ${visit} धन्यवाद। अगर आपको हमारी सेवा पसंद आई हो, तो कृपया Google पर अपना सच्चा अनुभव लिखें। सिर्फ़ 30 सेकंड लगेंगे:`;
  }
  if (lang === 'mr') {
    const visit = name ? `${name} ला भेट दिल्याबद्दल` : 'आम्हाला भेट दिल्याबद्दल';
    return `नमस्कार! ${visit} धन्यवाद. कृपया Google वर तुमचा खरा अनुभव लिहा. फक्त 30 सेकंद लागतील:`;
  }
  const visit = name ? `visiting ${name}` : 'visiting us';
  return `Hi! Thank you for ${visit}. Could you share your honest feedback with a quick Google review? It takes just 30 seconds:`;
}

export function fullMessage(lang, businessName, link) {
  return messageText(lang, businessName) + ' ' + link;
}

export const TEMPLATES = {
  standee: { label: 'Counter standee', size: 'A5 portrait', mm: [148, 210] },
  poster: { label: 'Wall poster', size: 'A4 portrait', mm: [210, 297] },
  tent: { label: 'Table tent', size: 'A6 landscape, folds', mm: [148, 105], folded: true },
  sticker: { label: 'Sticker', size: '10 x 10 cm', mm: [100, 100] },
  status: { label: 'WhatsApp / Insta status', size: '1080 x 1920', px: [1080, 1920] },
};

export function pixelSize(templateKey, dpi = 300) {
  const t = TEMPLATES[templateKey];
  if (t.px) return t.px.slice();
  return t.mm.map((mm) => Math.round((mm / 25.4) * dpi));
}

export function runSelfTest() {
  const ID = 'ChIJN1t_tDeuEmsRUsoyG83frY4';
  const cases = [
    ['parseInput(bare Place ID) gives placeId', () => parseInput(ID).placeId === ID],
    [
      'parseInput(writereview URL) gives placeId',
      () => parseInput('https://search.google.com/local/writereview?placeid=' + ID).placeId === ID,
    ],
    [
      'reviewUrl(ID) builds the writereview link',
      () => reviewUrl(ID) === 'https://search.google.com/local/writereview?placeid=' + ID,
    ],
    [
      'parseInput(g.page short link) accepted as-is',
      () => {
        const r = parseInput('https://g.page/r/CabcDEF123/review');
        return r.ok && r.type === 'link' && r.reviewUrl === 'https://g.page/r/CabcDEF123/review';
      },
    ],
    [
      'parseInput("hello") rejected with friendly message',
      () => {
        const r = parseInput('hello');
        return !r.ok && typeof r.error === 'string' && r.error.length > 10;
      },
    ],
    ['waLink("Hi", "https://x.y")', () => waLink('Hi', 'https://x.y') === 'https://wa.me/?text=Hi%20https%3A%2F%2Fx.y'],
  ];

  const failures = [];
  for (const [name, fn] of cases) {
    let pass = false;
    try {
      pass = fn() === true;
    } catch {
      pass = false;
    }
    if (!pass) failures.push(name);
  }
  const passed = cases.length - failures.length;
  const summary =
    failures.length === 0
      ? `SELFTEST PASS ${passed}/${cases.length}`
      : `SELFTEST FAIL ${passed}/${cases.length}: ${failures.join('; ')}`;
  return { passed, total: cases.length, failures, summary };
}
