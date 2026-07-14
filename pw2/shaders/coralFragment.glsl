varying vec3 vNormal;
varying vec3 vPosition;
varying float vHeightFactor;

uniform vec3 uColor;

void main() {
    vec3 light = normalize(vec3(1.0, 1.0, 1.0));
    float diffuse = max(0.3, dot(vNormal, light));
    
    vec3 viewDir = normalize(-vPosition);
    vec3 reflectDir = reflect(-light, vNormal);
    float specular = pow(max(0.0, dot(viewDir, reflectDir)), 30.0) * 0.5;
    
    vec3 finalColor = uColor * diffuse + vec3(1.0) * specular;
    gl_FragColor = vec4(finalColor, 1.0);
}
