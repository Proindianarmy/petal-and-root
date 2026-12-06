import { Color, ShaderMaterial, Vector2, Vector3 } from 'three'

/**
 * Shared GLSL for every particle, filament and link in the garden.
 * Petals open, leaves sway, the pointer parts the particles, and a click
 * sends a ripple through the surface. All of it runs on the GPU.
 */
const COMMON_VERT = /* glsl */ `
uniform float uTime;
uniform float uReveal;
uniform float uDelay;
uniform float uOpen;
uniform float uBreeze;
uniform float uScatter;
uniform float uGrow;
uniform vec3 uPointerW;
uniform float uPointerR;
uniform float uPointerOn;
uniform vec3 uRippleO;
uniform float uRippleT;
uniform float uRippleA;
uniform vec2 uBottom;

float hash11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
vec3 hash31(float p){
  vec3 q = fract(vec3(p) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yxz + 33.33);
  return fract((q.xxy + q.yxx) * q.zyx);
}

// Returns world-space displaced position; writes reveal progress.
vec3 deform(vec3 p, vec3 n, float seed, float flex, float order, float openW, out float prog){
  // petals opening: flare outwards and lower a little
  float o = uOpen * openW;
  p.xz *= 1.0 + o * 0.22;
  p.y -= o * 0.16 * length(p.xz);

  // appearance: particles gather from a loose cloud
  float t = uReveal * 1.8 - uDelay - order * 0.8;
  prog = clamp(t * 2.0, 0.0, 1.0);
  float inv = 1.0 - prog;
  vec3 r = hash31(seed * 91.7) * 2.0 - 1.0;
  float ang = inv * 2.4 * (hash11(seed * 7.1) - 0.5);
  float cs = cos(ang), sn = sin(ang);
  vec3 sc = vec3(r.x * cs - r.z * sn, r.y + 0.35, r.x * sn + r.z * cs);
  p += sc * inv * inv * inv * 1.6 * uScatter;

  // breeze
  float tt = uTime;
  vec3 w = vec3(
    sin(tt * 0.8 + p.y * 1.7 + seed * 0.9),
    sin(tt * 0.6 + p.x * 1.3 + 1.7),
    cos(tt * 0.7 + p.y * 1.1 + p.z * 0.9)
  ) * 0.04 * flex * uBreeze;
  w += vec3(sin(tt * 2.3 + seed * 40.0), cos(tt * 1.9 + seed * 23.0), sin(tt * 2.7 + seed * 11.0)) * 0.006 * flex * uBreeze;
  p += w;

  vec4 wp = modelMatrix * vec4(p, 1.0);

  // pointer parts the particles
  vec3 d = wp.xyz - uPointerW;
  float dist = length(d);
  float f = uPointerOn * exp(-(dist * dist) / (uPointerR * uPointerR));
  wp.xyz += (d / (dist + 1e-4)) * f * 0.28 * (0.35 + flex);

  // click ripple travelling through the surface
  float rd = length(wp.xyz - uRippleO);
  float rw = exp(-pow((rd - uRippleT * 3.2) / 0.55, 2.0)) * uRippleA * exp(-uRippleT * 1.1);
  wp.xyz += normalize(mat3(modelMatrix) * n + 1e-5) * rw * 0.22;

  return wp.xyz;
}
`

const POINT_VERT = /* glsl */ `
${COMMON_VERT}
uniform float uPointScale;
uniform float uSize;
uniform float uSizeGamma;
uniform float uFocus;
uniform float uDof;
uniform float uFade;

attribute vec3 aColor;
attribute vec4 aA;
attribute vec2 aB;

varying vec3 vColor;
varying vec3 vN;
varying vec3 vV;
varying float vAlpha;
varying float vSide;
varying float vDepth;
varying float vGlint;

void main(){
  float prog;
  vec3 wp = deform(position, normal, aA.x, aA.z, aA.w, aB.x, prog);
  vec4 mv = viewMatrix * vec4(wp, 1.0);
  gl_Position = projectionMatrix * mv;
  float depth = max(0.05, -mv.z);
  vDepth = depth;

  float objScale = length(modelMatrix[0].xyz);
  float coc = abs(depth - uFocus) / uFocus * uDof;
  float size = uSize * aA.y * objScale * uPointScale / pow(depth, uSizeGamma);
  size *= (0.35 + 0.65 * prog) * (1.0 + coc * 2.5);
  gl_PointSize = size;
  if (aA.w > uGrow + 0.0 && uGrow < 1.5) gl_PointSize = 0.0;

  vColor = aColor;
  vSide = aB.y;
  vN = normalize(mat3(viewMatrix * modelMatrix) * normal);
  vV = normalize(-mv.xyz);
  float facing = dot(vN, vV) * (aB.y == 0.0 ? 1.0 : aB.y);
  float cull = aB.y == 0.0 ? 1.0 : smoothstep(-0.38, 0.12, facing);
  float bf = smoothstep(uBottom.x, uBottom.y, wp.y);
  vAlpha = prog * uFade * cull * bf / (1.0 + coc * coc * 5.0);
  vGlint = hash11(aA.x * 53.0);
}
`

const POINT_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform vec3 uFill;
uniform vec3 uTint;
uniform float uFocus;
uniform float uSpec;
uniform float uExposure;
uniform float uSpark;

varying vec3 vColor;
varying vec3 vN;
varying vec3 vV;
varying float vAlpha;
varying float vSide;
varying float vDepth;
varying float vGlint;

