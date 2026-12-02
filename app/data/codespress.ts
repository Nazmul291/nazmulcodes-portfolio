// Flip to true once the theme is approved on WordPress.org: enables the download button and support forum link.
export const CODESPRESS_WPORG_LIVE = false;

export const CODESPRESS_URLS = {
  page: 'https://www.nazmulcodes.org/codespress/',
  wporgTheme: 'https://wordpress.org/themes/codespress/',
  wporgSupport: 'https://wordpress.org/support/theme/codespress/',
};

export const CODESPRESS_SCREENSHOT = {
  src: '/assets/codespress/codespress-screenshot-1200.webp',
  srcSet:
    '/assets/codespress/codespress-screenshot-800.webp 800w, /assets/codespress/codespress-screenshot-1200.webp 1200w',
  og: 'https://www.nazmulcodes.org/assets/codespress/codespress-og.jpg',
  width: 1200,
  height: 900,
};

export const CODESPRESS_META = [
  { label: 'Version', value: '1.0.0' },
  { label: 'Requires WordPress', value: '7.1 or later' },
  { label: 'Requires PHP', value: '7.4 or later' },
  { label: 'License', value: 'GPLv2 or later' },
];

export const CODESPRESS_FEATURES = [
  {
    icon: 'layout',
    title: 'Full Site Editing block theme',
    text: 'Every template, the header and the footer are editable in the Site Editor with blocks.',
  },
  {
    icon: 'blocks',
    title: '22 block patterns',
    text: 'Hero, features, social proof, pricing, call to action and content sections, plus four full-page starter layouts.',
  },
  {
    icon: 'palette',
    title: 'Palette-aware colors and icons',
    text: 'All gradients, shadows and icon colors follow the color palette, so changing the accent color in Styles updates the whole site.',
  },
  {
    icon: 'moon',
    title: 'Dark and Light styles',
    text: 'A dark-first design with a Light style variation and fluid typography.',
  },
  {
    icon: 'zap',
    title: 'Lightweight by default',
    text: 'No external requests and no jQuery. Inter and JetBrains Mono are bundled with the theme.',
  },
  {
    icon: 'accessibility',
    title: 'Accessibility checked',
    text: 'Checked with axe-core against WCAG 2.1 AA, with no violations found.',
  },
  {
    icon: 'languages',
    title: 'RTL and translation ready',
    text: 'Right-to-left languages are supported, and all strings use the "codespress" text domain.',
  },
  {
    icon: 'sparkles',
    title: 'Icons with the Icon block',
    text: 'Icons use the WordPress Icon block, with a CodesPress icon collection: sparkles, bolt, code and plug.',
  },
] as const;

export const CODESPRESS_TEMPLATES = [
  'Front page',
  'Blog index',
  'Archive',
  'Search',
  'Single post',
  'Page',
  '404',
  'Page without title',
  'Blank canvas',
];

export const CODESPRESS_PATTERNS: { category: string; patterns: string[] }[] = [
  {
    category: 'Hero',
    patterns: ['Centered with product screenshot', 'Split text and screenshot', 'AI prompt box'],
  },
  {
    category: 'Features',
    patterns: ['Features grid with icons', 'Features with screenshots', 'How it works', 'AI chat demo', 'Integrations'],
  },
  {
    category: 'Social proof',
    patterns: ['Logo cloud', 'Testimonials grid', 'Stats'],
  },
  {
    category: 'Pricing',
    patterns: ['Three-plan pricing table', 'Plan comparison table'],
  },
  {
    category: 'Call to action',
    patterns: ['Gradient banner', 'Card'],
  },
  {
    category: 'Content',
    patterns: ['FAQ', 'Changelog', 'Latest posts'],
  },
  {
    category: 'Pages (full-page starter layouts)',
    patterns: ['Home', 'Pricing', 'Product', 'Changelog'],
  },
];

export const CODESPRESS_BLOCK_STYLES = [
  { name: 'Glow', block: 'Button' },
  { name: 'Card', block: 'Group' },
  { name: 'Glass', block: 'Group' },
  { name: 'Badge', block: 'Paragraph' },
  { name: 'Checklist', block: 'List' },
  { name: 'Terminal', block: 'Code' },
  { name: 'Gradient', block: 'Heading' },
  { name: 'Frame', block: 'Image' },
];

export const CODESPRESS_PRO_FEATURES = [
  'More full-page layouts and section patterns',
  'A monthly and yearly pricing toggle',
  'Extra style variations',
  'One-click starter site import',
  'Priority support',
];

export const CODESPRESS_FAQ = [
  {
    question: 'Does CodesPress support dark and light designs?',
    answer:
      'Yes. CodesPress is dark by default and includes a Light style variation. Switch between them in Appearance > Editor > Styles.',
  },
  {
    question: 'Is CodesPress translation ready?',
    answer:
      'Yes. All strings use the "codespress" text domain, and right-to-left (RTL) languages are supported.',
  },
  {
    question: 'What are the requirements?',
    answer: 'WordPress 7.1 or later and PHP 7.4 or later.',
  },
  {
    question: 'Is it really free?',
    answer:
      'Yes. CodesPress is fully functional and free, licensed GPLv2 or later. CodesPress Pro will be an optional add-on; the free theme does not depend on it.',
  },
  {
    question: 'Are the testimonials and company names in the demo real?',
    answer:
      'No. The testimonials, company names and numbers in the theme demo are placeholder content. Replace them with your own before you publish.',
  },
  {
    question: 'Does the theme load anything from external servers?',
    answer: 'No. CodesPress makes no external requests, and the Inter and JetBrains Mono fonts are bundled with the theme.',
  },
];
