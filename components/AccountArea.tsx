"use client";

// The header's account control. Signed-out visitors see the Sign in with
// Google link (it walks through the Worker's /api/auth/google/start →
// callback); signed-in visitors see their email and a Sign out action.
// Google sign-in needs no JavaScript to start: the link is a real anchor.

import { useEffect, useState } from "react";

type Me = { signed_in: boolean; user?: { sub: string; email?: string | null } };

export default function AccountArea() {
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : { signed_in: false }))
      .then((data: Me) => {
        if (alive) setMe(data);
      })
      .catch(() => {
        if (alive) setMe({ signed_in: false });
      });
    return () => {
      alive = false;
    };
  }, []);

  const signedIn = me?.signed_in === true;

  return (
    <div
      className="account-area"
      style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "0.6rem" }}
    >
      {signedIn ? (
        <>
          <span className="account-email">{me?.user?.email ?? ""}</span>
          <button
            type="button"
            className="btn"
            style={{ cursor: "pointer" }}
            onClick={async () => {
              await fetch("/api/auth/signout", { method: "POST" }).catch(() => {});
              window.location.assign("/");
            }}
          >
            Sign out
          </button>
        </>
      ) : (
        <a className="btn" data-shipsite-google-login href="/api/auth/google/start">
          Sign in
        </a>
      )}
    </div>
  );
}
