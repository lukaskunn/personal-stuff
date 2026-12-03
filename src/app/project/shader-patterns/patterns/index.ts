// To add a pattern:
//  1. create patterns/<name>/vertex.glsl and fragment.glsl
//  2. import them below and add one entry to `patterns`
//  3. add { "value": "<name>", "label": "..." } to the select in project-information.json
import simpleVUvVertex from "./simple_vUv/vertex.glsl";
import simpleVUvFragment from "./simple_vUv/fragment.glsl";
import simpleVUvVertex2 from "./simple_vUv_2/vertex.glsl";
import simpleVUvFragment2 from "./simple_vUv_2/fragment.glsl"
import whiteGradientVertex from "./whiteGradient/vertex.glsl"
import whiteGradientFragment from "./whiteGradient/fragment.glsl"
import whiteGradientVertexVertical from "./whiteGradientVertical/vertex.glsl"
import whiteGradientFragmentVertical from "./whiteGradientVertical/fragment.glsl"
import whiteGradientVertexVerticalInverted from "./whiteGradientVerticalInverted/vertex.glsl"
import whiteGradientFragmentVerticalInverted from "./whiteGradientVerticalInverted/fragment.glsl"
import whiteSmallGradientVertexVertical from "./whiteSmallGradientVertical/vertex.glsl"
import whiteSmallGradientFragmentVertical from "./whiteSmallGradientVertical/fragment.glsl"

export const patterns: Record<string, { vertexShader: string; fragmentShader: string }> = {
  simple_vUv: { vertexShader: simpleVUvVertex, fragmentShader: simpleVUvFragment },
  simple_vUv_2: {vertexShader: simpleVUvVertex2, fragmentShader: simpleVUvFragment2},
  whiteGradient: {vertexShader: whiteGradientVertex, fragmentShader: whiteGradientFragment},
  whiteGradientVertical: {vertexShader: whiteGradientVertexVertical, fragmentShader: whiteGradientFragmentVertical},
  whiteGradientVerticalInverted: {vertexShader: whiteGradientVertexVerticalInverted, fragmentShader: whiteGradientFragmentVerticalInverted},
  whiteSmallGradientVertical: {vertexShader: whiteSmallGradientVertexVertical, fragmentShader: whiteSmallGradientFragmentVertical}
};
