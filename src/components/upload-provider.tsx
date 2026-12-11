import { useMemo, type ReactNode } from "react";

import { useUploadQueue } from "../hooks/use-upload-queue";
import { UploadContext } from "./upload-context";

type UploadProviderProps = {
  children: ReactNode;
};

export function UploadProvider({ children }: UploadProviderProps) {
  const { items, limits, addFiles, retry, remove, clear } = useUploadQueue();
  const value = useMemo(
    () => ({ items, limits, addFiles, retry, remove, clear }),
    [items, limits, addFiles, retry, remove, clear],
  );

  return (
    <UploadContext.Provider value={value}>{children}</UploadContext.Provider>
  );
}
