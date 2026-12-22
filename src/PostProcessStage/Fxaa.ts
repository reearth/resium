// @ignore
import type { PostProcessStageCollection } from "cesium";

import { createPostProcessStage } from "../core";

export const Fxaa = createPostProcessStage<unknown>({
  name: "Fxaa",
  create: (_props, collection: PostProcessStageCollection) => collection.fxaa,
  props: [],
});

export default Fxaa;
