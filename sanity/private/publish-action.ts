"use client";

import {useState} from "react";
import {useToast} from "@sanity/ui/toast";
import {useClient, type DocumentActionComponent} from "sanity";
import {useRouter} from "sanity/router";

import {apiVersion} from "../env";
import {publishPrivately, type RawDocument} from "./move-to-private";
import {isExposedId, isPrivateType} from "./private-ids";

const wrapped = new WeakMap<DocumentActionComponent, DocumentActionComponent>();

/**
 * Wraps Studio's own Publish. A personal record that doesn't have a private ID yet gets one as it
 * is published, so it's never readable by the public. Everything else publishes as usual.
 */
export function withPrivatePublish(Publish: DocumentActionComponent): DocumentActionComponent {
  // One wrapper per action: a new one on every render would make Studio start it over.
  const existing = wrapped.get(Publish);
  if (existing) return existing;

  const PrivatePublish: DocumentActionComponent = (props) => {
    const original = Publish(props);
    const client = useClient({apiVersion});
    const router = useRouter();
    const toast = useToast();
    const [busy, setBusy] = useState(false);

    const needsPrivateId = isPrivateType(props.type) && isExposedId(props.id);
    if (!original || !needsPrivateId || props.version) return original;

    return {
      ...original,
      label: busy ? "Publishing…" : original.label,
      disabled: busy || original.disabled || !props.draft,
      onHandle: async () => {
        if (!props.draft) return;
        setBusy(true);
        try {
          const id = await publishPrivately(
            client,
            props.draft as RawDocument,
            props.published as RawDocument | null,
          );
          router.navigateIntent("edit", {id, type: props.type});
          toast.push({status: "success", title: "Published privately"});
        } catch (error) {
          console.error("Private publish failed:", error);
          toast.push({
            status: "error",
            title: "Not published",
            description: error instanceof Error ? error.message : "Try again.",
          });
        } finally {
          setBusy(false);
        }
      },
    };
  };

  PrivatePublish.action = "publish";
  wrapped.set(Publish, PrivatePublish);
  return PrivatePublish;
}
