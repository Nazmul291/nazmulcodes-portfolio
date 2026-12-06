// Theme support form: field rules shared by the browser and the server, so both give the same messages.

export const SUPPORT_TOPICS = ['Setup', 'Bug report', 'Feature question', 'Other'] as const;
export type SupportTopic = (typeof SUPPORT_TOPICS)[number];

export const SUPPORT_FIELDS = [
  'name',
  'email',
  'storeUrl',
  'themeVersion',
  'topic',
  'message',
  'screenshotUrl',
] as const;
export type SupportField = (typeof SUPPORT_FIELDS)[number];

export type SupportValues = Record<SupportField, string>;
export type SupportErrors = Partial<Record<SupportField, string>>;

export const SUPPORT_LIMITS = {
  name: 100,
  email: 254,
  storeUrl: 200,
  themeVersion: 20,
  messageMin: 20,
  message: 5000,
  screenshotUrl: 500,
} as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VERSION_PATTERN = /^v?\d{1,3}(\.\d{1,3}){0,2}$/i;
const HOST_LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const TLD = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/;

export function readSupportValues(formData: FormData): SupportValues {
  const values = {} as SupportValues;
  for (const field of SUPPORT_FIELDS) {
    values[field] = String(formData.get(field) ?? '').trim();
  }
  return values;
}

/** Parses a web address typed with or without https://. Returns null when it isn't a public web address. */
function parseWebAddress(raw: string): URL | null {
  if (/\s/.test(raw)) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (url.username || url.password) return null;
  const labels = url.hostname.toLowerCase().split('.');
  if (labels.length < 2) return null;
  const tld = labels[labels.length - 1];
  if (!TLD.test(tld) || !labels.every((label) => HOST_LABEL.test(label))) return null;
  return url;
}

/** The store's address reduced to https://host, for example https://your-store.myshopify.com. */
export function normalizeStoreUrl(raw: string): string | null {
  const url = parseWebAddress(raw);
  return url ? `https://${url.hostname.toLowerCase()}` : null;
}

export function normalizeLink(raw: string): string | null {
  const url = parseWebAddress(raw);
  return url ? url.toString() : null;
}

export function validateSupportRequest(values: SupportValues): SupportErrors {
  const errors: SupportErrors = {};

  if (!values.name) errors.name = 'Enter your name.';
  else if (values.name.length > SUPPORT_LIMITS.name) errors.name = `Keep your name under ${SUPPORT_LIMITS.name} characters.`;

  if (!values.email) errors.email = 'Enter your email address.';
  else if (values.email.length > SUPPORT_LIMITS.email || !EMAIL_PATTERN.test(values.email)) {
    errors.email = 'Enter an email address like name@example.com.';
  }

  if (!values.storeUrl) errors.storeUrl = 'Enter your store address.';
  else if (values.storeUrl.length > SUPPORT_LIMITS.storeUrl || !normalizeStoreUrl(values.storeUrl)) {
    errors.storeUrl = 'Enter a store address like your-store.myshopify.com or www.yourstore.com.';
  }

  if (values.themeVersion) {
    if (values.themeVersion.length > SUPPORT_LIMITS.themeVersion || !VERSION_PATTERN.test(values.themeVersion)) {
      errors.themeVersion = 'Enter a version number like 1.0.0, or leave this empty.';
    }
  }

  if (!SUPPORT_TOPICS.includes(values.topic as SupportTopic)) errors.topic = 'Choose a topic.';

  if (!values.message) errors.message = 'Tell us what you need help with.';
  else if (values.message.length < SUPPORT_LIMITS.messageMin) {
    errors.message = `Add a little more detail (at least ${SUPPORT_LIMITS.messageMin} characters).`;
  } else if (values.message.length > SUPPORT_LIMITS.message) {
    errors.message = `Keep your message under ${SUPPORT_LIMITS.message} characters.`;
  }

  if (values.screenshotUrl) {
    if (values.screenshotUrl.length > SUPPORT_LIMITS.screenshotUrl || !normalizeLink(values.screenshotUrl)) {
      errors.screenshotUrl = 'Enter a full link, for example https://drive.google.com/…, or leave this empty.';
    }
  }

  return errors;
}
