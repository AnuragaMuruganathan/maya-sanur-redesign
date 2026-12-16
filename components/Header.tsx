"use client";
import { useEffect, useRef, useState } from "react";
import { NAV, BOOK } from "./data";
import { useGSAP } from "./motion";

export default function Header() {
  const ref = useRef<HTMLElement>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState("");
  const [open, setOpen] = useState(false);

  useGSAP(() => {
    const h = ref.current!;
    const at = (e: Event) => setActive((e as CustomEvent<string>).detail);
    h.addEventListener("at", at);
    return () => h.removeEventListener("at", at);
  }, []);

  useEffect(() => {
    const d = dlg.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    document.documentElement.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <header ref={ref} className="head" data-tone="photo">
      <a href="#top" className="logo" aria-label="Maya Sanur Resort & Spa, back to top" translate="no" />
      <nav aria-label="Main">
        {NAV.map((n) => (
          <a key={n.id} href={`#${n.id}`} aria-current={active === n.id ? "location" : undefined}>{n.label}</a>
        ))}
      </nav>
      <a className="btn" href={BOOK} target="_blank" rel="noopener">Book Your Stay</a>
      <button type="button" className="burger" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><i /><i /></button>
      <dialog ref={dlg} className="menu" aria-label="Menu" onClose={() => setOpen(false)}>
        <div className="menu-top">
          <span className="logo" aria-hidden="true" />
          <button type="button" className="burger x" aria-label="Close menu" onClick={() => setOpen(false)}><i /><i /></button>
        </div>
        <nav aria-label="Mobile">
          {[{ id: "resort", label: "The Resort" }, ...NAV, { id: "contact", label: "Contact" }].map((n) => (
            <a key={n.id} href={`#${n.id}`} onClick={() => { document.documentElement.style.overflow = ""; dlg.current?.close(); }}>{n.label}</a>
          ))}
        </nav>
        <a className="btn" href={BOOK} target="_blank" rel="noopener">Book Your Stay</a>
      </dialog>
    </header>
  );
}
