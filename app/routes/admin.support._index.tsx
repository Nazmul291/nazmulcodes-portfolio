import type { ActionFunctionArgs, LoaderFunctionArgs } from '@remix-run/node';
import { Form, useLoaderData, useNavigation, useSearchParams } from '@remix-run/react';
import { CircleCheck, ExternalLink, Inbox, Mail, RotateCcw, Trash2 } from 'lucide-react';
import { requireAdmin } from '~/session.server';
import {
  deleteSupportRequest,
  listSupportRequests,
  setSupportRequestStatus,
  SUPPORT_STATUSES,
  type SupportStatus,
} from '~/models/supportRequest.server';

const FILTERS = ['open', 'closed', 'all'] as const;
type Filter = (typeof FILTERS)[number];

const parseFilter = (value: string | null): Filter => (FILTERS.includes(value as Filter) ? (value as Filter) : 'open');

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await requireAdmin(request);
  const filter = parseFilter(new URL(request.url).searchParams.get('status'));
  const { requests, counts } = await listSupportRequests(filter);
  return {
    filter,
    counts,
    requests: requests.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  await requireAdmin(request);
  const formData = await request.formData();
  const id = String(formData.get('id') ?? '');
  const intent = formData.get('intent');
  if (!id) return { ok: false };

  if (intent === 'status') {
    const status = String(formData.get('status')) as SupportStatus;
    if (SUPPORT_STATUSES.includes(status)) await setSupportRequestStatus(id, status);
  } else if (intent === 'delete') {
    await deleteSupportRequest(id);
  }
  return { ok: true };
};

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Dhaka',
});

export default function AdminSupportRequests() {
  const { filter, counts, requests } = useLoaderData<typeof loader>();
  const [, setSearchParams] = useSearchParams();
  const navigation = useNavigation();
  const busyId = navigation.state === 'submitting' ? String(navigation.formData?.get('id') ?? '') : '';

  const label = (value: Filter) =>
    value === 'open' ? `Open (${counts.open})` : value === 'closed' ? `Closed (${counts.closed})` : `All (${counts.open + counts.closed})`;

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Theme Support Requests</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: '0.25rem 0 0 0' }}>
            Sent from the Aether support page. Times are Dhaka time. Reply by email, then close the request.
          </p>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-toolbar-row">
          <div className="admin-segmented" role="group" aria-label="Filter by status">
            {FILTERS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => setSearchParams(value === 'open' ? {} : { status: value })}
              >
                {label(value)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {requests.length === 0 ? (
        <div className="admin-support-empty">
          <Inbox size={28} aria-hidden="true" />
          <p>{filter === 'open' ? 'No open requests.' : 'No requests here yet.'}</p>
        </div>
      ) : (
        <ul className="admin-support-list">
          {requests.map((r) => {
            const replySubject = encodeURIComponent(`Re: Aether support – ${r.topic}`);
            return (
              <li key={r.id} className={`admin-support-card${r.status === 'closed' ? ' is-closed' : ''}`}>
                <div className="admin-support-head">
                  <div>
                    <span className={`admin-badge ${r.status === 'open' ? 'admin-badge-draft' : 'admin-badge-published'}`}>
                      {r.status}
                    </span>{' '}
                    <span className="admin-support-topic">{r.topic}</span>
                    <span className="admin-support-theme">· {r.theme}</span>
                  </div>
                  <time dateTime={r.createdAt}>{dateFormat.format(new Date(r.createdAt))}</time>
                </div>

                <dl className="admin-support-meta">
                  <div>
                    <dt>From</dt>
                    <dd>
                      {r.name} &lt;<a href={`mailto:${r.email}?subject=${replySubject}`}>{r.email}</a>&gt;
                    </dd>
                  </div>
                  <div>
                    <dt>Store</dt>
                    <dd>
                      <a href={r.storeUrl} target="_blank" rel="noopener noreferrer nofollow">
                        {r.storeUrl.replace(/^https:\/\//, '')} <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt>Version</dt>
                    <dd>{r.themeVersion || '—'}</dd>
                  </div>
                  {r.screenshotUrl && (
                    <div>
                      <dt>Screenshot</dt>
                      <dd>
                        <a href={r.screenshotUrl} target="_blank" rel="noopener noreferrer nofollow">
                          Open link <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      </dd>
                    </div>
                  )}
                </dl>

                <p className="admin-support-message">{r.message}</p>

                <div className="admin-support-actions">
                  <a className="btn btn-primary btn-sm" href={`mailto:${r.email}?subject=${replySubject}`}>
                    <Mail size={15} aria-hidden="true" />
                    <span>Reply by email</span>
                  </a>
                  <Form method="post">
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="intent" value="status" />
                    <input type="hidden" name="status" value={r.status === 'open' ? 'closed' : 'open'} />
                    <button type="submit" className="btn btn-secondary btn-sm" disabled={busyId === r.id}>
                      {r.status === 'open' ? <CircleCheck size={15} aria-hidden="true" /> : <RotateCcw size={15} aria-hidden="true" />}
                      <span>{r.status === 'open' ? 'Close' : 'Reopen'}</span>
                    </button>
                  </Form>
                  <Form
                    method="post"
                    onSubmit={(event) => {
                      if (!window.confirm(`Delete this request from ${r.name}? This can't be undone.`)) event.preventDefault();
                    }}
                  >
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="intent" value="delete" />
                    <button type="submit" className="btn btn-secondary btn-sm admin-support-delete" disabled={busyId === r.id}>
                      <Trash2 size={15} aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </Form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
