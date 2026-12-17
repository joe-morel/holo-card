// Holographic card shader: a diffraction grating model.
//
// Real foil is aluminium with grooves about 1 micron apart. Light of wavelength λ
// leaves at order m when  (v + l)·g = m·λ / d  (v: towards the eye, l: towards the
// lamp, g: groove direction, d: groove spacing). So at every pixel we compute
// λ = d·((v+l)·g)/m and convert it to color with the analytic fit of Wyman, Sloan
// and Shirley to the CIE 1931 functions. The rainbow is not a gradient: it comes
// from the physics, which is why it moves like a real card when tilted.
//
// Photo layers (cutout mask):
//   background → full foil + glitter, moves the most (far away)
//   portrait   → grating rotated 90°, medium foil, moves less
//   player     → almost no foil, pops towards you, own iridescent rim and shadow

varying vec2 vUv; varying vec3 vN, vV, vT, vB;
uniform sampler2D uFace, uMask, uPhoto, uBg, uMid, uLayers;
uniform float uTime, uInt, uMode, uHasPhoto, uHasLayers;
uniform vec2 uTilt, uPhotoScale;
uniform vec3 uL1, uL2, uStrip;

float h12(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h22(vec2 p){ float n = h12(p); return vec2(n, h12(p + n * 17.13 + 3.7)); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + vec2(1, 1)), f.x), f.y);
}

// CIE 1931 (multi-lobe fit by Wyman, Sloan and Shirley, 2013) → linear sRGB
float lobe(float x, float mu, float s1, float s2){ float t = (x - mu) / (x < mu ? s1 : s2); return exp(-.5 * t * t); }
vec3 cmf(float l){
  float X = 1.056 * lobe(l, 599.8, 37.9, 31.0) + .362 * lobe(l, 442.0, 16.0, 26.7) - .065 * lobe(l, 501.1, 20.4, 26.2);
  float Y = .821 * lobe(l, 568.8, 46.9, 40.5) + .286 * lobe(l, 530.9, 16.3, 31.1);
  float Z = 1.217 * lobe(l, 437.0, 11.8, 36.0) + .681 * lobe(l, 459.0, 26.0, 13.8);
  return max(mat3(3.2406, -.9689, .0557, -1.5372, 1.8758, -.2040, -.4986, .0415, 1.0570) * vec3(X, Y, Z), 0.);
}

// One lamp over a grating: it shines only where the grooves act as a mirror along their
// length (perpendicular component ≈ 0, width = lamp size). The color comes from λ.
vec3 grating(vec3 L, vec3 V, vec3 N, vec3 g, float pitch, float sigma){
  vec3 s = L + V;
  vec3 gp = normalize(cross(N, g));
  float w = dot(s, gp);
  float along = exp(-w * w / (sigma * sigma));
  float u = abs(dot(s, g));
  vec3 c = cmf(pitch * u) + cmf(pitch * u * .5) * .45;
  return c * along;
}

// Procedural photo studio for the metal and clear coat reflections
vec3 studio(vec3 r){
  vec3 c = mix(vec3(.05, .05, .07), vec3(.55, .58, .66), smoothstep(-.3, .9, r.y));
  c += vec3(1.5, 1.38, 1.2) * smoothstep(.22, .0, abs(r.x + .42)) * smoothstep(-.1, .3, r.y) * smoothstep(1., .55, r.y);
  c += vec3(.55, .72, 1.25) * smoothstep(.14, .0, abs(r.x - .62)) * smoothstep(-.5, .1, r.y);
  c += vec3(1.1) * smoothstep(.06, .0, abs(r.y - .62)) * smoothstep(.6, .0, abs(r.x));
  return c;
}

void pattern(vec2 uv, out float ang, out float pitch, out float edge){
  edge = 0.;
  if(uMode < .5){            // Prisma: red lineal ondulada (rainbow rare)
    ang = .55 + 1.1 * vnoise(uv * vec2(1.3, 1.8)) + .3 * vnoise(uv * 6.);
    pitch = 1000.;
  } else if(uMode < 1.5){    // Galaxia: discos, cada uno con su red
    // two scales of discs with random sizes and positions, so no visible grid
    ang = .5 + .8 * vnoise(uv * 2.); pitch = 1100.;
    for(int k = 0; k < 2; k++){
      vec2 sc = k == 0 ? vec2(6., 8.4) : vec2(14., 19.6);
      vec2 g = uv * sc + float(k) * 7.3; vec2 id = floor(g), f = fract(g) - .5; vec2 r = h22(id + float(k) * 31.);
      float rad = mix(.12, .36, h12(id + 4.4));
      float disc = smoothstep(rad, rad - .05, length(f - (r - .5) * (.9 - rad * 2.))) * step(.45, r.x);
      ang = mix(ang, r.y * 6.2831, disc);
      pitch = mix(pitch, 750. + 800. * r.x, disc);
      edge = max(edge, disc * .6);
    }
  } else {                    // Oro: hielo quebrado (voronoi), cada esquirla con su red
    vec2 p = uv * vec2(6., 8.4); vec2 i = floor(p), f = fract(p);
    float d1 = 8., d2 = 8.; vec2 cid = vec2(0.);
    for(int y = -1; y <= 1; y++) for(int x = -1; x <= 1; x++){
      vec2 o = vec2(float(x), float(y)); vec2 rr = o + h22(i + o) - f; float d = dot(rr, rr);
      if(d < d1){ d2 = d1; d1 = d; cid = i + o; } else if(d < d2){ d2 = d; }
    }
    vec2 r = h22(cid + 2.); ang = r.x * 6.2831; pitch = 750. + 900. * r.y;
    edge = 1. - smoothstep(0., .05, sqrt(d2) - sqrt(d1));
  }
}

