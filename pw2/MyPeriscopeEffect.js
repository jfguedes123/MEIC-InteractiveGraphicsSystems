import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";

/**
 * MyPeriscopeEffect - Implements a periscope visual effect with depth of field, scratches, and overlays
 * Uses EffectComposer for post-processing
 */
class MyPeriscopeEffect {
    constructor(renderer, scene, camera) {
        this.renderer = renderer;
        this.scene = scene;
        this.camera = camera;
        this.enabled = false;
        this.composer = null;
        this.renderPass = null;
        this.bokehPass = null;
        this.periscopePass = null;
        this.depthTarget = null;
        this.initialized = false;

        this.submarine = null;
        this.scratchTexture = null;
        this.crosshairTexture = null;
        this.fontTexture = null; // New

        this.params = {
            time: 0.0,
            scratchStrength: 0.35,
        };
    }

    async init() {
        this.depthTarget = new THREE.WebGLRenderTarget(
            window.innerWidth,
            window.innerHeight,
            {
                minFilter: THREE.LinearFilter,
                magFilter: THREE.LinearFilter,
                format: THREE.RGBAFormat,
                stencilBuffer: false,
            }
        );

        const vertexShader = await this.loadShader(
            "shaders/periscopeVertex.glsl"
        );
        const fragmentShader = await this.loadShader(
            "shaders/periscopeFragment.glsl"
        );

        const periscopeShader = {
            uniforms: {
                tDiffuse: { value: null },
                tDepth: { value: null },
                tScratches: { value: null },
                tCrosshair: { value: null },
                tFont: { value: null }, // New Uniform
                cameraNear: { value: this.camera.near },
                cameraFar: { value: this.camera.far },
                resolution: {
                    value: new THREE.Vector2(
                        window.innerWidth,
                        window.innerHeight
                    ),
                },
                time: { value: 0.0 },
                scratchStrength: { value: this.params.scratchStrength },
                uSubPosition: { value: new THREE.Vector3(0, 0, 0) }, // New Uniform
            },
            vertexShader: vertexShader,
            fragmentShader: fragmentShader,
        };

        this.composer = new EffectComposer(this.renderer);

        // 1. Render Pass
        this.renderPass = new RenderPass(this.scene, this.camera);
        this.composer.addPass(this.renderPass);

        // 2. Bokeh Pass
        this.bokehPass = new BokehPass(this.scene, this.camera, {
            focus: 500.0,
            aperture: 0.0001,
            maxblur: 0.01,
            width: window.innerWidth,
            height: window.innerHeight,
        });
        this.composer.addPass(this.bokehPass);

        this.periscopePass = new ShaderPass(periscopeShader);
        this.periscopePass.renderToScreen = true;
        this.composer.addPass(this.periscopePass);

        this.loadScratchTexture();
        this.loadCrosshairTexture();
        this.loadFontTexture();

        this.createDepthMaterial();
        this.renderDepth();

        if (this.periscopePass && this.periscopePass.uniforms) {
            this.periscopePass.uniforms.tDepth.value = this.depthTarget.texture;
        }

        this.initialized = true;
    }

    createDepthMaterial() {
        this.depthMaterial = new THREE.MeshDepthMaterial();
        this.depthMaterial.depthPacking = THREE.RGBADepthPacking;
        this.depthMaterial.blending = THREE.NoBlending;
    }

    async loadShader(path) {
        const response = await fetch(path);
        if (!response.ok)
            throw new Error(`HTTP error! status: ${response.status}`);
        return await response.text();
    }

    loadScratchTexture() {
        const loader = new THREE.TextureLoader();
        loader.load("textures/lens_scratch.jpg", (texture) => {
            texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
            texture.minFilter = THREE.LinearFilter;
            this.scratchTexture = texture;
            if (this.periscopePass)
                this.periscopePass.uniforms.tScratches.value = texture;
        });
    }

    loadCrosshairTexture() {
        const loader = new THREE.TextureLoader();
        loader.load("textures/crosshair.png", (texture) => {
            texture.minFilter = THREE.LinearFilter;
            this.crosshairTexture = texture;
            if (this.periscopePass)
                this.periscopePass.uniforms.tCrosshair.value = texture;
        });
    }

    loadFontTexture() {
        const loader = new THREE.TextureLoader();
        loader.load("textures/font.png", (texture) => {
            texture.magFilter = THREE.NearestFilter;
            texture.minFilter = THREE.NearestFilter;
            this.fontTexture = texture;
            if (this.periscopePass)
                this.periscopePass.uniforms.tFont.value = texture;
        });
    }

    renderDepth() {
        const originalOverride = this.scene.overrideMaterial;
        this.scene.overrideMaterial = this.depthMaterial;
        this.renderer.setRenderTarget(this.depthTarget);
        this.renderer.render(this.scene, this.camera);
        this.renderer.setRenderTarget(null);
        this.scene.overrideMaterial = originalOverride;
    }

    update(deltaTime) {
        if (!this.enabled || !this.composer || !this.periscopePass) return;

        this.params.time += deltaTime;

        const uniforms = this.periscopePass.uniforms;
        if (uniforms) {
            uniforms.time.value = this.params.time;
            uniforms.cameraNear.value = this.camera.near;
            uniforms.cameraFar.value = this.camera.far;
            uniforms.scratchStrength.value = this.params.scratchStrength;

            if (this.submarine) {
                uniforms.uSubPosition.value.copy(this.submarine.position);
            }
        }
    }

    updateDoF(dofParams) {
        if (this.bokehPass && dofParams) {
            this.bokehPass.uniforms["focus"].value = dofParams.focus;
            this.bokehPass.uniforms["aperture"].value = dofParams.aperture;
            this.bokehPass.uniforms["maxblur"].value = dofParams.maxblur;
        }
    }

    updateCamera(camera) {
        this.camera = camera;
        if (this.renderPass) this.renderPass.camera = camera;
        if (this.bokehPass) {
            this.bokehPass.camera = camera;
            if (
                this.bokehPass.uniforms &&
                this.bokehPass.uniforms["cameraNear"]
            ) {
                this.bokehPass.uniforms["cameraNear"].value = camera.near;
                this.bokehPass.uniforms["cameraFar"].value = camera.far;
            }
        }
    }

    render() {
        if (!this.initialized || !this.enabled || !this.composer) {
            this.renderer.render(this.scene, this.camera);
            return;
        }
        this.renderDepth();
        this.composer.render();
    }

    setEnabled(enabled) {
        this.enabled = enabled;
    }
    setSubmarine(submarine) {
        this.submarine = submarine;
    }
    setScratchStrength(strength) {
        this.params.scratchStrength = strength;
    }

    onResize(width, height) {
        if (this.composer) this.composer.setSize(width, height);
        if (this.depthTarget) this.depthTarget.setSize(width, height);
        if (this.periscopePass && this.periscopePass.uniforms) {
            this.periscopePass.uniforms.resolution.value.set(width, height);
        }
        if (
            this.bokehPass &&
            this.bokehPass.uniforms &&
            this.bokehPass.uniforms["aspect"]
        ) {
            this.bokehPass.uniforms["aspect"].value = width / height;
        }
    }

    dispose() {
        if (this.composer) this.composer.dispose();
        if (this.depthTarget) this.depthTarget.dispose();
        if (this.depthMaterial) this.depthMaterial.dispose();
        if (this.scratchTexture) this.scratchTexture.dispose();
        if (this.crosshairTexture) this.crosshairTexture.dispose();
        if (this.fontTexture) this.fontTexture.dispose();
    }
}

export { MyPeriscopeEffect };
