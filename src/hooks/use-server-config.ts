import { useEffect, useState } from "react";

import { labels } from "../labels";
import {
  getEndpoint,
  type ServerConfig,
  type ServerState,
} from "../lib/server";

export function useServerConfig(apiUrl: string) {
  const [state, setState] = useState<ServerState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    setState({ status: "loading" });

    fetch(getEndpoint(apiUrl, "config"), { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(
            `GET ${getEndpoint(apiUrl, "config")} → ${response.status}`,
          );
        }

        const config = (await response.json()) as ServerConfig;

        setState({ status: "ready", config });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;

        setState({
          status: "unavailable",
          message:
            error instanceof Error ? error.message : labels.server.unavailable,
        });
      });

    return () => controller.abort();
  }, [apiUrl, attempt]);

  return { server: state, retry: () => setAttempt((value) => value + 1) };
}
