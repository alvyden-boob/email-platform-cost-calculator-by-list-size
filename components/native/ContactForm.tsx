"use client";

// The contact page's form: the one way a visitor writes to the site. It posts
// to the site's own Worker, which stores the message in D1 and answers { ok };
// the status line (data-shipsite-status) reports stored / not stored either
// way. Every word it shows comes in as strings from the page.
import { useState, type FormEvent } from "react";

import type { UiStrings } from "@/lib/ui-strings";

type StatusKind = "idle" | "invalid" | "sending" | "ok" | "error";

export default function ContactForm({ strings: t }: { strings: UiStrings }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("general");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<{ kind: StatusKind; message: string }>({
    kind: "idle",
    message: "",
  });

  const busy = status.kind === "sending";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim() || !message.trim()) {
      setStatus({ kind: "invalid", message: t.contactInvalid });
      return;
    }
    setStatus({ kind: "sending", message: "" });
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          message: message.trim(),
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean };
      if (response.ok && data.ok !== false) {
        setStatus({ kind: "ok", message: t.contactOk });
      } else {
        setStatus({ kind: "error", message: t.contactError });
      }
    } catch {
      setStatus({ kind: "error", message: t.contactError });
    }
  }

  return (
    <form className="contact-form" data-shipsite-contact onSubmit={submit} noValidate>
      <div className="contact-grid">
        <div className="contact-field">
          <label className="contact-field__label" htmlFor="contact-name">
            {t.contactNameLabel}
          </label>
          <input
            id="contact-name"
            className="contact-input"
            name="name"
            autoComplete="name"
            placeholder={t.contactNamePlaceholder}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="contact-field">
          <label className="contact-field__label" htmlFor="contact-topic">
            {t.contactTopicLabel}
          </label>
          <select
            id="contact-topic"
            className="contact-select"
            name="topic"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
          >
            <option value="general">{t.contactTopicGeneral}</option>
            <option value="correction">{t.contactTopicCorrection}</option>
            <option value="billing">{t.contactTopicBilling}</option>
          </select>
        </div>
        <div className="contact-field contact-field--wide">
          <label className="contact-field__label" htmlFor="contact-email">
            {t.contactEmailLabel}
          </label>
          <input
            id="contact-email"
            className="contact-input"
            type="email"
            name="email"
            required
            autoComplete="email"
            placeholder={t.contactEmailPlaceholder}
            value={email}
            aria-invalid={
              status.kind === "invalid" && !email.trim() ? true : undefined
            }
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="contact-field contact-field--wide">
          <label className="contact-field__label" htmlFor="contact-message">
            {t.contactMessageLabel}
          </label>
          <textarea
            id="contact-message"
            className="contact-textarea"
            name="message"
            required
            rows={6}
            placeholder={t.contactMessagePlaceholder}
            value={message}
            aria-invalid={
              status.kind === "invalid" && !message.trim() ? true : undefined
            }
            onChange={(event) => setMessage(event.target.value)}
          />
        </div>
      </div>
      <div className="contact-send">
        <button
          className="ss-primary"
          type="submit"
          disabled={busy}
          aria-busy={busy || undefined}
        >
          {busy ? t.contactSending : t.contactSubmit}
        </button>
        <p
          className="contact-status"
          data-shipsite-status
          role="status"
          aria-live="polite"
          data-ok={status.kind === "ok" ? "" : undefined}
          data-error={
            status.kind === "error" || status.kind === "invalid" ? "" : undefined
          }
        >
          {status.message}
        </p>
      </div>
    </form>
  );
}
