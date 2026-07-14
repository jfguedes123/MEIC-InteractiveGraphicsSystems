uniform float uTime;
uniform float uSwaySpeed;
uniform float uSwayAmplitude;
uniform float uAnimationOffset;
uniform float uHeight;

varying vec3 vNormal;
varying vec2 vUv;

void main() {
    vec3 pos = position;
    vUv = uv;
    
    float heightFactor = pos.y / uHeight;
    heightFactor = clamp(heightFactor, 0.0, 1.0);
    
    float swayInfluence = heightFactor * heightFactor;
    
    // Primary sine wave in X
    float wave = sin(uTime * uSwaySpeed + uAnimationOffset + heightFactor * 2.0) * uSwayAmplitude * swayInfluence;
    pos.x += wave;
    
    // Secondary subtle wave in Z
    pos.z += sin(uTime * uSwaySpeed * 0.5 + uAnimationOffset + heightFactor) * uSwayAmplitude * 0.3 * swayInfluence;
    
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
