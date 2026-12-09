import { action } from "storybook/actions";
import { Meta, StoryObj } from "@storybook/react";
import {
  BlendOption,
  Cesium3DTileset as CesiumCesium3DTileset,
  Viewer as CesiumViewer,
  Cesium3DTileStyle,
  IonResource,
  EdgeDisplayMode,
} from "cesium";
import { useEffect, useMemo, useRef, useState } from "react";

import { CesiumComponentRef } from "../core";
import { events } from "../core/storybook";
import Viewer from "../Viewer";

import Cesium3DTileset from "./Cesium3DTileset";

type Story = StoryObj<typeof Cesium3DTileset>;

export default {
  title: "Cesium3DTileset",
  component: Cesium3DTileset,
} as Meta;

export const Basic: Story = {
  render: (args) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const ref = useRef<CesiumComponentRef<CesiumViewer>>(null);
    return (
      <Viewer full ref={ref}>
        <Cesium3DTileset
          {...args}
          url="./tileset/tileset.json"
          onAllTilesLoad={action("onAllTilesLoad")}
          onInitialTilesLoad={action("onInitialTilesLoad")}
          onTileFailed={action("onTileFailed")}
          onTileLoad={action("onTileLoad")}
          onTileUnload={action("onTileUnload")}
          onReady={(tileset) => {
            ref.current?.cesiumElement?.zoomTo(tileset);
          }}
          {...events}
        />
      </Viewer>
    );
  },
};

export const Resource: Story = {
  render: (args) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const ref = useRef<CesiumComponentRef<CesiumViewer>>(null);
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const url = useMemo(() => IonResource.fromAssetId(96188), []);
    return (
      <Viewer full ref={ref}>
        <Cesium3DTileset {...args} url={url} />
      </Viewer>
    );
  },
};

export const Style: Story = {
  render: (args) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const ref = useRef<CesiumComponentRef<CesiumViewer>>(null);
    return (
      <Viewer full ref={ref}>
        <Cesium3DTileset
          {...args}
          url="./tileset/tileset.json"
          style={
            new Cesium3DTileStyle({
              color: {
                conditions: [["true", "color('red')"]],
              },
            })
          }
          onReady={(tileset) => {
            ref.current?.cesiumElement?.zoomTo(tileset);
          }}
        />
      </Viewer>
    );
  },
};

/**
 * Demonstrates the new `edgeDisplayMode` prop (Cesium 1.142+). Visible effect
 * requires source tilesets containing the `EXT_mesh_primitive_edge_visibility`
 * glTF extension. Most demo tilesets do not include edge data, so this story
 * documents the prop wiring; swap `url` for an edge-equipped tileset locally
 * to see CAD-style wireframe rendering.
 */
export const EdgeDisplay: Story = {
  render: (args) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const ref = useRef<CesiumComponentRef<CesiumViewer>>(null);
    return (
      <Viewer full ref={ref}>
        <Cesium3DTileset
          {...args}
          url="./tileset/tileset.json"
          edgeDisplayMode={EdgeDisplayMode.SURFACES_AND_EDGES}
          onReady={(tileset) => {
            ref.current?.cesiumElement?.zoomTo(tileset);
          }}
        />
      </Viewer>
    );
  },
};

// Half-transparent red is what makes the two blend modes look different:
// TRANSLUCENT honours the alpha, OPAQUE ignores it.
const vectorStyle = new Cesium3DTileStyle({
  color: "color('red', 0.5)",
  pointSize: 28,
});

/**
 * `vectorBlendOption` (Cesium 1.146+) sets how a tileset's **vector** content
 * blends with the scene. It has no effect on ordinary mesh tiles, so this story
 * loads a bundled `vector-tileset` fixture: a 12×12 grid of points declared as
 * vector glTF (`3DTILES_content_gltf_vector`), styled half-transparent red.
 * Flip the control: TRANSLUCENT (Cesium's default) alpha-blends the points so
 * the field shows through them; OPAQUE disables blending and writes depth, so
 * the same points render solid red. Cesium re-applies the option every frame,
 * so it switches on the live tileset.
 */
