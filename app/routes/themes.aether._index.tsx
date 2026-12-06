import { redirect } from '@remix-run/node';
import { AETHER_PATHS } from '~/data/aether';

// /themes/aether has no page of its own; send visitors to the docs.
export const loader = () => redirect(AETHER_PATHS.docs, 302);
