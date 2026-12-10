'use client';

import type { TurnstileInstance } from '@marsidev/react-turnstile';
import { type FormEvent, useRef, useState } from 'react';
import { clientEnv } from '@/env/clientEnv';
import { formatTermDate } from '@/lib/subscriptionTerm';
import TurnstileWidget from './TurnstileWidget';

type Product = {
  _id: string;
  name: string | null;
  description: string | null;
  stripeMode: 'payment' | 'subscription' | null;
  spotsRemaining: number | null;
  termLabel?: string | null;
  termEndDate: string | null;
};

/** e.g. " — Spring 2027, monthly through May 15, 2027" */
function describeOptionTerm(p: Product): string {
  const term = p.termLabel?.trim();
  const billing =
    p.stripeMode === 'subscription' && p.termEndDate
      ? `monthly through ${formatTermDate(p.termEndDate)}`
      : undefined;
  const parts = [term, billing].filter(Boolean);
  return parts.length > 0 ? ` — ${parts.join(', ')}` : '';
}

type Props = {
  products: Product[];
  submitButtonLabel?: string;
  preselectedProductId?: string;
};

type FormState = {
  studentFirstName: string;
  studentLastName: string;
  studentEmail: string;
  studentPhone: string;
  studentAge: string;
  parentFirstName: string;
  parentLastName: string;
  parentEmail: string;
  parentPhone: string;
  productId: string;
};

export default function RegistrationForm({
  products,
  submitButtonLabel = 'Continue to Payment',
  preselectedProductId,
}: Props) {
  const [form, setForm] = useState<FormState>({
    studentFirstName: '',
    studentLastName: '',
    studentEmail: '',
    studentPhone: '',
    studentAge: '',
    parentFirstName: '',
    parentLastName: '',
    parentEmail: '',
    parentPhone: '',
    productId: preselectedProductId ?? '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const turnstileRef = useRef<TurnstileInstance>(null);
  const turnstileEnabled = Boolean(clientEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY);

  // Tokens are single-use, so get a fresh one after every attempt.
  function resetTurnstile() {
    setTurnstileToken(null);
    turnstileRef.current?.reset();
  }

  function set(field: keyof FormState) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: form.productId,
          student: {
            firstName: form.studentFirstName,
            lastName: form.studentLastName,
            email: form.studentEmail,
            phone: form.studentPhone,
            age: Number(form.studentAge),
          },
          parent: {
            firstName: form.parentFirstName,
            lastName: form.parentLastName,
            email: form.parentEmail,
            phone: form.parentPhone,
          },
          turnstileToken,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.url) {
        setError(data.error ?? 'Something went wrong. Please try again.');
        resetTurnstile();
        return;
      }

      window.location.href = data.url;
    } catch {
      setError('Something went wrong. Please try again.');
      resetTurnstile();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      {/* Program selection */}
      <section className="rounded-3xl border border-border bg-white p-6 shadow-sm">
        <h2 className="font-display mb-4 text-lg font-semibold text-navy">
          Program
        </h2>
        <div>
          <label
            htmlFor="productId"
            className="mb-1 block text-sm font-medium text-navy/80"
          >
            Select a program <span className="text-coral">*</span>
          </label>
          <select
            id="productId"
            value={form.productId}
            onChange={set('productId')}
            required
            className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky"
          >
            <option value="">— Choose a program —</option>
            {products.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name ?? 'Unnamed program'}
                {p.spotsRemaining !== null
                  ? ` (${p.spotsRemaining} spot${p.spotsRemaining === 1 ? '' : 's'} left)`
                  : ''}
                {describeOptionTerm(p)}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Student / camper info */}
      <section className="rounded-3xl border border-border bg-white p-6 shadow-sm">
        <h2 className="font-display mb-4 text-lg font-semibold text-navy">
          Student / Camper
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="First name"
            id="studentFirstName"
            value={form.studentFirstName}
            onChange={set('studentFirstName')}
            required
          />
          <Field
            label="Last name"
            id="studentLastName"
            value={form.studentLastName}
            onChange={set('studentLastName')}
            required
          />
          <Field
            label="Email"
            id="studentEmail"
            type="email"
            value={form.studentEmail}
            onChange={set('studentEmail')}
          />
          <Field
            label="Phone"
            id="studentPhone"
            type="tel"
            value={form.studentPhone}
            onChange={set('studentPhone')}
          />
          <Field
            label="Age"
            id="studentAge"
            type="number"
            min="1"
            max="100"
            value={form.studentAge}
            onChange={set('studentAge')}
            required
          />
        </div>
      </section>

      {/* Parent / guardian info */}
      <section className="rounded-3xl border border-border bg-white p-6 shadow-sm">
        <h2 className="font-display mb-4 text-lg font-semibold text-navy">
          Parent / Guardian
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            label="First name"
            id="parentFirstName"
            value={form.parentFirstName}
            onChange={set('parentFirstName')}
            required
          />
          <Field
            label="Last name"
            id="parentLastName"
            value={form.parentLastName}
            onChange={set('parentLastName')}
            required
          />
          <Field
            label="Email"
            id="parentEmail"
            type="email"
            value={form.parentEmail}
            onChange={set('parentEmail')}
            required
          />
          <Field
            label="Phone"
            id="parentPhone"
            type="tel"
            value={form.parentPhone}
            onChange={set('parentPhone')}
            required
          />
        </div>
      </section>

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <TurnstileWidget
        action="registration"
        onToken={setTurnstileToken}
        ref={turnstileRef}
      />

      <button
        type="submit"
        disabled={loading || (turnstileEnabled && !turnstileToken)}
        className="w-full rounded-full bg-gradient-to-r from-coral to-gold py-3 font-bold text-navy shadow-sm transition hover:from-coral-dark hover:to-gold-dark hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100"
      >
        {loading ? 'Redirecting to checkout…' : submitButtonLabel}
      </button>
    </form>
  );
}

type FieldProps = {
  label: string;
  id: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  type?: string;
  required?: boolean;
  min?: string;
  max?: string;
};

function Field({
  label,
  id,
  value,
  onChange,
  type = 'text',
  required,
  min,
  max,
}: FieldProps) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1 block text-sm font-medium text-navy/80"
      >
        {label} {required && <span className="text-coral">*</span>}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={onChange}
        required={required}
        min={min}
        max={max}
        className="w-full rounded-lg border border-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky"
      />
    </div>
  );
}
