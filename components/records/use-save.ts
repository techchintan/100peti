"use client";

import {useRef, useState} from "react";
import {useRouter} from "next/navigation";
import {toast} from "sonner";

import type {Result} from "@/lib/parse";
import {requestJson} from "@/lib/request";

type Errors = Partial<Record<string, string>>;

/** Checks a form here first, saves it, then shows whatever the server still objects to. */
export function useSave({
  url,
  id,
  message,
  onSaved,
}: {
  url: string;
  /** Set when editing something that's already saved. */
  id?: string;
  message: string;
  onSaved: () => void;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  // Sent with a new record, so a retry after a lost answer doesn't save it twice.
  const key = useRef<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  function showErrors(next: Errors) {
    setErrors(next);
    requestAnimationFrame(() =>
      formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(),
    );
  }

  async function save(input: Result<object, Errors>, afterSave = onSaved) {
    if (saving) return;
    if (!input.ok) {
      showErrors(input.errors);
      return;
    }

    setErrors({});
    setSaving(true);
    key.current ??= crypto.randomUUID();
    const result = id
      ? await requestJson(`${url}/${id}`, "PUT", input.data)
      : await requestJson(url, "POST", {...input.data, key: key.current});
    setSaving(false);

    if (!result.ok) {
      if (result.fields) showErrors(result.fields);
      else toast.error(result.error);
      return;
    }
    key.current = null;
    toast.success(message);
    router.refresh();
    afterSave();
  }

  const clearError = (field: string) =>
    setErrors((current) => (current[field] ? {...current, [field]: undefined} : current));

  return {formRef, errors, saving, save, clearError};
}
