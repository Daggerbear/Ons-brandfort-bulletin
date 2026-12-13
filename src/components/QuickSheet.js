// src/components/QuickSheet.js
// The Quick post box in a sheet that slides up from the bottom, opened by the big +
"use client";
import { Suspense, useEffect } from "react";
import QuickPost from "@/components/QuickPost";

export default function QuickSheet({ onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60]">
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        role="dialog"
        aria-modal="true"
        className="absolute inset-x-0 bottom-0 mx-auto max-w-2xl animate-[sheetUp_0.25s_ease-out] rounded-t-3xl border border-b-0 border-neutral-800 bg-neutral-950 px-5 pt-3"
        style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-neutral-700" />
        <Suspense fallback={null}>
          <QuickPost autoFocus />
        </Suspense>
      </div>
      <style>{`@keyframes sheetUp { from { transform: translateY(100%); } to { transform: translateY(0); } }`}</style>
    </div>
  );
}
