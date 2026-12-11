import { createContext, useContext } from "react";

import type { UploadItem, UploadLimits } from "../lib/upload";

type UploadContextValue = {
  items: UploadItem[];
  limits: UploadLimits | null;
  addFiles: (files: File[]) => void;
  retry: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
};

export const UploadContext = createContext<UploadContextValue | null>(null);

export function useUploads() {
  const value = useContext(UploadContext);

  if (!value) {
    throw new Error("useUploads must be used inside UploadProvider");
  }

  return value;
}
