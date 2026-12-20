import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Mail } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export function ContactPage() {
  const { settings } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSentMessage(null);
    try {
      setSubmitting(true);
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          mobile,
          subject: subject.trim() || 'General Inquiry',
          message,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not send message.');
      setSentMessage(
        String(
          json.message ||
            'Thank you for reaching out. Your message has been received and our team will review it shortly.'
        )
      );
      setName('');
      setEmail('');
      setMobile('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-medium tracking-[0.18em] text-[#95713B] uppercase">
            Get in Touch
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-[#241610]">
            Contact Us
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#513426]">
            Questions about custom gifting, freshness, or an existing order? Reach out to our
            team directly using the form or email address below.
          </p>

          <div className="mt-8 border-t border-[#E6DCCB] pt-6">
            <div className="flex items-center gap-3 text-sm text-[#241610]">
              <Mail className="h-4 w-4 text-[#B08A4E]" />
              <a
                href={`mailto:${settings.supportEmail}`}
                className="font-medium underline decoration-[#B08A4E] underline-offset-4"
              >
                {settings.supportEmail}
              </a>
            </div>
            <p className="mt-2 text-xs text-[#6D4735]">
              Typical response within 24 business hours.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-md border border-[#E6DCCB] bg-white p-6 sm:p-8 lg:col-span-7"
        >
          {sentMessage && (
            <div className="mb-5 flex items-start gap-2.5 rounded-md border border-[#15803D]/30 bg-[#F0FDF4] p-3.5 text-sm text-[#166534]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{sentMessage}</span>
            </div>
          )}

          {error && (
            <div className="mb-5 rounded-md border border-[#DC2626]/30 bg-[#FEF2F2] p-3.5 text-sm text-[#991B1B]">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <label className="block text-xs font-medium text-[#513426]">
              Full Name *
              <input
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E6DCCB] bg-[#FAF7F2] px-3.5 text-sm text-[#241610] focus:border-[#B08A4E] focus:outline-none"
              />
            </label>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-xs font-medium text-[#513426]">
                Email Address *
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E6DCCB] bg-[#FAF7F2] px-3.5 text-sm text-[#241610] focus:border-[#B08A4E] focus:outline-none"
                />
              </label>
              <label className="block text-xs font-medium text-[#513426]">
                Mobile Number (optional)
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E6DCCB] bg-[#FAF7F2] px-3.5 text-sm text-[#241610] focus:border-[#B08A4E] focus:outline-none"
                />
              </label>
            </div>
            <label className="block text-xs font-medium text-[#513426]">
              Subject *
              <input
                required
                type="text"
                maxLength={160}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Order inquiry, custom gifting, feedback..."
                className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#E6DCCB] bg-[#FAF7F2] px-3.5 text-sm text-[#241610] focus:border-[#B08A4E] focus:outline-none"
              />
            </label>
            <label className="block text-xs font-medium text-[#513426]">
              Message *
              <textarea
                required
                rows={5}
                minLength={10}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us how we can help..."
                className="mt-1.5 w-full rounded-md border border-[#E6DCCB] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#241610] focus:border-[#B08A4E] focus:outline-none"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 inline-flex min-h-[46px] items-center gap-2 rounded-md bg-[#241610] px-7 py-2.5 text-sm font-semibold text-[#FAF7F2] hover:bg-[#3A241A] disabled:opacity-60 cursor-pointer"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Send Message</span>
          </button>
        </form>
      </div>
    </div>
  );
}
