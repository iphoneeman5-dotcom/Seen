"use client";

import { createContext, useContext } from "react";

const UploadDialogContext = createContext<(() => void) | null>(null);

/** Lets any descendant of AppShell open the global "save an item" dialog
 * without prop-drilling through every layout in between — used by empty
 * states and other in-page CTAs that live below the Topbar/MobileNav. */
export function UploadDialogProvider({
  openUpload,
  children,
}: {
  openUpload: () => void;
  children: React.ReactNode;
}) {
  return <UploadDialogContext.Provider value={openUpload}>{children}</UploadDialogContext.Provider>;
}

export function useUploadDialog() {
  const ctx = useContext(UploadDialogContext);
  if (!ctx) throw new Error("useUploadDialog must be used within AppShell.");
  return ctx;
}
