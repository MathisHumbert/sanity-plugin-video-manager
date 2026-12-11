import { useMemo, type ReactNode } from "react";

import { useRenditionQueue } from "../hooks/use-rendition-queue";
import { RenditionContext } from "./rendition-context";

type RenditionProviderProps = {
  children: ReactNode;
};

export function RenditionProvider({ children }: RenditionProviderProps) {
  const { enabled, jobs, generate, cancel, removeRendition } =
    useRenditionQueue();
  const value = useMemo(
    () => ({ enabled, jobs, generate, cancel, removeRendition }),
    [enabled, jobs, generate, cancel, removeRendition],
  );

  return (
    <RenditionContext.Provider value={value}>
      {children}
    </RenditionContext.Provider>
  );
}
