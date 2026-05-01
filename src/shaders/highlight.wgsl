// highlight.wgsl
// Draws an anti-aliased hover highlight marker around a point.
//
// Contract:
// - `@builtin(position)` in the fragment stage is framebuffer-space pixels.
// - The renderer supplies `center` and marker sizes in *device pixels*.

struct Uniforms {
  centerRadiusInner: vec4<f32>,
  borderStyle: vec4<f32>,
  color: vec4<f32>,
  borderColor: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: Uniforms;

struct VSOut {
  @builtin(position) position: vec4<f32>,
};

@vertex
fn vsMain(@builtin(vertex_index) vertexIndex: u32) -> VSOut {
  // Fullscreen triangle.
  // Covers clip-space [-1,1] with 3 verts: (-1,-1), (3,-1), (-1,3)
  let positions = array<vec2<f32>, 3>(
    vec2<f32>(-1.0, -1.0),
    vec2<f32>(3.0, -1.0),
    vec2<f32>(-1.0, 3.0)
  );

  var out: VSOut;
  out.position = vec4<f32>(positions[vertexIndex], 0.0, 1.0);
  return out;
}

fn circleCoverage(distancePx: f32, radiusPx: f32) -> f32 {
  let aa = 1.0; // ~1px antialias band (device pixels)
  return 1.0 - smoothstep(radiusPx - aa, radiusPx + aa, distancePx);
}

fn shapeCoverage(distancePx: f32, outerRadiusPx: f32, innerRadiusPx: f32) -> f32 {
  let outer = circleCoverage(distancePx, outerRadiusPx);
  if (innerRadiusPx <= 0.0) {
    return outer;
  }

  let inner = circleCoverage(distancePx, innerRadiusPx);
  return clamp(outer - inner, 0.0, 1.0);
}

@fragment
fn fsMain(@builtin(position) fragPos: vec4<f32>) -> @location(0) vec4<f32> {
  let center = u.centerRadiusInner.xy;
  let radius = u.centerRadiusInner.z;
  let innerRadius = u.centerRadiusInner.w;
  let borderWidth = max(0.0, u.borderStyle.x);
  let isSolid = u.borderStyle.y > 0.5;
  let d = distance(fragPos.xy, center);

  var fill = 0.0;
  var border = 0.0;

  if (isSolid) {
    let fillRadius = max(0.0, radius - borderWidth);
    fill = circleCoverage(d, fillRadius);
    border = clamp(circleCoverage(d, radius) - fill, 0.0, 1.0);
  } else {
    let fillShape = shapeCoverage(d, radius, innerRadius);
    let outlineShape = shapeCoverage(d, radius + borderWidth, max(0.0, innerRadius - borderWidth));
    fill = fillShape;
    border = clamp(outlineShape - fillShape, 0.0, 1.0);
  }

  let cover = max(fill, border);
  if (cover <= 0.0) {
    discard;
  }

  // Blend between border and marker color based on relative coverage,
  // then apply total coverage as alpha.
  let t = clamp(select(0.0, fill / cover, cover > 0.0), 0.0, 1.0);
  let rgb = mix(u.borderColor.rgb, u.color.rgb, t);
  let a = mix(u.borderColor.a, u.color.a, t) * cover;
  return vec4<f32>(rgb, a);
}

