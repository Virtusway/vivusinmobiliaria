import type { APIRoute } from 'astro';
import { deliverContact } from '../../lib/contact-delivery';

export const prerender = false;
// Production requests must use the explicit rate-limited Netlify function.
// Disabling the SSR fallback prevents alternate paths from bypassing the platform rule.
export const POST: APIRoute = ({ request }) =>
  import.meta.env.DEV ? deliverContact(request) : new Response(null, { status: 404 });
