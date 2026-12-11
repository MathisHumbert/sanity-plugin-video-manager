const USERS_API_VERSION = "v2021-06-07";
const DATA_API_VERSION = "v2025-02-19";
const VIDEO_ASSET_TYPE = "video-asset";

export type SanityUser = {
  id: string;
  name?: string;
  email?: string;
};

export type VideoKeys = {
  storageKey?: string;
  renditions?: (string | null)[] | null;
};

export class SanityError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export function createSanity(projectId: string, dataset: string) {
  const base = `https://${projectId}.api.sanity.io`;

  async function request(token: string, path: string, init?: RequestInit) {
    const response = await fetch(`${base}/${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
    });

    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as {
        error?: { description?: string };
        message?: string;
      };
      const message =
        body.error?.description ?? body.message ?? response.statusText;

      throw new SanityError(message, response.status);
    }

    return response.json() as Promise<unknown>;
  }

  function mutate(token: string, mutations: unknown[], dryRun: boolean) {
    return request(
      token,
      `${DATA_API_VERSION}/data/mutate/${dataset}?dryRun=${dryRun}`,
      { method: "POST", body: JSON.stringify({ mutations }) },
    );
  }

  return {
    async getUser(token: string) {
      try {
        const user = (await request(
          token,
          `${USERS_API_VERSION}/users/me`,
        )) as SanityUser | null;

        return user?.id ? user : null;
      } catch (error) {
        if (
          error instanceof SanityError &&
          (error.status === 401 || error.status === 403)
        ) {
          return null;
        }

        throw error;
      }
    },

    async canCreate(token: string) {
      try {
        await mutate(
          token,
          [{ create: { _type: VIDEO_ASSET_TYPE, title: "permission check" } }],
          true,
        );

        return true;
      } catch (error) {
        if (error instanceof SanityError && error.status === 403) {
          return false;
        }

        throw error;
      }
    },

    async canUpdate(token: string, id: string) {
      try {
        await mutate(
          token,
          [{ patch: { id, setIfMissing: { renditions: [] } } }],
          true,
        );

        return true;
      } catch (error) {
        if (error instanceof SanityError && error.status === 403) {
          return false;
        }

        throw error;
      }
    },

    async getVideoKeys(token: string, id: string) {
      const query = encodeURIComponent(
        `*[_id == $id && _type == "${VIDEO_ASSET_TYPE}"][0]{storageKey, "renditions": renditions[].storageKey}`,
      );
      const params = encodeURIComponent(JSON.stringify(id));
      const body = (await request(
        token,
        `${DATA_API_VERSION}/data/query/${dataset}?query=${query}&$id=${params}&perspective=raw`,
      )) as { result: VideoKeys | null };

      return body.result;
    },

    async hasVideosUsingKeys(token: string, keys: string[]) {
      const query = encodeURIComponent(
        `count(*[_type == "${VIDEO_ASSET_TYPE}" && (storageKey in $keys || count(renditions[storageKey in $keys]) > 0)])`,
      );
      const params = encodeURIComponent(JSON.stringify(keys));
      const body = (await request(
        token,
        `${DATA_API_VERSION}/data/query/${dataset}?query=${query}&$keys=${params}&perspective=raw`,
      )) as { result: number };

      return body.result > 0;
    },

    async deleteDocument(token: string, id: string) {
      await mutate(token, [{ delete: { id } }], false);
    },
  };
}

export type Sanity = ReturnType<typeof createSanity>;
