import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ActionFunctionArgs, MetaFunction } from '@remix-run/node';
import { json } from '@remix-run/node';
import { Link, useFetcher, useOutletContext } from '@remix-run/react';
import {
  BookOpen,
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock,
  ListChecks,
  LoaderCircle,
  Mail,
  Send,
} from 'lucide-react';
import { Navbar } from '~/components/Navbar';
import { Footer } from '~/components/Footer';
import { AETHER, AETHER_PATHS, AETHER_THEME_KEY, AETHER_URLS } from '~/data/aether';
import { createSupportRequest, SupportRateLimitError } from '~/models/supportRequest.server';
import { inheritedMeta } from '~/utils/meta';
import {
  readSupportValues,
  SUPPORT_FIELDS,
  SUPPORT_LIMITS,
  SUPPORT_TOPICS,
  validateSupportRequest,
  type SupportErrors,
  type SupportField,
} from '~/utils/supportRequest';
import '~/styles/theme-docs.css';

const TITLE = 'Aether Shopify Theme Support | Nazmulcodes';
const DESCRIPTION = `Get help with the Aether Shopify theme from Nazmulcodes. Support is open 24/7, and we reply ${AETHER.responseTime}.`;

export const meta: MetaFunction = ({ matches }) => [
  ...inheritedMeta(matches),
  { title: TITLE },
  { name: 'description', content: DESCRIPTION },
  { tagName: 'link', rel: 'canonical', href: AETHER_URLS.support },
  { property: 'og:type', content: 'website' },
  { property: 'og:site_name', content: 'NazmulCodes' },
  { property: 'og:title', content: TITLE },
  { property: 'og:description', content: DESCRIPTION },
  { property: 'og:url', content: AETHER_URLS.support },
  { property: 'og:locale', content: 'en_US' },
  { name: 'twitter:card', content: 'summary' },
  { name: 'twitter:site', content: '@NHawlader79489' },
  { name: 'twitter:title', content: TITLE },
  { name: 'twitter:description', content: DESCRIPTION },
];

type ActionResult =
  | { ok: true; name: string; email: string; reference: string }
  | { ok: false; errors?: SupportErrors; formError?: string };

const SEND_FAILED = `We couldn't send your request. Please try again in a few minutes, or email us at ${AETHER.supportEmail}.`;

export const action = async ({ request }: ActionFunctionArgs) => {
  const formData = await request.formData();
  const values = readSupportValues(formData);

  // Bots fill the hidden field. Pretend it worked and store nothing.
  if (String(formData.get('website') ?? '')) {
    return json<ActionResult>({ ok: true, name: values.name, email: values.email, reference: 'received' });
  }

  const errors = validateSupportRequest(values);
  if (Object.keys(errors).length) return json<ActionResult>({ ok: false, errors }, { status: 400 });

  try {
    const { id } = await createSupportRequest(AETHER_THEME_KEY, values);
    return json<ActionResult>({ ok: true, name: values.name, email: values.email, reference: id.slice(-8).toUpperCase() });
  } catch (error) {
    if (error instanceof SupportRateLimitError) {
      return json<ActionResult>(
        {
          ok: false,
          formError: `You've sent several requests in the last hour. We'll answer the ones we have. For anything urgent, email us at ${AETHER.supportEmail}.`,
        },
        { status: 429 },
      );
    }
    console.error('[aether-support] could not save request', error);
    return json<ActionResult>({ ok: false, formError: SEND_FAILED }, { status: 500 });
  }
};

const FIELD_IDS: Record<SupportField, string> = {
  name: 'support-name',
  email: 'support-email',
  storeUrl: 'support-store',
  themeVersion: 'support-version',
  topic: 'support-topic',
  message: 'support-message',
  screenshotUrl: 'support-screenshot',
};

function FieldError({ field, errors }: { field: SupportField; errors: SupportErrors }) {
  if (!errors[field]) return null;
  return (
    <p id={`${FIELD_IDS[field]}-error`} className="doc-field-error">
      <CircleAlert size={15} aria-hidden="true" />
      <span>{errors[field]}</span>
    </p>
  );
}

