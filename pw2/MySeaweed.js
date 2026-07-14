import * as THREE from "three";

/**
 * MySeaweed - Underwater seaweed/kelp with shader-based sine-wave swaying animation
 * Uses a single continuous mesh to avoid joint disjointing
 */
class MySeaweed extends THREE.Object3D {
    constructor(app, options = {}) {
        super();
        this.app = app;

        // Seaweed parameters
        this.height = options.height || 2 + Math.random() * 3;
        this.segments = options.segments || Math.floor(12 + Math.random() * 8);
        this.thickness = options.thickness || 0.08 + Math.random() * 0.05;
        this.color = options.color || this.getRandomSeaweedColor();
        this.swaySpeed = options.swaySpeed || 0.3 + Math.random() * 0.4;
        this.swayAmplitude =
            options.swayAmplitude || 0.1 + Math.random() * 0.15;

        this.animationTime = 0;
        this.animationOffset = Math.random() * Math.PI * 2;

        this.seaweedMesh = null;

        this.init();
    }

    /**
     * Initialize seaweed asynchronously
     */
    async init() {
        await this.createSeaweed();
    }

    /**
     * Get random seaweed color (green variations)
     */
    getRandomSeaweedColor() {
        const colors = [
            "#2d5016",
            "#3a6b35",
            "#4a7c59",
            "#5c8d56",
            "#6b9362",
            "#1e4620",
            "#2e5c2e",
            "#3d7c3d",
            "#4d8b57",
            "#5d9a65",
            "#228b22",
            "#32cd32",
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    /**
     * Load shader from external file
     */
    async loadShader(path) {
        const response = await fetch(path);
        return await response.text();
    }

    /**
     * Create single continuous seaweed mesh using LatheGeometry
     */
    async createSeaweed() {
        const points = [];

        for (let i = 0; i <= this.segments; i++) {
            const t = i / this.segments; // 0 to 1
            const radius = this.thickness * (1 - t * 0.6);
            const y = t * this.height;

            points.push(new THREE.Vector2(radius, y));
        }

        const geometry = new THREE.LatheGeometry(points, 8, 0, Math.PI * 2);

        const textureLoader = new THREE.TextureLoader();
        const leafTexture = textureLoader.load("textures/seaweed_texture.jpg");
        leafTexture.colorSpace = THREE.SRGBColorSpace;
        leafTexture.wrapS = THREE.RepeatWrapping;
        leafTexture.wrapT = THREE.RepeatWrapping;
        leafTexture.repeat.set(1, Math.max(1, Math.floor(this.height * 1.5)));
        leafTexture.generateMipmaps = true;
        leafTexture.minFilter = THREE.LinearMipmapLinearFilter;
        leafTexture.magFilter = THREE.LinearFilter;
        const maxAniso =
            this.app &&
            this.app.renderer &&
            this.app.renderer.capabilities &&
            this.app.renderer.capabilities.getMaxAnisotropy
                ? this.app.renderer.capabilities.getMaxAnisotropy()
                : 1;
        leafTexture.anisotropy = Math.min(maxAniso || 1, 8);
        leafTexture.needsUpdate = true;

        const vertexShader = await this.loadShader(
            "shaders/seaweedVertex.glsl"
        );
        const fragmentShader = await this.loadShader(
            "shaders/seaweedFragment.glsl"
        );

        const material = new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader,
            uniforms: {
                uTime: { value: 0 },
                uSwaySpeed: { value: this.swaySpeed },
                uSwayAmplitude: { value: this.swayAmplitude },
                uAnimationOffset: { value: this.animationOffset },
                uColor: { value: new THREE.Color(this.color) },
                uHeight: { value: this.height }, 
                uMap: { value: leafTexture },
            },
            side: THREE.DoubleSide,
            transparent: false,
        });

        material.shadowSide = THREE.DoubleSide;

        this.seaweedMesh = new THREE.Mesh(geometry, material);
        this.seaweedMesh.castShadow = true;
        this.seaweedMesh.receiveShadow = true;

        this.add(this.seaweedMesh);
    }

    /**
     * Update seaweed animation
     */
    update(deltaTime) {
        if (!this.seaweedMesh || !this.seaweedMesh.material.uniforms) {
            return;
        }

        this.animationTime += deltaTime;

        if (this.seaweedMesh && this.seaweedMesh.material.uniforms) {
            this.seaweedMesh.material.uniforms.uTime.value = this.animationTime;
            // Force shadow update for animated mesh
            this.seaweedMesh.material.needsUpdate = true;
            this.seaweedMesh.castShadow = true;
            this.seaweedMesh.receiveShadow = true;
            if (this.seaweedMesh.shadow)
                this.seaweedMesh.shadow.needsUpdate = true;
        }
    }
}

MySeaweed.prototype.isGroup = true;

export { MySeaweed };
