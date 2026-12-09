import { render, waitFor } from "@testing-library/react";
import type { CircleVectorPrimitive as CesiumCircleVectorPrimitive } from "cesium";
import {
  BufferPointCollection,
  Cartesian3,
  Color,
  PrimitiveCollection,
} from "cesium";
import { createRef } from "react";
import type { TypeEqual } from "ts-expect";
import { expectType } from "ts-expect";
import { expect, it, vi } from "vitest";

import BufferPoint from "../BufferPoint";
import type { CesiumComponentRef, UnusedCesiumProps } from "../core";
import { Provider } from "../core";

import CircleVectorPrimitive from "./CircleVectorPrimitive";
import type {
  CircleVectorPrimitiveOtherProps,
  CircleVectorPrimitiveProps,
} from "./CircleVectorPrimitive";

// Unused prop check
type UnusedProps = UnusedCesiumProps<
  CesiumCircleVectorPrimitive,
  Omit<
    CircleVectorPrimitiveProps,
    // Construct-only props: `collection` is readonly on the Cesium class, and
    // the other two configure the collection the component creates.
    | keyof CircleVectorPrimitiveOtherProps
    | "collection"
    | "primitiveCountMax"
    | "allowPicking"
  >
>;

expectType<TypeEqual<never, UnusedProps>>(true);

// A stable context value, as a real Viewer provides; a fresh object per render
// would make the core treat it as a recreated parent and rebuild the primitive.
const createContext = () => ({
  primitiveCollection: new PrimitiveCollection(),
});

it("creates and owns a collection filled from BufferPoint children", async () => {
  const context = createContext();
  const ref = createRef<CesiumComponentRef<CesiumCircleVectorPrimitive>>();
  const { unmount } = render(
    <Provider value={context}>
      <CircleVectorPrimitive ref={ref} primitiveCountMax={2} radius={8}>
        <BufferPoint position={Cartesian3.fromDegrees(0, 0)} />
        <BufferPoint position={Cartesian3.fromDegrees(1, 1)} />
      </CircleVectorPrimitive>
    </Provider>,
  );
  await waitFor(() =>
    expect(ref.current?.cesiumElement?.collection.primitiveCount).toBe(2),
  );
  const element = ref.current?.cesiumElement;
  if (!element) throw new Error("primitive was not created");
  const collection = element.collection;
  expect(context.primitiveCollection.contains(element)).toBe(true);
  // The owned collection is drawn only through the vector primitive.
  expect(context.primitiveCollection.contains(collection)).toBe(false);
  expect(element.radius).toBe(8);

  // BufferPrimitiveCollection.destroy() frees its resources but, unlike most
  // Cesium objects, never flips isDestroyed(), so observe the call instead.
  const destroyCollection = vi.spyOn(collection, "destroy");

  // The core destroys elements one microtask after unmount.
  unmount();
  await waitFor(() => expect(element.isDestroyed()).toBe(true));
  expect(destroyCollection).toHaveBeenCalledOnce();
});

it("draws a collection passed in without destroying it", async () => {
  const context = createContext();
  const collection = new BufferPointCollection({ primitiveCountMax: 1 });
  const ref = createRef<CesiumComponentRef<CesiumCircleVectorPrimitive>>();
  const { unmount } = render(
    <Provider value={context}>
      <CircleVectorPrimitive ref={ref} collection={collection} />
    </Provider>,
  );
  await waitFor(() => expect(ref.current?.cesiumElement).toBeDefined());
  const element = ref.current?.cesiumElement;
  expect(element?.collection).toBe(collection);
  const destroyCollection = vi.spyOn(collection, "destroy");

  unmount();
  await waitFor(() => expect(element?.isDestroyed()).toBe(true));
  expect(destroyCollection).not.toHaveBeenCalled();
});

it("updates style props in place", async () => {
  const context = createContext();
  const ref = createRef<CesiumComponentRef<CesiumCircleVectorPrimitive>>();
  const radiusByFeature = () => 12;
  const ui = (color: Color) => (
    <Provider value={context}>
      <CircleVectorPrimitive
        ref={ref}
        primitiveCountMax={1}
        color={color}
        radius={radiusByFeature}
      />
    </Provider>
  );

  const { rerender } = render(ui(Color.RED));
  await waitFor(() => expect(ref.current?.cesiumElement).toBeDefined());
  const element = ref.current?.cesiumElement;
  expect(element?.color).toEqual(Color.RED);
  expect(element?.radius).toBe(radiusByFeature);

  rerender(ui(Color.BLUE));
  await waitFor(() =>
    expect(ref.current?.cesiumElement?.color).toEqual(Color.BLUE),
  );
  expect(ref.current?.cesiumElement).toBe(element);
});
