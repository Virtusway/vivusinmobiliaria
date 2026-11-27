import type { Config } from '@netlify/functions';
import { getStore } from '@netlify/blobs';

export default async () => {
  const store = getStore('contact-failures');
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  for await (const { blobs } of store.list({ paginate: true })) {
    for (const { key } of blobs) {
      if (key.slice(0, 10) < cutoff) await store.delete(key);
    }
  }
  return new Response(null, { status: 204 });
};

export const config: Config = { schedule: '0 3 * * *' };