void main(){
  vec3 N = normalize(vN); if(!gl_FrontFacing) N = -N;
  vec3 V = normalize(vV);
  vec3 L1 = normalize(uL1), L2 = normalize(uL2);
  vec3 H1 = normalize(L1 + V);
  float ndv = clamp(dot(N, V), 0., 1.);
  vec3 R = reflect(-V, N);

  vec4 face = texture2D(uFace, vUv);
  vec4 m = texture2D(uMask, vUv);

  // ---- layered photo with parallax ----
  vec3 base = face.rgb;
  float layW = 1.;       // how much foil the photo gets at this pixel
  float layMid = 0., layFg = 0., rim = 0.;
  if(uHasPhoto > .5){
    vec2 p0 = (vUv - .5) * uPhotoScale * .94 + .5;
    vec2 t2 = vec2(-uTilt.x, uTilt.y);
    vec2 oB = t2 * .040, oM = t2 * .020, oF = t2 * -.006;
    vec3 ph;
    if(uHasLayers > .5){
      vec3 bg = texture2D(uBg, p0 + oB).rgb;
      vec3 md = texture2D(uMid, p0 + oM).rgb;
      layMid = texture2D(uLayers, p0 + oM).r;
      layFg = texture2D(uLayers, p0 + oF).g;
      float sh = texture2D(uLayers, p0 + oF + vec2(.012, -.016) + t2 * .01).g;
      ph = mix(bg, md, layMid) * (1. - sh * .5 * (1. - layFg));
      ph = mix(ph, texture2D(uPhoto, p0 + oF).rgb, layFg);
      float d = .0016;
      rim = abs(texture2D(uLayers, p0 + oF + vec2(d, 0.)).g - texture2D(uLayers, p0 + oF - vec2(d, 0.)).g)
          + abs(texture2D(uLayers, p0 + oF + vec2(0., d)).g - texture2D(uLayers, p0 + oF - vec2(0., d)).g);
      layW = mix(mix(1., .55, layMid), .12, layFg);
    } else {
      ph = texture2D(uPhoto, p0 + oB * .4).rgb;
    }
    base = mix(ph, face.rgb, face.a);
    layW = mix(layW, 1., face.a);
    rim *= 1. - smoothstep(0., .35, face.a);
  }
  float lum = dot(base, vec3(.299, .587, .114));

  // ---- diffraction ----
  float ang, pitch, edge;
  pattern(vUv, ang, pitch, edge);
  ang += layMid * (1. - layFg) * 1.5708;              // the portrait uses another grating, so it flashes at another angle
  vec3 g = normalize(vT * cos(ang) + vB * sin(ang));
  vec3 lamp = vec3(1., .96, .9);
  vec3 dif = (grating(normalize(L1 - uStrip * .5), V, N, g, pitch, .16)
            + grating(L1, V, N, g, pitch, .16)
            + grating(normalize(L1 + uStrip * .5), V, N, g, pitch, .16)) * (1. / 3.) * lamp
           + grating(L2, V, N, g, pitch, .22) * .45 * vec3(.85, .92, 1.1)
           + grating(V, V, N, g, pitch, .9) * .12;   // diffuse ambient light of the room
  float gold = step(1.5, uMode);
  dif = mix(dif, vec3(1., .74, .33) * dot(dif, vec3(.4)) * 1.7, gold * .6);
  dif *= 1. + edge * .35;

  float foil = m.r * layW * uInt;
  vec3 col = base * (1. - foil * .28);
  col += dif * foil * (.2 + .8 * smoothstep(.04, .75, lum)) * 1.05;

  // ---- gold frame metal: reflects the studio ----
  vec3 env = studio(R);
  col = mix(col, base * (.25 + env * .95) + dif * .3 * uInt, m.g * .85);

  // ---- glitter: each flake has its own grating and its own tilt ----
  float dens = m.b * layW * (uMode > .5 && uMode < 1.5 ? 1. : .6);
  vec2 sg = vUv * vec2(120., 168.); vec2 sid = floor(sg), sf = fract(sg) - .5;
  vec2 sr = h22(sid);
  vec3 dl = normalize(vec3((sr - .5) * 1.6, 1.));
  vec3 dw = normalize(vT * dl.x + vB * dl.y + N * dl.z);
  float flash = pow(max(dot(dw, H1), 0.), 500.) * step(h12(sid + 9.1), dens);
  float shape = smoothstep(.34, 0., length(sf - (h22(sid + 5.3) - .5) * .45));
  vec3 flakeG = normalize(vT * cos(sr.y * 6.28) + vB * sin(sr.y * 6.28));
  vec3 flakeC = cmf(900. * abs(dot(L1 + V, flakeG))) + .35;
  col += flakeC * flash * shape * 2.6 * clamp(uInt, 0., 1.4);

  // ---- iridescent rim of the cut-out player ----
  // the rim only lights up when the light grazes it, like a metallic edge
  float rimFlash = pow(.5 + .5 * sin(dot(R.xy, vec2(3.1, 2.2)) * 4. + vUv.y * 9.), 3.);
  vec3 rimC = cmf(460. + 200. * fract(dot(R.xy, vec2(.9, .6)) + vUv.y * .7)) + .25;
  col += rimC * clamp(rim * 1.2, 0., 1.) * (.12 + .5 * rimFlash) * clamp(uInt, 0., 1.2);

  // ---- glossy lamination (clear coat) ----
  float fres = .04 + .96 * pow(1. - ndv, 5.);
  col += env * fres * .22;
  col += vec3(1., .97, .92) * pow(max(dot(N, H1), 0.), 220.) * .55;

  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
