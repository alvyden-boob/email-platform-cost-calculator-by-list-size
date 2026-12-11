"use client";

// The contact form. The site's own Worker keeps the message in D1 and the
// status line says whether it was stored. Every word comes from ui-strings.

import { useState } from "react";
import type { UiStrings } from "../../lib/ui-strings";

type Field = "email" | "message";

export function ContactForm({ strings: t }: { strings: UiStrings }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [invalid, setInvalid] = useState<Field[]>([]);
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const missing: Field[] = [];
    if (!email.trim() || !email.includes("@")) missing.push("email");
    if (!message.trim()) missing.push("message");
    if (missing.length > 0) {
      setInvalid(missing);
      setStatus(t.contactInvalid);
      return;
    }
    setSending(true);
    setStatus(t.contactSending);
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), message: message.trim() }),
      });
      const detail = (await response.json().catch(() => null)) as { message?: string } | null;
      if (response.ok) {
        setName("");
        setEmail("");
        setMessage("");
        setInvalid([]);
        setStatus(t.contactOk);
      } else {
        setStatus(detail?.message || t.contactError);
      }
    } catch {
      setStatus(t.contactError);
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="contact-form" data-shipsite-contact onSubmit={onSubmit} noValidate>
      <h2 className="contact-form__title">{t.contactFormTitle}</h2>
      <div className="field">
        <label className="field-label" htmlFor="contact-name">{t.contactNameLabel}</label>
        <input id="contact-name" className="input" name="name" type="text" autoComplete="name" placeholder={t.contactNamePlaceholder} value={name} onChange={(event) => setName(event.target.value)} />
      </div>
      <div className="field">
        <label className="field-label" htmlFor="contact-email">{t.contactEmailLabel}</label>
        <input id="contact-email" className="input" name="email" type="email" autoComplete="email" placeholder={t.contactEmailPlaceholder} value={email} onChange={(event) => setEmail(event.target.value)} aria-invalid={invalid.includes("email") || undefined} />
      </div>
      <div className="field">
        <label className="field-label" htmlFor="contact-message">{t.contactMessageLabel}</label>
        <textarea id="contact-message" className="input" name="message" rows={6} placeholder={t.contactMessagePlaceholder} value={message} onChange={(event) => setMessage(event.target.value)} aria-invalid={invalid.includes("message") || undefined} />
      </div>
      <button className="btn btn--primary" type="submit" disabled={sending}>{t.contactSubmit}</button>
      <p className="status-line contact-form__status" data-shipsite-status role="status" aria-live="polite">{status}</p>
    </form>
  );
}