export const VectorBlend: Story = {
  args: { vectorBlendOption: BlendOption.TRANSLUCENT },
  argTypes: {
    vectorBlendOption: {
      control: {
        type: "select",
        labels: {
          [BlendOption.OPAQUE]: "OPAQUE",
          [BlendOption.TRANSLUCENT]: "TRANSLUCENT",
        },
      },
      options: [BlendOption.OPAQUE, BlendOption.TRANSLUCENT],
    },
  },
  render: (args) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const ref = useRef<CesiumComponentRef<CesiumViewer>>(null);
    return (
      <Viewer full ref={ref}>
        <Cesium3DTileset
          url="./vector-tileset/tileset.json"
          style={vectorStyle}
          vectorBlendOption={args.vectorBlendOption}
          onReady={(tileset) => {
            ref.current?.cesiumElement?.zoomTo(tileset);
          }}
        />
      </Viewer>
    );
  },
};

/**
 * `featureLayers` (Cesium 1.148+, experimental) exposes the tileset's 3D Tiles
 * 1.1 `groups` as named layers that can be shown or hidden without restyling or
 * reloading tiles. The bundled `feature-layers-tileset` fixture reuses the
 * `tileset` tiles: the small buildings of its four corner tiles are split into
 * two groups, "West blocks" and "East blocks", while the tall towers come from
 * the root tile, which has no group and always stays visible.
 * `featureLayers` is a read-only collection, not a prop, so the story reads it
 * from the `Cesium3DTileset` passed to `onReady`.
 */
export const FeatureLayers: StoryObj<{ showWest: boolean; showEast: boolean }> =
  {
    args: { showWest: true, showEast: false },
    render: ({ showWest, showEast }) => {
      // eslint-disable-next-line react-hooks/rules-of-hooks
      const ref = useRef<CesiumComponentRef<CesiumViewer>>(null);
      // eslint-disable-next-line react-hooks/rules-of-hooks
      const [tileset, setTileset] = useState<CesiumCesium3DTileset>();
      // eslint-disable-next-line react-hooks/rules-of-hooks
      useEffect(() => {
        if (!tileset) return;
        const visibility = { "West blocks": showWest, "East blocks": showEast };
        for (const [name, show] of Object.entries(visibility)) {
          for (const layer of tileset.featureLayers.getByName(name)) {
            layer.show = show;
          }
        }
      }, [tileset, showWest, showEast]);
      return (
        <Viewer full ref={ref}>
          <Cesium3DTileset
            url="./feature-layers-tileset/tileset.json"
            onReady={(t) => {
              setTileset(t);
              ref.current?.cesiumElement?.zoomTo(t);
            }}
          />
        </Viewer>
      );
    },
  };

/**
 * `vectorGeoJson` (Cesium 1.148+, experimental) chooses how GeoJSON tile
 * content (`MAXAR_content_geojson`) is drawn. Off, Cesium's default, it loads as
 * a model that draws only the polygon outlines; on, it loads as vector
 * primitives with filled polygons. The bundled `geojson-tileset` fixture is a
 * 3×3 grid of parcels. The option is fixed when the tileset is created, so
 * flipping the control re-creates the tileset.
 */
export const VectorGeoJson: Story = {
  args: { vectorGeoJson: true },
  render: (args) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const ref = useRef<CesiumComponentRef<CesiumViewer>>(null);
    return (
      <Viewer full ref={ref}>
        <Cesium3DTileset
          url="./geojson-tileset/tileset.json"
          vectorGeoJson={args.vectorGeoJson}
          onReady={(tileset) => {
            ref.current?.cesiumElement?.zoomTo(tileset);
          }}
        />
      </Viewer>
    );
  },
};
