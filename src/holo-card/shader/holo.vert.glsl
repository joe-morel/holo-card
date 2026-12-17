varying vec2 vUv; varying vec3 vN, vV, vT, vB;
void main(){
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.);
  mat3 nm = mat3(modelMatrix);
  vN = normalize(nm * normal);
  vT = normalize(nm * vec3(1., 0., 0.));
  vB = normalize(nm * vec3(0., 1., 0.));
  vV = cameraPosition - wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
