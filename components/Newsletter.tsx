"use client";
import { useState } from "react";

export default function Newsletter() {
  const [msg, setMsg] = useState("");
  return (
    <form className="news" noValidate onSubmit={(e) => {
      e.preventDefault();
      const f = e.currentTarget.elements.namedItem("email") as HTMLInputElement;
      if (!f.value || !f.validity.valid) { setMsg("Enter an email address like name@example.com."); f.focus(); return; }
      setMsg("Your email app should now be open. Press send to finish signing up.");
      location.href = `mailto:info@mayasanur.com?subject=${encodeURIComponent("Newsletter sign-up")}&body=${encodeURIComponent(`Please add ${f.value} to the Maya Sanur newsletter.`)}`;
    }}>
      <label htmlFor="news-email">Stories and special offers from our resort.</label>
      <div>
        <input id="news-email" name="email" type="email" inputMode="email" autoComplete="email" spellCheck={false} placeholder="name@example.com…" aria-describedby="news-msg" />
        <button className="btn" type="submit">Sign Up</button>
      </div>
      <p id="news-msg" aria-live="polite">{msg}</p>
    </form>
  );
}
