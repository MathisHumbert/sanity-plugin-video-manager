import { UploadProvider } from "./upload-provider";
import { VideoPicker } from "./video-picker";
import { VideoProvider } from "./video-provider";

const PICKER_TILE_SIZE = 160;

type VideoPickerDialogProps = {
  apiUrl: string;
  subtitle?: string;
  currentId?: string;
  onClose: () => void;
  onSelect: (id: string) => void;
};

export function VideoPickerDialog({
  apiUrl,
  subtitle,
  currentId,
  onClose,
  onSelect,
}: VideoPickerDialogProps) {
  return (
    <VideoProvider
      apiUrl={apiUrl}
      initial={{ view: "grid", tileSize: PICKER_TILE_SIZE }}
      initialSelection={
        currentId ? { ids: [currentId], anchor: currentId } : undefined
      }
      persistPreferences={false}
    >
      <UploadProvider>
        <VideoPicker
          subtitle={subtitle}
          currentId={currentId}
          onClose={onClose}
          onSelect={onSelect}
        />
      </UploadProvider>
    </VideoProvider>
  );
}
