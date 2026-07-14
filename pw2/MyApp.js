import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { MyPeriscopeEffect } from "./MyPeriscopeEffect.js";
import Stats from "three/addons/libs/stats.module.js";

import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";

/**
 * This class contains the application object
 */
class MyApp {
    constructor() {
        this.scene = null;
        this.stats = null;

        // camera related attributes
        this.activeCamera = null;
        this.activeCameraName = null;
        this.lastCameraName = null;
        this.cameras = [];
        this.cameraDistance = 15; // Default camera distance for LOD
        this.cameraDirection = new THREE.Vector3(1, 1, 1).normalize();
        this.frustumSize = 20;

        this.renderer = null;
        this.controls = null;
        this.gui = null;
        this.axis = null;
        this.contents = null;

        this.clock = new THREE.Clock();
        this.lastTime = 0;

        this.periscopeEffect = null;

        // Post-processing (Depth of Field)
        this.composer = null;
        this.renderPass = null; 
        this.bokehPass = null;
        this.dofParams = {
            focus: 500.0,
            aperture: 0.0001,
            maxblur: 0.01,
        };
    }
    /**
     * initializes the application
     */
    init() {
        this.scene = new THREE.Scene();
        const oceanColor = 0x00182b
        this.scene.background = new THREE.Color(oceanColor);

        this.stats = new Stats();
        this.stats.showPanel(1); 
        document.body.appendChild(this.stats.dom);

        this.initCameras();
        this.setActiveCamera("Perspective");

        // Create a renderer with Antialiasing
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.setClearColor("#000000");

        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; 
        this.renderer.shadowMap.autoUpdate = true; 

        // Configure renderer size
        this.renderer.setSize(window.innerWidth, window.innerHeight);

        // Append Renderer to DOM
        document.getElementById("canvas").appendChild(this.renderer.domElement);

        // Initialize Post-Processing for DoF (generic for Free-Fly)
        this.initPostProcessing();

        // manage window resizes
        window.addEventListener("resize", this.onResize.bind(this), false);
    }

    /**
     * Initialize post-processing (EffectComposer) for Depth of Field
     * primarily used for Free-Fly camera. Submarine uses MyPeriscopeEffect.
     */
    initPostProcessing() {
        const dofCamera = this.activeCamera || this.cameras["Free-Fly"];
        if (!dofCamera) return;

        this.composer = new EffectComposer(this.renderer);

        this.renderPass = new RenderPass(this.scene, dofCamera);
        this.composer.addPass(this.renderPass);

        this.bokehPass = new BokehPass(this.scene, dofCamera, {
            focus: this.dofParams.focus,
            aperture: this.dofParams.aperture,
            maxblur: this.dofParams.maxblur,
            width: window.innerWidth,
            height: window.innerHeight,
        });

        this.composer.addPass(this.bokehPass);
    }

    /**
     * Updates DoF parameters from GUI
     */
    updateDoFParams() {
        if (this.bokehPass) {
            this.bokehPass.uniforms["focus"].value = this.dofParams.focus;
            this.bokehPass.uniforms["aperture"].value = this.dofParams.aperture;
            this.bokehPass.uniforms["maxblur"].value = this.dofParams.maxblur;
        }
    }

    /**
     * Initialize periscope effect after scene setup
     */
    async initPeriscopeEffect() {
        if (!this.periscopeEffect && this.cameras["Submarine"]) {
            this.periscopeEffect = new MyPeriscopeEffect(
                this.renderer,
                this.scene,
                this.cameras["Submarine"]
            );
            await this.periscopeEffect.init();
            this.periscopeEffect.setEnabled(false);
        }
    }

