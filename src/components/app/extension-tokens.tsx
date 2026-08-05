"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Copy, Trash2, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatRelativeDate } from "@/lib/utils";
import { createExtensionToken, revokeExtensionToken } from "@/lib/actions/extension";
import type { ExtensionToken } from "@/types/database";

export function ExtensionTokens({ tokens }: { tokens: ExtensionToken[] }) {
  const [newToken, setNewToken] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const active = tokens.filter((t) => !t.revoked_at);

  function handleCreate() {
    startTransition(async () => {
      try {
        const token = await createExtensionToken("Chrome Extension");
        setNewToken(token);
      } catch {
        toast.error("Couldn't create token.");
      }
    });
  }

  return (
    <div id="extension" className="flex flex-col gap-4">
      {newToken && (
        <div className="rounded-2xl border border-border bg-secondary/50 p-4">
          <p className="mb-2 text-sm font-medium">Copy this token now — you won&apos;t see it again.</p>
          <div className="flex gap-2">
            <Input readOnly value={newToken} className="font-mono text-xs" />
            <Button
              size="icon"
              variant="outline"
              onClick={() => {
                navigator.clipboard.writeText(newToken);
                toast.success("Copied.");
              }}
            >
              <Copy className="size-4" />
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Paste it into the Seen extension&apos;s options page to connect it to your account.
          </p>
        </div>
      )}

      {active.map((t) => (
        <div key={t.id} className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
          <div className="flex items-center gap-3">
            <KeyRound className="size-4 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">{t.name}</p>
              <p className="text-xs text-muted-foreground">
                Created {formatRelativeDate(t.created_at)}
                {t.last_used_at ? ` · Last used ${formatRelativeDate(t.last_used_at)}` : " · Never used"}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() =>
              startTransition(async () => {
                await revokeExtensionToken(t.id);
                toast.success("Token revoked.");
              })
            }
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      ))}

      <Button onClick={handleCreate} disabled={isPending} variant="outline" className="w-fit">
        Generate new token
      </Button>
    </div>
  );
}
