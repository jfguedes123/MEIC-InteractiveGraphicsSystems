varying vec3 vNormal;
varying vec3 vPosition;
varying float vHeightFactor;

uniform float uTime;
uniform float uSwaySpeed;
uniform float uSwayAmplitude;
uniform float uAnimationOffset;

void main() {
    vPosition = position;
    vNormal = normalize(normalMatrix * normal);
    
    float heightNormalized = clamp((position.y + 5.0) / 10.0, 0.0, 1.0);
    vHeightFactor = heightNormalized;
    
    vec3 deformedPosition = position;
    
    if (heightNormalized > 0.01) {
        float baseWave = sin(uTime * uSwaySpeed + uAnimationOffset);
        float detailWave = sin(uTime * uSwaySpeed * 1.8 + uAnimationOffset + heightNormalized * 2.0);
        
        float horizontalSway = (baseWave * 0.6 + detailWave * 0.3) * uSwayAmplitude;
        float verticalSway = sin(uTime * uSwaySpeed * 1.2 + uAnimationOffset) * uSwayAmplitude * 0.4;
        
        float swayFactor = heightNormalized * heightNormalized; // Quadratic for smooth falloff
        deformedPosition.x += horizontalSway * swayFactor * 0.7;
        deformedPosition.y += verticalSway * swayFactor * 0.2;
        deformedPosition.z += horizontalSway * swayFactor * 0.4;
    }
    
    gl_Position = projectionMatrix * modelViewMatrix * vec4(deformedPosition, 1.0);
}