    /**
     * initializes the cameras
     */
    initCameras() {
        const aspect = window.innerWidth / window.innerHeight;

        // Create a basic perspective camera
        const perspective1 = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
        perspective1.position.set(10, 10, 3);
        this.cameras["Perspective"] = perspective1;

        // defines the frustum size for the orthographic cameras
        const left = (-this.frustumSize / 2) * aspect;
        const right = (this.frustumSize / 2) * aspect;
        const top = this.frustumSize / 2;
        const bottom = -this.frustumSize / 2;
        const near = -this.frustumSize / 2;
        const far = this.frustumSize;

        // create a left view orthographic camera
        const orthoLeft = new THREE.OrthographicCamera(
            left,
            right,
            top,
            bottom,
            near,
            far
        );
        orthoLeft.up = new THREE.Vector3(0, 1, 0);
        orthoLeft.position.set(-this.frustumSize / 4, 0, 0);
        orthoLeft.lookAt(new THREE.Vector3(0, 0, 0));
        this.cameras["Left"] = orthoLeft;

        // create a top view orthographic camera
        const orthoTop = new THREE.OrthographicCamera(
            left,
            right,
            top,
            bottom,
            near,
            far
        );
        orthoTop.up = new THREE.Vector3(0, 0, 1);
        orthoTop.position.set(0, this.frustumSize / 4, 0);
        orthoTop.lookAt(new THREE.Vector3(0, 0, 0));
        this.cameras["Top"] = orthoTop;

        // create a front view orthographic camera
        const orthoFront = new THREE.OrthographicCamera(
            left,
            right,
            top,
            bottom,
            near,
            far
        );
        orthoFront.up = new THREE.Vector3(0, 1, 0);
        orthoFront.position.set(0, 0, this.frustumSize / 4);
        orthoFront.lookAt(new THREE.Vector3(0, 0, 0));
        this.cameras["Front"] = orthoFront;

        // FREE-FLY CAMERA - allows complete freedom of movement
        const freeFlyCamera = new THREE.PerspectiveCamera(
            75,
            aspect,
            0.1,
            1000
        );

        const position = this.cameraDirection
            .clone()
            .multiplyScalar(this.cameraDistance);
        freeFlyCamera.position.set(...position);
        freeFlyCamera.lookAt(new THREE.Vector3(0, 0, 0));
        this.cameras["Free-Fly"] = freeFlyCamera;

        // UNDERWATER VIEW CAMERA - positioned inside the aquarium looking around
        const underwaterCamera = new THREE.PerspectiveCamera(
            90,
            aspect,
            0.1,
            1000
        ); 

        underwaterCamera.position.set(0, -2, 0); 
        underwaterCamera.lookAt(new THREE.Vector3(2, 0, 2)); 
        this.cameras["Underwater"] = underwaterCamera;

        // FIXED AQUARIUM VIEW CAMERA - static external view of the entire aquarium
        const aquariumCamera = new THREE.PerspectiveCamera(
            60,
            aspect,
            0.1,
            1000
        );
        aquariumCamera.position.set(12, 8, 12); // positioned to see entire aquarium
        aquariumCamera.lookAt(new THREE.Vector3(0, 0, 0)); // always looking at center
        this.cameras["Aquarium View"] = aquariumCamera;

        // SUBMARINE FIRST-PERSON CAMERA - follows the submarine
        const submarineCamera = new THREE.PerspectiveCamera(
            75,
            aspect,
            0.1,
            1000
        );
        submarineCamera.position.set(0, 0, 0); 
        this.cameras["Submarine"] = submarineCamera;
    }

    /**
     * sets the active camera by name
     */
    setActiveCamera(cameraName) {
        this.activeCameraName = cameraName;
        this.activeCamera = this.cameras[this.activeCameraName];
    }

    /**
     * updates the active camera if required
     * this function is called in the render loop
     * when the active camera name changes
     * it updates the active camera and the controls
     */
    updateCameraIfRequired() {
        if (this.lastCameraName !== this.activeCameraName) {
            this.lastCameraName = this.activeCameraName;
            this.activeCamera = this.cameras[this.activeCameraName];
            document.getElementById("camera").innerHTML = this.activeCameraName;

            this.onResize();

            // Configure controls based on camera type
            if (this.controls === null) {
                // Orbit controls allow the camera to orbit around a target.
                this.controls = new OrbitControls(
                    this.activeCamera,
                    this.renderer.domElement
                );
                this.controls.enableZoom = true;
                this.controls.update();
            } else {
                this.controls.object = this.activeCamera;
            }

            this.configureCameraControls();

            // Enable/disable periscope effect based on camera
            const isSubmarineCamera = this.activeCameraName === "Submarine";
            if (this.periscopeEffect) {
                this.periscopeEffect.setEnabled(isSubmarineCamera);

                if (isSubmarineCamera) {
                    this.periscopeEffect.updateCamera(this.activeCamera);
                }
            }

            if (this.activeCameraName === "Free-Fly" && this.composer) {
                if (this.renderPass) {
                    this.renderPass.camera = this.activeCamera;
                }
                if (this.bokehPass) {
                    this.bokehPass.camera = this.activeCamera;
                    if (
                        this.bokehPass.uniforms &&
                        this.bokehPass.uniforms["cameraNear"]
                    ) {
                        this.bokehPass.uniforms["cameraNear"].value =
                            this.activeCamera.near;
                        this.bokehPass.uniforms["cameraFar"].value =
                            this.activeCamera.far;
                    }
                }
            }
        }
    }

