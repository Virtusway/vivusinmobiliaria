import type { Config } from '@netlify/functions';
import { deliverContact } from '../../src/lib/contact-delivery.ts';

export default (request: Request) => deliverContact(request);

export const config: Config = {
  path: ['/api/contact', '/api/contact/'],
  method: 'POST',
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
