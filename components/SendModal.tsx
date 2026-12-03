"use client";

import { useEffect, useRef, useState } from "react";
import { Modal } from "./Modal";

type SendModalProps = {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { toName: string; fromName: string }) => void;
};

export function SendModal({ open, onClose, onSubmit }: SendModalProps) {
  const [toName, setToName] = useState("");
  const [fromName, setFromName] = useState("");
  const [invalid, setInvalid] = useState<"to" | "from" | null>(null);
  const toRef = useRef<HTMLInputElement>(null);
  const fromRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setInvalid(null);
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const to = toName.trim();
    const from = fromName.trim();
    if (!to || !from) {
      const field = !to ? "to" : "from";
      setInvalid(field);
      (field === "to" ? toRef : fromRef).current?.focus();
      return;
    }
    setInvalid(null);
    onSubmit({ toName: to, fromName: from });
  };

  return (
    <Modal open={open} onClose={onClose} title="Поделись теплом" maxWidth="max-w-[440px]">
      <form onSubmit={handleSubmit} className="mx-auto max-w-[340px]">
        <label className="block">
          <span className="mb-2 block text-[18px] font-medium leading-snug text-cream/85 sm:text-[19px]">
            Имя получателя:
          </span>
          <input
            ref={toRef}
            type="text"
            value={toName}
            onChange={(e) => {
              setToName(e.target.value);
              if (invalid === "to") setInvalid(null);
            }}
            maxLength={40}
            autoComplete="off"
            aria-invalid={invalid === "to"}
            aria-label="Имя получателя:"
            className={`compose-input w-full px-0 py-3 text-[19px] leading-snug text-cream ${
              invalid === "to" ? "border-[#FFD310]" : ""
            }`}
          />
        </label>

        <label className="mt-6 block">
          <span className="mb-2 block text-[18px] font-medium leading-snug text-cream/85 sm:text-[19px]">
            Имя отправителя:
          </span>
          <input
            ref={fromRef}
            type="text"
            value={fromName}
            onChange={(e) => {
              setFromName(e.target.value);
              if (invalid === "from") setInvalid(null);
            }}
            maxLength={40}
            autoComplete="off"
            aria-invalid={invalid === "from"}
            aria-label="Имя отправителя:"
            className={`compose-input w-full px-0 py-3 text-[19px] leading-snug text-cream ${
              invalid === "from" ? "border-[#FFD310]" : ""
            }`}
          />
        </label>

        <div className="mt-8 flex justify-center">
          <button
            type="submit"
            className="h-12 min-w-[170px] rounded-full border-[1.5px] border-[#FFD310] bg-transparent px-10 text-[16px] font-medium text-[#FFD310] transition hover:bg-[#FFD310]/10 hover:shadow-[0_0_30px_-10px_rgba(255,211,16,0.7)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD310]/60 active:scale-[0.99]"
          >
            Далее
          </button>
        </div>
      </form>
    </Modal>
  );
}