function describedBy(field: SupportField, errors: SupportErrors, hint = false) {
  const ids = [hint ? `${FIELD_IDS[field]}-hint` : '', errors[field] ? `${FIELD_IDS[field]}-error` : ''].filter(Boolean);
  return ids.length ? ids.join(' ') : undefined;
}

function SupportForm() {
  const fetcher = useFetcher<ActionResult>();
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const [clientErrors, setClientErrors] = useState<SupportErrors | null>(null);
  const [submittedOnce, setSubmittedOnce] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const isSubmitting = fetcher.state !== 'idle';
  const result = fetcher.data;

  const serverErrors = result && !result.ok ? result.errors ?? {} : {};
  const errors: SupportErrors = clientErrors ?? serverErrors;
  const formError = !isSubmitting && result && !result.ok ? result.formError : undefined;
  const succeeded = !isSubmitting && result?.ok && !dismissed;

  const focusFirstError = (found: SupportErrors) => {
    const first = SUPPORT_FIELDS.find((field) => found[field]);
    if (first) document.getElementById(FIELD_IDS[first])?.focus();
  };

  // Server-side errors (for example if browser checks were skipped) move focus the same way.
  useEffect(() => {
    if (result && !result.ok && result.errors) focusFirstError(result.errors);
    if (result?.ok) successRef.current?.focus();
  }, [result]);

  const validateForm = () => {
    if (!formRef.current) return {};
    return validateSupportRequest(readSupportValues(new FormData(formRef.current)));
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    setSubmittedOnce(true);
    const found = validateForm();
    setClientErrors(found);
    if (Object.keys(found).length) {
      event.preventDefault();
      focusFirstError(found);
      return;
    }
    setDismissed(false);
    setClientErrors(null);
  };

  // After the first attempt, re-check as the visitor fixes fields.
  const onFieldChange = () => {
    if (submittedOnce) setClientErrors(validateForm());
  };

  if (succeeded && result?.ok) {
    return (
      <div ref={successRef} tabIndex={-1} className="doc-form-success" role="status">
        <CircleCheck size={22} aria-hidden="true" />
        <div>
          <p className="doc-form-success-title">Thanks, {result.name}. We have your request.</p>
          <p>
            We'll reply to <strong>{result.email}</strong> {AETHER.responseTime}. If you think of anything else, send a
            new request or email {AETHER.supportEmail}.
          </p>
          {result.reference !== 'received' && (
            <p className="doc-note">
              Your reference: <strong>{result.reference}</strong>
            </p>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setDismissed(true);
              setSubmittedOnce(false);
              setClientErrors(null);
              formRef.current?.reset();
            }}
          >
            Send another request
          </button>
        </div>
      </div>
    );
  }

  const errorCount = Object.keys(errors).length;

  return (
    <fetcher.Form ref={formRef} method="post" noValidate onSubmit={onSubmit} onChange={onFieldChange} className="doc-form">
      {errorCount > 0 && submittedOnce && (
        <p className="doc-form-alert" role="alert">
          <CircleX size={18} aria-hidden="true" />
          <span>
            {errorCount === 1 ? 'One field needs' : `${errorCount} fields need`} your attention before you can send.
          </span>
        </p>
      )}
      {formError && (
        <p className="doc-form-alert" role="alert">
          <CircleX size={18} aria-hidden="true" />
          <span>{formError}</span>
        </p>
      )}

      <div className="doc-form-grid">
        <div className="doc-field">
          <label htmlFor={FIELD_IDS.name}>Name</label>
          <input
            id={FIELD_IDS.name}
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={SUPPORT_LIMITS.name}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describedBy('name', errors)}
          />
          <FieldError field="name" errors={errors} />
        </div>

        <div className="doc-field">
          <label htmlFor={FIELD_IDS.email}>Email</label>
          <input
            id={FIELD_IDS.email}
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={SUPPORT_LIMITS.email}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={describedBy('email', errors, true)}
          />
          <p id={`${FIELD_IDS.email}-hint`} className="doc-hint">
            We'll send our reply here.
          </p>
          <FieldError field="email" errors={errors} />
        </div>

        <div className="doc-field">
          <label htmlFor={FIELD_IDS.storeUrl}>Store address</label>
          <input
            id={FIELD_IDS.storeUrl}
            name="storeUrl"
            type="text"
            inputMode="url"
            autoComplete="url"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={SUPPORT_LIMITS.storeUrl}
            placeholder="your-store.myshopify.com"
            aria-invalid={errors.storeUrl ? true : undefined}
            aria-describedby={describedBy('storeUrl', errors, true)}
          />
          <p id={`${FIELD_IDS.storeUrl}-hint`} className="doc-hint">
            Your .myshopify.com address or your own domain.
          </p>
          <FieldError field="storeUrl" errors={errors} />
        </div>

        <div className="doc-field">
          <label htmlFor={FIELD_IDS.themeVersion}>
            Theme version <span className="doc-optional">(optional)</span>
          </label>
          <input
            id={FIELD_IDS.themeVersion}
            name="themeVersion"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            maxLength={SUPPORT_LIMITS.themeVersion}
            placeholder={AETHER.version}
            aria-invalid={errors.themeVersion ? true : undefined}
            aria-describedby={describedBy('themeVersion', errors, true)}
          />
          <p id={`${FIELD_IDS.themeVersion}-hint`} className="doc-hint">
            In the theme editor, see Theme settings &gt; Theme info.
          </p>
          <FieldError field="themeVersion" errors={errors} />
        </div>

        <div className="doc-field doc-field-wide">
          <label htmlFor={FIELD_IDS.topic}>Topic</label>
          <select
            id={FIELD_IDS.topic}
            name="topic"
            required
            defaultValue=""
            aria-invalid={errors.topic ? true : undefined}
            aria-describedby={describedBy('topic', errors)}
          >
            <option value="" disabled>
              Choose a topic
            </option>
            {SUPPORT_TOPICS.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>
          <FieldError field="topic" errors={errors} />
        </div>

        <div className="doc-field doc-field-wide">
          <label htmlFor={FIELD_IDS.message}>Message</label>
          <textarea
            id={FIELD_IDS.message}
            name="message"
            rows={7}
            required
            minLength={SUPPORT_LIMITS.messageMin}
            maxLength={SUPPORT_LIMITS.message}
            aria-invalid={errors.message ? true : undefined}
            aria-describedby={describedBy('message', errors, true)}
          />
          <p id={`${FIELD_IDS.message}-hint`} className="doc-hint">
            Tell us what you expected, what happened instead, and the page where it happens.
          </p>
          <FieldError field="message" errors={errors} />
        </div>

        <div className="doc-field doc-field-wide">
          <label htmlFor={FIELD_IDS.screenshotUrl}>
            Screenshot link <span className="doc-optional">(optional)</span>
          </label>
          <input
            id={FIELD_IDS.screenshotUrl}
            name="screenshotUrl"
            type="text"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={SUPPORT_LIMITS.screenshotUrl}
            placeholder="https://"
            aria-invalid={errors.screenshotUrl ? true : undefined}
            aria-describedby={describedBy('screenshotUrl', errors, true)}
          />
          <p id={`${FIELD_IDS.screenshotUrl}-hint`} className="doc-hint">
            A link to an image or video, for example from Google Drive or Dropbox. Make sure anyone with the link can view
            it.
          </p>
          <FieldError field="screenshotUrl" errors={errors} />
        </div>
      </div>

      <div className="doc-honeypot" aria-hidden="true">
        <label htmlFor="support-website">Leave this field empty</label>
        <input id="support-website" type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="doc-form-footer">
        <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
              <span>Sending…</span>
            </>
          ) : (
            <>
              <Send size={17} aria-hidden="true" />
              <span>Send request</span>
            </>
          )}
        </button>
        <p className="doc-note">
          We use your details only to answer this request. See the{' '}
          <Link to="/privacy" className="text-emerald">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </fetcher.Form>
  );
}