    /**
     * Configures camera controls based on the active camera type
     */
    configureCameraControls() {
        if (!this.controls) return;

        switch (this.activeCameraName) {
            case "Submarine":
                this.controls.enabled = false;
                break;

            case "Free-Fly":
                // Full freedom of movement
                this.controls.enabled = true;
                this.controls.enablePan = true;
                this.controls.enableZoom = true;
                this.controls.enableRotate = true;
                this.controls.enableDamping = true;
                this.controls.dampingFactor = 0.05;
                this.controls.screenSpacePanning = false;
                this.controls.minDistance = 1;
                this.controls.maxDistance = 100;
                break;

            case "Underwater":
                // More restricted movement, as if swimming underwater
                this.controls.enabled = true;
                this.controls.enablePan = true;
                this.controls.enableZoom = true;
                this.controls.enableRotate = true;
                this.controls.enableDamping = true;
                this.controls.dampingFactor = 0.1; 
                this.controls.minDistance = 0.5;
                this.controls.maxDistance = 8;
                this.controls.minPolarAngle = 0;
                this.controls.maxPolarAngle = Math.PI;
                break;

            case "Aquarium View":
                // Fixed external view with limited movement
                this.controls.enabled = true;
                this.controls.enablePan = false;
                this.controls.enableZoom = true;
                this.controls.enableRotate = true;
                this.controls.enableDamping = true;
                this.controls.dampingFactor = 0.05;
                this.controls.minDistance = 8;
                this.controls.maxDistance = 25;
                this.controls.minPolarAngle = Math.PI / 6; 
                this.controls.maxPolarAngle = Math.PI / 2.2; 
                break;

            default:
                // Default settings for other cameras (Perspective, Left, Top, Front)
                this.controls.enabled = true;
                this.controls.enablePan = true;
                this.controls.enableZoom = true;
                this.controls.enableRotate = true;
                this.controls.enableDamping = true;
                this.controls.dampingFactor = 0.05;
                break;
        }

        this.controls.update();
    }

    /**
     * Called when camera distance changes (for LOD demonstration)
     */
    onCameraDistanceChanged() {
        const position = this.cameraDirection
            .clone()
            .multiplyScalar(this.cameraDistance);
        this.activeCamera.position.set(...position);
    }

    /**
     * the window resize handler
     */
    onResize() {
        if (this.activeCamera !== undefined && this.activeCamera !== null) {
            // Handle perspective cameras
            if (this.activeCamera.isPerspectiveCamera) {
                this.activeCamera.aspect =
                    window.innerWidth / window.innerHeight;
                this.activeCamera.updateProjectionMatrix();
            }
            // Handle orthographic cameras
            else if (this.activeCamera.isOrthographicCamera) {
                const aspect = window.innerWidth / window.innerHeight;
                const left = (-this.frustumSize / 2) * aspect;
                const right = (this.frustumSize / 2) * aspect;
                const top = this.frustumSize / 2;
                const bottom = -this.frustumSize / 2;

                this.activeCamera.left = left;
                this.activeCamera.right = right;
                this.activeCamera.top = top;
                this.activeCamera.bottom = bottom;
                this.activeCamera.updateProjectionMatrix();
            }
            this.renderer.setSize(window.innerWidth, window.innerHeight);

            // Resize composer
            if (this.composer) {
                this.composer.setSize(window.innerWidth, window.innerHeight);
            }

            // Update periscope effect size
            if (this.periscopeEffect) {
                this.periscopeEffect.onResize(
                    window.innerWidth,
                    window.innerHeight
                );
            }
        }
    }

    setContents(contents) {
        this.contents = contents;
    }

    setGui(gui) {
        this.gui = gui;
    }

    /**
     * the main render function. Called in a requestAnimationFrame loop
     */
    render() {
        this.stats.begin();
        this.updateCameraIfRequired();

        // Calculate deltaTime
        const deltaTime = this.clock.getDelta();

        // update the animation if contents were provided
        if (this.activeCamera !== undefined && this.activeCamera !== null) {
            this.contents.update(deltaTime);
        }

        // required if controls.enableDamping or controls.autoRotate are set to true
        // but skip for submarine camera (first-person view)
        if (this.activeCameraName !== "Submarine") {
            this.controls.update();
        }

        if (this.periscopeEffect) {
            this.periscopeEffect.update(deltaTime);
        }

        // Free-Fly uses the generic composer for simple Depth of Field
        if (this.activeCameraName === "Free-Fly" && this.composer) {
            this.composer.render();
        }
        // Submarine uses the custom Periscope Effect manager
        else if (
            this.activeCameraName === "Submarine" &&
            this.periscopeEffect
        ) {
            // Sync DoF parameters from the main GUI to the periscope effect
            this.periscopeEffect.updateDoF(this.dofParams);
            this.periscopeEffect.render();
        }
        // Fallback for other cameras
        else {
            this.renderer.render(this.scene, this.activeCamera);
        }

        // subsequent async calls to the render loop
        requestAnimationFrame(this.render.bind(this));

        this.lastCameraName = this.activeCameraName;
        this.stats.end();
    }
}

export { MyApp };
