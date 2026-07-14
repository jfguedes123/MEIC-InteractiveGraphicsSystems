uniform float uTime;
uniform vec3 uColor;

varying vec3 vNormal;
varying vec3 vViewPosition;

void main() {
  vec3 normal = normalize(vNormal);
  vec3 viewDir = normalize(vViewPosition);
  
  float fresnel = dot(viewDir, normal);
  fresnel = clamp(1.0 - fresnel, 0.0, 1.0);
  fresnel = pow(fresnel, 2.5);
  
  float pulse = sin(uTime * 2.0) * 0.2 + 0.8;
  
  vec3 finalColor = uColor * fresnel * pulse * 1.5;
  gl_FragColor = vec4(finalColor, fresnel * pulse);
}