export default function AetherSupportPage() {
  const { theme, toggleTheme } = useOutletContext<{ theme: 'dark' | 'light'; toggleTheme: () => void }>();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar theme={theme} toggleTheme={toggleTheme} />

      <main className="doc-page" style={{ flex: 1, paddingBottom: '5rem' }}>
        <div className="site-container">
          <header className="doc-hero">
            <div className="section-badge">Shopify theme support</div>
            <h1>
              <span className="text-gradient">{AETHER.name}</span> support
            </h1>
            <p className="doc-lead">
              Aether is made and supported by {AETHER.author}. If something in the theme isn't working, or you're not sure
              how to set it up, we're here to help.
            </p>
            <ul className="doc-meta" aria-label="Support details">
              <li>
                <Clock size={14} aria-hidden="true" /> Open <strong>24/7</strong>
              </li>
              <li>
                Replies <strong>{AETHER.responseTime}</strong>
              </li>
            </ul>
            <div className="doc-actions">
              <a href="#request" className="btn btn-primary">
                <Send size={17} aria-hidden="true" />
                <span>Send a request</span>
              </a>
              <Link to={AETHER_PATHS.docs} className="btn btn-secondary">
                <BookOpen size={17} aria-hidden="true" />
                <span>Read the documentation</span>
              </Link>
            </div>
          </header>

          <section className="doc-section" aria-labelledby="coverage-title">
            <h2 id="coverage-title">What support covers</h2>
            <div className="doc-coverage">
              <div className="glass-card doc-card">
                <h3>
                  <CircleCheck size={18} aria-hidden="true" className="doc-icon-yes" />
                  We can help with
                </h3>
                <ul>
                  <li>Setting up the theme</li>
                  <li>Theme settings</li>
                  <li>Bugs in the theme</li>
                  <li>Questions about Aether's features</li>
                </ul>
              </div>
              <div className="glass-card doc-card">
                <h3>
                  <CircleX size={18} aria-hidden="true" className="doc-icon-no" />
                  Not covered
                </h3>
                <ul>
                  <li>Custom code changes</li>
                  <li>Problems with third-party apps</li>
                  <li>Store design work</li>
                </ul>
              </div>
            </div>
          </section>

          <section className="doc-section" aria-labelledby="checklist-title">
            <h2 id="checklist-title">Before you contact us</h2>
            <p className="doc-section-intro">These steps often solve the problem, or help us solve it faster.</p>
            <ol className="doc-checklist">
              <li>
                <ListChecks size={18} aria-hidden="true" />
                <span>
                  <strong>Check the docs.</strong> The <Link to={AETHER_PATHS.docs}>Aether documentation</Link> covers
                  every setting, and has a{' '}
                  <Link to={`${AETHER_PATHS.docs}#troubleshooting`}>troubleshooting section</Link>.
                </span>
              </li>
              <li>
                <ListChecks size={18} aria-hidden="true" />
                <span>
                  <strong>Try the theme without apps.</strong> Duplicate the theme, remove app blocks in the copy and
                  preview it. If the problem goes away, an app is likely the cause.
                </span>
              </li>
              <li>
                <ListChecks size={18} aria-hidden="true" />
                <span>
                  <strong>Include the details.</strong> Tell us your store address and the page where the problem
                  happens.
                </span>
              </li>
            </ol>
          </section>

          <section id="request" className="doc-section" aria-labelledby="request-title">
            <h2 id="request-title">Send a support request</h2>
            <div className="doc-request">
              <div className="glass-card doc-form-card">
                <SupportForm />
              </div>

              <aside className="doc-contact" aria-labelledby="contact-title">
                <h3 id="contact-title">Other ways to reach us</h3>
                <dl>
                  <div>
                    <dt>
                      <Mail size={16} aria-hidden="true" /> Email
                    </dt>
                    <dd>
                      <a href={`mailto:${AETHER.supportEmail}?subject=${encodeURIComponent('Aether support')}`}>
                        {AETHER.supportEmail}
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt>
                      <Clock size={16} aria-hidden="true" /> Hours
                    </dt>
                    <dd>Open {AETHER.supportHours}, in every time zone.</dd>
                  </div>
                  <div>
                    <dt>
                      <Send size={16} aria-hidden="true" /> Response time
                    </dt>
                    <dd>We reply {AETHER.responseTime}.</dd>
                  </div>
                </dl>
              </aside>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
