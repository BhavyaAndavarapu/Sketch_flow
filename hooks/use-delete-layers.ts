import { LiveObject } from "@liveblocks/client";

import { LayerType, LineLayer } from "@/types/canvas";
import { useSelf, useMutation } from "@/liveblocks.config";

export const useDeleteLayers = () => {
  const selection = useSelf((me) => me.presence.selection);

  return useMutation((
    { storage, setMyPresence }
  ) => {
    const liveLayers = storage.get("layers");
    const liveLayerIds = storage.get("layerIds");
    const deletedSet = new Set(selection);

    for (const id of selection) {
      liveLayers.delete(id);

      const index = liveLayerIds.indexOf(id);

      if (index !== -1) {
        liveLayerIds.delete(index);
      }
    }

    // Clear dangling bindings on surviving connector arrows
    liveLayers.forEach((layer) => {
      if (layer.get("type") !== LayerType.Line) {
        return;
      }

      const lineLayer = layer as LiveObject<LineLayer>;
      const startBinding = lineLayer.get("startBinding");
      const endBinding = lineLayer.get("endBinding");

      if (startBinding && deletedSet.has(startBinding.layerId)) {
        lineLayer.delete("startBinding");
      }
      if (endBinding && deletedSet.has(endBinding.layerId)) {
        lineLayer.delete("endBinding");
      }
    });

    setMyPresence({ selection: [] }, { addToHistory: true });
  }, [selection]);
};
