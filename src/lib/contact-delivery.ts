import nodemailer from 'nodemailer';
import { getStore } from '@netlify/blobs';
import { handleContactRequest } from './contact.ts';

export function deliverContact(request: Request) {
  return handleContactRequest({
    request,
    saveFailure: async (failure) => {
      await getStore('contact-failures').setJSON(
        `${failure.createdAt.slice(0, 10)}/${failure.id}`,
        failure,
      );
    },
    sendMail: async (email) => {
      const { EMAIL_USER: user, EMAIL_PASS: pass } = process.env;
      if (!user || !pass)
        throw Object.assign(new Error('Missing email configuration'), { code: 'ECONFIG' });
      const transporter = nodemailer.createTransport({
        host: 'smtp.office365.com',
        port: 587,
        secure: false,
        requireTLS: true,
        auth: { user, pass },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 20000,
      });
      const result = await transporter.sendMail({
        ...email,
        from: { name: 'Vivus Inmobiliaria', address: user },
        to: process.env.EMAIL_TO || 'crm@virtusway.com',
      });
      if (!result.accepted.length || result.rejected.length) {
        throw Object.assign(new Error('Email recipient rejected'), { code: 'ERECIPIENT' });
      }
    },
  });
}