void main(){
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(c, c);
  if (r2 > 1.0) discard;
  float h = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  if (h > vAlpha) discard;

  vec3 N = normalize(vN);
  vec3 V = normalize(vV);
  float s = vSide == 0.0 ? (dot(N, V) >= 0.0 ? 1.0 : -1.0) : vSide;
  N *= s;

  vec3 L = normalize(uLightDir);
  float ndl = dot(N, L);
  float diff = max(ndl, 0.0);
  float wrap = clamp(ndl * 0.5 + 0.5, 0.0, 1.0);
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0), 26.0) * uSpec;
  float rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);
  // translucency: light glowing through thin petals
  float trans = pow(clamp(dot(-N, L) * 0.5 + 0.5, 0.0, 1.0), 2.0) * 0.28;

  vec3 col = vColor * (uFill + uLightColor * (0.55 * diff + 0.45 * wrap) + trans);
  col += vec3(1.0, 0.93, 0.88) * spec;
  col += vColor * rim * 0.28;
  // soft round bead: darker rim, brighter heart
  col *= mix(0.62, 1.12, smoothstep(1.0, 0.1, r2));
  // sparse glints
  col += step(0.985, vGlint) * uSpark * vec3(1.0, 0.9, 0.8) * (1.0 - r2);
  // atmosphere: distant particles recede
  col *= mix(1.0, 0.62, smoothstep(uFocus * 1.1, uFocus * 2.4, vDepth));
  col *= uTint * uExposure;
  gl_FragColor = vec4(col, 1.0);
}
`

const LINE_VERT = /* glsl */ `
${COMMON_VERT}
uniform float uFade;
attribute vec4 aColor;
attribute vec4 aA;
attribute vec2 aB;
varying vec4 vColor;
void main(){
  float prog;
  vec3 wp = deform(position, vec3(0.0, 1.0, 0.0), aA.x, aA.z, aA.w, aB.x, prog);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  float bf = smoothstep(uBottom.x, uBottom.y, wp.y);
  vColor = vec4(aColor.rgb, aColor.a * prog * uFade * bf);
}
`

const LINE_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uTint;
uniform float uExposure;
varying vec4 vColor;
void main(){
  gl_FragColor = vec4(vColor.rgb * uTint * uExposure, vColor.a);
}
`

export interface SharedUniforms {
  uTime: { value: number }
  uBreeze: { value: number }
  uPointScale: { value: number }
  uLightDir: { value: Vector3 }
  uPointerW: { value: Vector3 }
  uPointerOn: { value: number }
  uFocus: { value: number }
}

/** uniforms every material in a view shares by reference */
export function makeShared(): SharedUniforms {
  return {
    uTime: { value: 0 },
    uBreeze: { value: 1 },
    uPointScale: { value: 800 },
    uLightDir: { value: new Vector3(0.45, 0.8, 0.6) },
    uPointerW: { value: new Vector3(0, 0, 100) },
    uPointerOn: { value: 0 },
    uFocus: { value: 12 },
  }
}

export interface MaterialOpts {
  size?: number
  sizeGamma?: number
  dof?: number
  spec?: number
  exposure?: number
  fill?: [number, number, number]
  light?: [number, number, number]
  spark?: number
  bottom?: [number, number]
  grow?: number
  tint?: [number, number, number]
}

function baseUniforms(sh: SharedUniforms, o: MaterialOpts) {
  return {
    uTime: sh.uTime,
    uBreeze: sh.uBreeze,
    uPointScale: sh.uPointScale,
    uLightDir: sh.uLightDir,
    uPointerW: sh.uPointerW,
    uPointerOn: sh.uPointerOn,
    uFocus: sh.uFocus,
    uPointerR: { value: 1.3 },
    uReveal: { value: 1 },
    uDelay: { value: 0 },
    uOpen: { value: 0.3 },
    uScatter: { value: 1 },
    uGrow: { value: 99 },
    uRippleO: { value: new Vector3() },
    uRippleT: { value: 99 },
    uRippleA: { value: 0 },
    uBottom: { value: new Vector2(...(o.bottom ?? [-99, -98])) },
    uFade: { value: 1 },
    uTint: { value: new Color(...(o.tint ?? [1, 1, 1])) },
    uExposure: { value: o.exposure ?? 1 },
  }
}

export function makePointMaterial(sh: SharedUniforms, o: MaterialOpts = {}) {
  return new ShaderMaterial({
    vertexShader: POINT_VERT,
    fragmentShader: POINT_FRAG,
    uniforms: {
      ...baseUniforms(sh, o),
      uSize: { value: o.size ?? 0.0105 },
      uSizeGamma: { value: o.sizeGamma ?? 0.92 },
      uDof: { value: o.dof ?? 0 },
      uSpec: { value: o.spec ?? 0.35 },
      uFill: { value: new Color(...(o.fill ?? [0.34, 0.3, 0.34])) },
      uLightColor: { value: new Color(...(o.light ?? [0.95, 0.9, 0.86])) },
      uSpark: { value: o.spark ?? 0.5 },
    },
    transparent: false,
    depthWrite: true,
    depthTest: true,
  })
}

export function makeLineMaterial(sh: SharedUniforms, o: MaterialOpts = {}) {
  return new ShaderMaterial({
    vertexShader: LINE_VERT,
    fragmentShader: LINE_FRAG,
    uniforms: baseUniforms(sh, o),
    transparent: true,
    depthWrite: false,
    depthTest: true,
  })
}
