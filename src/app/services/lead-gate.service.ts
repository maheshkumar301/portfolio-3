import { Injectable, signal } from '@angular/core';
import {
  LEAD_WEBHOOK_URL,
  RESUME_DOWNLOAD_NAME,
  RESUME_PDF_PATH,
  WEB3FORMS_ACCESS_KEY,
} from '../data/portfolio.data';

export interface LeadRecord {
  type: 'resume_download' | 'contact_inquiry';
  email: string;
  name?: string;
  company?: string;
  message?: string;
  timestamp: string;
}

const SESSION_UNLOCK_KEY = 'ms_resume_unlocked_email';
const LOCAL_LOG_KEY = 'ms_lead_log';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

@Injectable({ providedIn: 'root' })
export class LeadGateService {
  readonly modalOpen = signal(false);
  readonly unlockedEmail = signal<string | null>(this.readSessionEmail());

  openResumeModal(): void {
    this.modalOpen.set(true);
  }

  closeResumeModal(): void {
    this.modalOpen.set(false);
  }

  isValidEmail(email: string): boolean {
    return EMAIL_RE.test(email.trim());
  }

  async submitResumeRequest(input: {
    email: string;
    name?: string;
    company?: string;
    honeypot?: string;
  }): Promise<{ mode: 'remote' | 'local' }> {
    if (input.honeypot?.trim()) {
      throw new Error('Blocked automated submission.');
    }

    const email = input.email.trim();
    if (!this.isValidEmail(email)) {
      throw new Error('Please enter a valid email address.');
    }

    const mode = await this.dispatchLead({
      type: 'resume_download',
      email,
      name: input.name?.trim() || undefined,
      company: input.company?.trim() || undefined,
      timestamp: new Date().toISOString(),
    });

    this.unlockedEmail.set(email);
    try {
      sessionStorage.setItem(SESSION_UNLOCK_KEY, email);
    } catch {
      // Ignore storage restrictions
    }

    await this.triggerResumeDownload();
    return { mode };
  }

  async submitContactInquiry(input: {
    name: string;
    email: string;
    message: string;
    honeypot?: string;
  }): Promise<{ mode: 'remote' | 'local' }> {
    if (input.honeypot?.trim()) {
      throw new Error('Blocked automated submission.');
    }

    const name = input.name.trim();
    const email = input.email.trim();
    const message = input.message.trim();

    if (name.length < 2) {
      throw new Error('Please enter your name.');
    }
    if (!this.isValidEmail(email)) {
      throw new Error('Please enter a valid email address.');
    }
    if (message.length < 8) {
      throw new Error('Please write a brief message.');
    }

    const mode = await this.dispatchLead({
      type: 'contact_inquiry',
      name,
      email,
      message,
      timestamp: new Date().toISOString(),
    });

    return { mode };
  }

  async triggerResumeDownload(): Promise<void> {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    try {
      const res = await fetch(RESUME_PDF_PATH);
      if (!res.ok) throw new Error('Resume file unavailable');
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = RESUME_DOWNLOAD_NAME;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    } catch {
      const fallback = document.createElement('a');
      fallback.href = RESUME_PDF_PATH;
      fallback.download = RESUME_DOWNLOAD_NAME;
      document.body.appendChild(fallback);
      fallback.click();
      fallback.remove();
    }
  }

  private async dispatchLead(record: LeadRecord): Promise<'remote' | 'local'> {
    if (LEAD_WEBHOOK_URL) {
      const isAppsScript = LEAD_WEBHOOK_URL.includes('script.google.com');
      const res = await fetch(LEAD_WEBHOOK_URL, {
        method: 'POST',
        redirect: 'follow',
        headers: isAppsScript
          ? { 'Content-Type': 'text/plain;charset=utf-8' }
          : { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(record),
      });
      if (!res.ok) {
        throw new Error('Could not submit request. Please try again.');
      }
      try {
        const json = (await res.json()) as { ok?: boolean; error?: string };
        if (json.ok === false) {
          throw new Error(json.error || 'Submission rejected.');
        }
      } catch (err) {
        if (err instanceof Error && err.message !== 'Unexpected end of JSON input') {
          if (err.name !== 'SyntaxError') throw err;
        }
      }
      return 'remote';
    }

    if (WEB3FORMS_ACCESS_KEY) {
      const subject =
        record.type === 'resume_download'
          ? `Portfolio Resume Download: ${record.email}`
          : `Portfolio Inquiry from ${record.name || record.email}`;
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject,
          from_name: record.name || 'Portfolio Visitor',
          email: record.email,
          company: record.company || '',
          message:
            record.message ||
            `Resume downloaded by ${record.email}${record.company ? ` (${record.company})` : ''}.`,
        }),
      });
      const json = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !json.success) {
        throw new Error(json.message || 'Could not deliver request. Please try again.');
      }
      return 'remote';
    }

    try {
      const existing = JSON.parse(localStorage.getItem(LOCAL_LOG_KEY) || '[]') as LeadRecord[];
      existing.push(record);
      localStorage.setItem(LOCAL_LOG_KEY, JSON.stringify(existing.slice(-25)));
    } catch {
      // Ignore storage failures
    }
    return 'local';
  }

  private readSessionEmail(): string | null {
    try {
      return typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(SESSION_UNLOCK_KEY) : null;
    } catch {
      return null;
    }
  }
}
