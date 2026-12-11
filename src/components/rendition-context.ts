import { createContext, useContext } from "react";

import type { RenditionRequest } from "../hooks/use-rendition-queue";
import type { RenditionJob } from "../lib/renditions";
import type { Rendition } from "../types";

type RenditionContextValue = {
  enabled: boolean;
  jobs: Record<string, RenditionJob>;
  generate: (requests: RenditionRequest[]) => void;
  cancel: (id: string) => void;
  removeRendition: (
    videoId: string,
    rendition: Rendition,
    last: boolean,
  ) => Promise<void>;
};

export const RenditionContext = createContext<RenditionContextValue | null>(
  null,
);

export function useRenditions() {
  const value = useContext(RenditionContext);

  if (!value) {
    throw new Error("useRenditions must be used inside RenditionProvider");
  }

  return value;
}
