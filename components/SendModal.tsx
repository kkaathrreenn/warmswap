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
    <Modal
      open={open}
      onClose={onClose}
      title={<span className="whitespace-nowrap">Поделись теплом</span>}
      maxWidth="max-w-[360px] sm:max-w-[430px]"
    >
      <form onSubmit={handleSubmit} className="w-full">
        <div className="mt-6 space-y-5">
          <label className="flex items-baseline gap-2">
            <span className="shrink-0 text-[17px] font-medium leading-snug text-cream/85">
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
              className={`compose-input min-w-0 flex-1 px-0 py-1.5 text-[17px] leading-snug text-cream ${
                invalid === "to" ? "border-[#FFD310]" : ""
              }`}
            />
          </label>

          <label className="flex items-baseline gap-2">
            <span className="shrink-0 text-[17px] font-medium leading-snug text-cream/85">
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
              className={`compose-input min-w-0 flex-1 px-0 py-1.5 text-[17px] leading-snug text-cream ${
                invalid === "from" ? "border-[#FFD310]" : ""
              }`}
            />
          </label>
        </div>

        <div className="mt-9 flex justify-center pb-2">
          <button
            type="submit"
            className="rounded-full px-4 py-2 text-[17px] font-medium text-white transition hover:text-[#FFD310] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD310]/60 active:scale-[0.99]"
          >
            Далее
          </button>
        </div>
      </form>
    </Modal>
  );
}
