uniform sampler2D tDiffuse;
uniform sampler2D tDepth;
uniform sampler2D tScratches;
uniform sampler2D tCrosshair;
uniform sampler2D tFont; 

uniform float cameraNear;
uniform float cameraFar;
uniform float focusDistance;
uniform float focusRange;
uniform vec2 resolution;
uniform float time;
uniform float scratchStrength;
uniform vec3 uSubPosition; 

varying vec2 vUv;

vec3 applyPeriscopeTint(vec3 color) {
    vec3 tintColor = vec3(1.0, 1.15, 0.7);
    vec3 tinted = color * tintColor;
    tinted *= 1.3;
    tinted = mix(tinted, tinted * vec3(1.1, 1.0, 0.8), 0.3);
    return tinted;
}

float getPeriscopeVignette(vec2 uv) {
    vec2 centered = uv - 0.5;
    float dist = length(centered);
    float circle = smoothstep(0.48, 0.45, dist);
    float ring = smoothstep(0.46, 0.45, dist) - smoothstep(0.48, 0.47, dist);
    return circle + ring * 0.5;
}

vec4 getCrosshairTexture(vec2 uv) {
    vec2 centered = uv - 0.5;
    float maxDist = max(abs(centered.x), abs(centered.y));
    if (maxDist > 0.2) return vec4(0.0);
    vec2 crosshairUv = (centered / 0.2) * 0.5 + 0.5;
    return texture2D(tCrosshair, crosshairUv);
}

float getScanLines(vec2 uv, float time) {
    float scanLine = sin(uv.y * resolution.y * 1.5 + time * 2.0) * 0.03;
    return 1.0 - abs(scanLine);
}

vec4 chromaticAberration(sampler2D tex, vec2 uv) {
    vec2 centered = uv - 0.5;
    float dist = length(centered);
    float aberration = dist * 0.005;
    float r = texture2D(tex, uv - centered * aberration).r;
    float g = texture2D(tex, uv).g;
    float b = texture2D(tex, uv + centered * aberration).b;
    return vec4(r, g, b, 1.0);
}


float sampleFont(int charIndex, vec2 cellUv) {
    if (cellUv.x < 0.0 || cellUv.x > 1.0 || cellUv.y < 0.0 || cellUv.y > 1.0) return 0.0;

    float col = mod(float(charIndex), 16.0);
    float row = 15.0 - floor(float(charIndex) / 16.0); 

    float cellSize = 1.0 / 16.0;
    
    vec2 atlasUv = vec2(
        (col + cellUv.x) * cellSize,
        (row + cellUv.y) * cellSize
    );

    vec4 color = texture2D(tFont, atlasUv);
    
    return color.a; 
}

// Extract specific digit from a number (integer part)
// val: the number (e.g. 123.0)
// place: power of 10 (0=ones, 1=tens, 2=hundreds)
int getDigit(float val, int place) {
    float v = abs(val);
    float divisor = pow(10.0, float(place));
    return int(mod(floor(v / divisor), 10.0));
}

// Renders "Label: +/- 000" 
// screenUv: current pixel UV
// pos: where to draw this text block (in UV space)
// val: the number to print
// labelChar: ASCII code for the label (e.g., 88 for 'X')
float drawCoordinateLine(vec2 screenUv, vec2 pos, float val, int labelChar) {
    float alpha = 0.0;
    
    float aspect = resolution.x / resolution.y;
    vec2 charSize = vec2(0.015, 0.015 * aspect); 
    float spacing = charSize.x * 0.8; 
    
    vec2 currentPos = pos;
    
    vec2 localUv = (screenUv - currentPos) / charSize;
    alpha += sampleFont(labelChar, localUv);
    currentPos.x += spacing;
    
    localUv = (screenUv - currentPos) / charSize;
    alpha += sampleFont(58, localUv);
    currentPos.x += spacing;

    int signChar = (val >= 0.0) ? 43 : 45; // '+' (43) or '-' (45)
    localUv = (screenUv - currentPos) / charSize;
    alpha += sampleFont(signChar, localUv);
    currentPos.x += spacing;
    
    for(int i = 3; i >= 0; i--) {
        int d = getDigit(val, i);
        localUv = (screenUv - currentPos) / charSize;
        alpha += sampleFont(48 + d, localUv);
        currentPos.x += spacing;
    }
    
    return alpha;
}

void main() {
    vec4 color = chromaticAberration(tDiffuse, vUv);
    color.rgb = applyPeriscopeTint(color.rgb);
    float vignette = getPeriscopeVignette(vUv);

    vec2 scratchUv = vUv;
    vec4 scratchSample = texture2D(tScratches, scratchUv);
    float scratchMask = max(scratchSample.a, dot(scratchSample.rgb, vec3(0.333)));
    scratchMask *= vignette;
    color.rgb = mix(color.rgb, color.rgb * (1.0 - scratchMask * 0.45) + scratchSample.rgb * 0.25, scratchStrength);
    
    vec4 crosshairTexture = getCrosshairTexture(vUv);
    float scanLines = getScanLines(vUv, time);
    
    vec2 textOrigin = vec2(0.7, 0.25); 
    float textLayer = 0.0;
    
    textLayer += drawCoordinateLine(vUv, textOrigin, uSubPosition.x, 88); // 'X'
    textLayer += drawCoordinateLine(vUv, textOrigin - vec2(0.0, 0.03), uSubPosition.y, 89); // 'Y'
    textLayer += drawCoordinateLine(vUv, textOrigin - vec2(0.0, 0.06), uSubPosition.z, 90); // 'Z'
    
    vec3 textColor = vec3(1.0, 0.5, 0.2); 
    
    textLayer = clamp(textLayer, 0.0, 1.0);
    color.rgb = mix(color.rgb, textColor, textLayer);
    color.rgb *= vignette;
    color.rgb = mix(color.rgb, vec3(0.0), (1.0 - vignette));
    color.rgb = mix(color.rgb, crosshairTexture.rgb, crosshairTexture.a * 0.9);
    color.rgb *= mix(1.0, scanLines, 0.5);
    
    float noise = fract(sin(dot(vUv * time, vec2(12.9898, 78.233))) * 43758.5453) * 0.03;
    color.rgb += noise;
    float edgeDarken = smoothstep(0.5, 0.0, length(vUv - 0.5));
    color.rgb *= 0.9 + edgeDarken * 0.1;
    
    gl_FragColor = color;
}