varying vec3 vNormal;
varying vec2 vUv;
uniform vec3 uColor;
uniform sampler2D uMap;

void main() {
    vec3 light1 = normalize(vec3(0.5, 1.0, 0.5));
    vec3 light2 = normalize(vec3(-0.5, 0.5, -0.5));
    
    float diffuse1 = max(dot(vNormal, light1), 0.0);
    float diffuse2 = max(dot(vNormal, light2), 0.0) * 0.3;
    
    vec3 texColor = texture2D(uMap, vUv).rgb;
    vec3 finalColor = texColor * (0.5 + (diffuse1 + diffuse2) * 0.5);

    gl_FragColor = vec4(finalColor, 1.0);
}
