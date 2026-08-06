"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

export function ResendConfirmationButton({ email }: { email: string }) {
  const supabase = createClient();
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");

  async function resend() {
    setStatus("sending");
    await supabase.auth.resend({ type: "signup", email });
    setStatus("sent");
  }

  return (
    <Button type="button" variant="outline" onClick={resend} disabled={status !== "idle"} className="w-full justify-center">
      {status === "sending" ? "Sending…" : status === "sent" ? "Sent — check your inbox" : "Resend confirmation email"}
    </Button>
  );
}
