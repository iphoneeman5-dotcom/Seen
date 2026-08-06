"use client";

import { useState } from "react";
import { OAuthButtons } from "@/components/auth/oauth-buttons";
import { LoginForm, SignupForm } from "@/components/auth/email-password-form";
import { MagicLinkForm } from "@/components/auth/magic-link-form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const [method, setMethod] = useState<"password" | "magic-link">("password");

  return (
    <div className="flex flex-col gap-6">
      <OAuthButtons next={next} />

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />
        <span className="text-xs text-muted-foreground">or continue with email</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <Tabs value={method} onValueChange={(v) => setMethod(v as "password" | "magic-link")}>
        <TabsList className="w-full">
          <TabsTrigger value="password" className="flex-1">
            Password
          </TabsTrigger>
          <TabsTrigger value="magic-link" className="flex-1">
            Magic link
          </TabsTrigger>
        </TabsList>

        <TabsContent value="password">
          {mode === "login" ? <LoginForm next={next} /> : <SignupForm next={next} />}
        </TabsContent>
        <TabsContent value="magic-link">
          <MagicLinkForm next={next} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
