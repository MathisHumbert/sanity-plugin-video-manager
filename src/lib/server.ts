export type ServerConfig = {
  cdnUrl: string;
  maxFileSize: number;
  acceptedTypes: string[];
  renditionWidths: number[];
  multipartThreshold: number;
};

export type ServerState =
  | { status: "loading" }
  | { status: "ready"; config: ServerConfig }
  | { status: "unavailable"; message: string };

export function getEndpoint(apiUrl: string, route: string) {
  return `${apiUrl.replace(/\/+$/, "")}/${route}`;
}

export function getPlaybackUrl(cdnUrl: string, storageKey: string) {
  return `${cdnUrl}/${storageKey.split("/").map(encodeURIComponent).join("/")}`;
}
