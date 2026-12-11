import { useEffect, useMemo, useState } from "react";
import { useGrantsStore } from "sanity";

import { VIDEO_ASSET_TYPE } from "../lib/constants";

export type VideoPermissions = {
  canUpload: boolean;
  canEdit: boolean;
  canDelete: boolean;
};

type Check = "create" | "update";

const STUB = { _id: "video-asset-permission-check", _type: VIDEO_ASSET_TYPE };

const CHECKS: Check[] = ["create", "update"];

export function useVideoPermissions(): VideoPermissions {
  const grants = useGrantsStore();
  const [granted, setGranted] = useState<Partial<Record<Check, boolean>>>({});

  useEffect(() => {
    const subscriptions = CHECKS.map((permission) =>
      grants.checkDocumentPermission(permission, STUB).subscribe((result) =>
        setGranted((previous) => ({
          ...previous,
          [permission]: result.granted,
        })),
      ),
    );

    return () => {
      for (const subscription of subscriptions) {
        subscription.unsubscribe();
      }
    };
  }, [grants]);

  const canUpload = granted.create ?? true;
  const canEdit = granted.update ?? true;

  return useMemo(
    () => ({ canUpload, canEdit, canDelete: canEdit }),
    [canUpload, canEdit],
  );
}
