// Aether Shopify theme: details shared by the docs page, the support page and the admin.

export const AETHER = {
  name: 'Aether',
  version: '1.0.0',
  author: 'Nazmulcodes',
  supportEmail: 'info@nazmulcodes.org',
  // Shown on the support page. Change here to update every mention.
  responseTime: 'within 24 hours',
  supportHours: '24 hours a day, 7 days a week, including weekends and public holidays',
} as const;

// These go into the theme's settings_schema.json. Once the theme ships they must not change.
export const AETHER_PATHS = {
  docs: '/themes/aether/docs',
  support: '/themes/aether/support',
} as const;

export const AETHER_URLS = {
  docs: `https://www.nazmulcodes.org${AETHER_PATHS.docs}`,
  support: `https://www.nazmulcodes.org${AETHER_PATHS.support}`,
} as const;

/** Value stored in support_requests.theme for this theme. */
export const AETHER_THEME_KEY = 'aether';
