import { Meta, StoryObj } from "@storybook/react";
import type { BufferPoint as CesiumBufferPoint } from "cesium";
import {
  BlendOption,
  BufferPoint as CesiumBufferPointInstance,
  BufferPointCollection,
  Cartesian3,
  Color,
} from "cesium";
import { useEffect, useMemo } from "react";

import BufferPoint from "../BufferPoint";
import CameraFlyTo from "../CameraFlyTo";
import Viewer from "../Viewer";

import CircleVectorPrimitive from "./CircleVectorPrimitive";

type Story = StoryObj<typeof CircleVectorPrimitive>;

export default {
  title: "CircleVectorPrimitive",
  component: CircleVectorPrimitive,
} as Meta;

const ring = Array.from({ length: 40 }, (_, i) => {
  const angle = (i / 40) * 2 * Math.PI;
  return Cartesian3.fromDegrees(
    -95.0 + 0.3 * Math.cos(angle),
    40.0 + 0.3 * Math.sin(angle),
  );
});

const camera = (
  <CameraFlyTo
    destination={Cartesian3.fromDegrees(-95.0, 40.0, 250_000)}
    duration={0}
  />
);

/**
 * One style for every point. The component creates its own
 * `BufferPointCollection` and fills it from the `BufferPoint` children. Every
 * style prop updates the live primitive, so the controls restyle the circles
 * without re-creating anything.
 */
export const Basic: Story = {
  args: {
    radius: 10,
    color: Color.ORANGE,
    outlineColor: Color.WHITE,
    outlineWidth: 2,
    blendOption: BlendOption.TRANSLUCENT,
    show: true,
  },
  argTypes: {
    radius: { control: { type: "range", min: 1, max: 40 } },
    outlineWidth: { control: { type: "range", min: 0, max: 10 } },
    // Cesium.Color instances have no Storybook control.
    color: { control: false },
    outlineColor: { control: false },
    blendOption: {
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
  render: (args) => (
    <Viewer full>
      {camera}
      <CircleVectorPrimitive {...args} primitiveCountMax={ring.length}>
        {ring.map((position, i) => (
          <BufferPoint key={i} position={position} />
        ))}
      </CircleVectorPrimitive>
    </Viewer>
  ),
};

// Illustrative attribute table, looked up by each point's `featureId`.
const sites = Array.from({ length: 60 }, (_, i) => {
  const angle = (i / 60) * 6 * Math.PI;
  const distance = 0.05 + (i / 60) * 0.35;
  return {
    position: Cartesian3.fromDegrees(
      -95.0 + distance * Math.cos(angle),
      40.0 + distance * Math.sin(angle),
    ),
    // Deterministic spread from 0 to ~100.
    value: (i * 37) % 101,
  };
});

/**
 * Data-driven styling. `radius` and `color` are callbacks that read each
 * point's `featureId` from an attribute table, and `filter` hides points below
 * the threshold control. Cesium caches callback results, so changing the
 * threshold assigns a new `filter` function, which re-evaluates the style.
 */
export const DataDriven: StoryObj<{ threshold: number }> = {
  args: { threshold: 20 },
  argTypes: { threshold: { control: { type: "range", min: 0, max: 100 } } },
  render: ({ threshold }) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const filter = useMemo(
      () => (point: CesiumBufferPoint) =>
        sites[point.featureId].value >= threshold,
      [threshold],
    );
    return (
      <Viewer full>
        {camera}
        <CircleVectorPrimitive
          primitiveCountMax={sites.length}
          radius={(point) => 4 + sites[point.featureId].value / 6}
          color={(point) =>
            sites[point.featureId].value > 66
              ? Color.CRIMSON.withAlpha(0.8)
              : sites[point.featureId].value > 33
                ? Color.GOLD.withAlpha(0.8)
                : Color.SKYBLUE.withAlpha(0.8)
          }
          outlineColor={Color.BLACK}
          outlineWidth={1}
          filter={filter}
        >
          {sites.map((site, i) => (
            <BufferPoint key={i} position={site.position} featureId={i} />
          ))}
        </CircleVectorPrimitive>
      </Viewer>
    );
  },
};

/**
 * Several vector primitives can draw the same collection. Here one
 * `BufferPointCollection` is styled twice: a wide translucent halo and a small
 * solid core. Pass `collection` instead of children to share it; the component
 * never destroys a collection it was given, so it is destroyed here.
 */
export const SharedCollection: Story = {
  render: () => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const collection = useMemo(() => {
      const c = new BufferPointCollection({ primitiveCountMax: ring.length });
      // add() writes into a reusable flyweight instead of allocating per point.
      const scratch = new CesiumBufferPointInstance();
      for (const position of ring) c.add({ position }, scratch);
      return c;
    }, []);
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useEffect(() => () => collection.destroy(), [collection]);
    return (
      <Viewer full>
        {camera}
        <CircleVectorPrimitive
          collection={collection}
          radius={18}
          color={Color.CYAN.withAlpha(0.25)}
        />
        <CircleVectorPrimitive
          collection={collection}
          radius={4}
          color={Color.WHITE}
          outlineColor={Color.CYAN}
          outlineWidth={2}
        />
      </Viewer>
    );
  },
};
