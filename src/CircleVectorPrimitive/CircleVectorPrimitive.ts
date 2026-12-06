import {
  BufferPointCollection as CesiumBufferPointCollection,
  CircleVectorPrimitive as CesiumCircleVectorPrimitive,
} from "cesium";
import type { ReactNode } from "react";

import type { PickCesiumProps } from "../core";
import {
  createCesiumComponent,
  destroyPrimitiveCollectionChild,
} from "../core";

/*
@summary
`CircleVectorPrimitive` draws the points of a `BufferPointCollection` as screen-space circles with a fill and an outline (experimental).
It can have `BufferPoint` components as children.

Each style prop (`radius`, `color`, `outlineColor`, `outlineWidth`) takes either one value for every point,
or a callback that receives a `BufferPoint` and returns the value for that point. `filter` decides per point whether it is drawn.
Callback results are cached by Cesium: after changing data a callback reads, call `makeStyleDirty()` on the `cesiumElement`.

Without a `collection` prop, the component creates its own `BufferPointCollection`, fills it from its `BufferPoint` children,
and destroys it on unmount. Pass `collection` to style points you already manage; several `CircleVectorPrimitive`s can draw
the same collection with different styles. A collection passed in is never destroyed by this component, and it should not
also be added to the scene (for example with a `BufferPointCollection` component), or its points are drawn twice.

Note: This API is experimental in Cesium (1.148+) and subject to change without standard deprecation.
*/

/*
@scope
Inside [Viewer](/components/Viewer) or [CesiumWidget](/components/CesiumWidget) component.
A CircleVectorPrimitive object will be attached to the PrimitiveCollection of the Viewer or CesiumWidget.
*/

export type CircleVectorPrimitiveCesiumProps = PickCesiumProps<
  CesiumCircleVectorPrimitive,
  typeof cesiumProps
>;

export type CircleVectorPrimitiveConstructorProps = {
  /**
   * The points to draw. When omitted, the component creates and owns a
   * collection filled from its `BufferPoint` children. Fixed at creation time;
   * changing it re-creates the primitive.
   */
  collection?: CesiumBufferPointCollection;
  /**
   * Maximum number of points of the collection the component creates. Ignored
   * when `collection` is passed. Fixed at creation time.
   */
  primitiveCountMax?: number;
  /**
   * Whether points of the collection the component creates can be picked with
   * `scene.pick`. Ignored when `collection` is passed. Fixed at creation time.
   */
  allowPicking?: boolean;
};

export type CircleVectorPrimitiveOtherProps = {
  children?: ReactNode;
};

export type CircleVectorPrimitiveProps = CircleVectorPrimitiveCesiumProps &
  CircleVectorPrimitiveConstructorProps &
  CircleVectorPrimitiveOtherProps;

const cesiumProps = [
  "show",
  "radius",
  "color",
  "outlineColor",
  "outlineWidth",
  "filter",
  "blendOption",
] as const;

const cesiumReadonlyProps = [
  "collection",
  "primitiveCountMax",
  "allowPicking",
] as const;

/** The collection the component created itself, if any; destroyed with the primitive. */
type State = { ownedCollection?: CesiumBufferPointCollection };

const CircleVectorPrimitive = createCesiumComponent<
  CesiumCircleVectorPrimitive,
  CircleVectorPrimitiveProps,
  State
>({
  name: "CircleVectorPrimitive",
  create(context, props) {
    if (!context.primitiveCollection) return;
    const ownedCollection = props.collection
      ? undefined
      : new CesiumBufferPointCollection({
          primitiveCountMax: props.primitiveCountMax,
          allowPicking: props.allowPicking,
        });
    const element = new CesiumCircleVectorPrimitive({
      collection:
        props.collection ?? (ownedCollection as CesiumBufferPointCollection),
      show: props.show,
      radius: props.radius,
      color: props.color,
      outlineColor: props.outlineColor,
      outlineWidth: props.outlineWidth,
      filter: props.filter,
      blendOption: props.blendOption,
    });
    context.primitiveCollection.add(element);
    return [element, { ownedCollection }];
  },
  destroy(element, context, _wrapperRef, state) {
    // Cesium's destroy() releases only the primitive's GPU resources and leaves
    // the collection intact, so a collection the component created is destroyed
    // here. A collection passed in by the user is left alone.
    destroyPrimitiveCollectionChild(element, context);
    const owned = state?.ownedCollection;
    if (owned && !owned.isDestroyed()) {
      owned.destroy();
    }
  },
  provide(element) {
    return {
      bufferPointCollection: element.collection,
    };
  },
  cesiumProps,
  cesiumReadonlyProps,
});

export default CircleVectorPrimitive;
