# Adding a shader pattern

1. Create a folder `patterns/<name>/` with two files:
   - `vertex.glsl`
   - `fragment.glsl`

   Start by copying `patterns/white/`. The material is a `ShaderMaterial`, so `position`, `uv`, `modelViewMatrix` and `projectionMatrix` are already declared. Declare your own `varying` (like `vUv`) in both files.

2. Register it in `patterns/index.ts`:

   ```ts
   import fooVertex from "./foo/vertex.glsl";
   import fooFragment from "./foo/fragment.glsl";

   export const patterns = {
     white: { ... },
     foo: { vertexShader: fooVertex, fragmentShader: fooFragment },
   };
   ```

3. Add it to the selector in `project-information.json`:

   ```json
   "options": [
     { "value": "white", "label": "White" },
     { "value": "foo", "label": "Foo" }
   ]
   ```

The `value` must match the key used in `patterns`. Pick it in the Pattern dropdown in the side panel. The material remounts on change, so the new shaders compile right away.
