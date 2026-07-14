import { GUI } from "three/addons/libs/lil-gui.module.min.js";
import { MyApp } from "./MyApp.js";
import { MyContents } from "./MyContents.js";
import { MyBoid } from "./MyBoid.js";

/**
    This class customizes the gui interface for the app
*/
class MyGuiInterface {
    /**
     * @param {MyApp} app The application object
     */
    constructor(app) {
        this.app = app;
        this.datgui = new GUI();
        this.contents = null;
    }

    /**
     * Set the contents object
     * @param {MyContents} contents the contents objects
     */
    setContents(contents) {
        this.contents = contents;
    }

    /**
     * Initialize the gui interface
     */
    init() {
        const displayFolder = this.datgui.addFolder("Display Settings");
        displayFolder
            .add(this.contents, "wireframeMode")
            .name("Wireframe Mode")
            .onChange((value) => {
                this.contents.updateWireframeMode(value);
            });

        // Collision visualization toggles
        displayFolder
            .add(this.contents, "showCollisionBoxes")
            .name("Show Collision Boxes")
            .onChange((value) => {
                this.contents.updateCollisionHelpersVisiblity(value);
            });

        // BVH Optimization toggle
        displayFolder
            .add(this.contents, "bvhCollisionOptimization")
            .name("BVH Collision Optimization")
            .onChange((value) => {
                this.contents.updateBVHOptimization(value);
            });
        
        displayFolder.add(this.contents, 'axisEnabled').name("Show Axis").onChange( (value) => { 
                this.contents.updateAxisVisibility(value);
            });    

        displayFolder.open();

        if (this.app.periscopeEffect) {
            const periscopeFolder = this.datgui.addFolder("Periscope HUD");

            periscopeFolder
                .add(
                    this.app.periscopeEffect.params,
                    "scratchStrength",
                    0.0,
                    1.0
                )
                .name("Lens Dirt Intensity")
                .onChange((value) =>
                    this.app.periscopeEffect.setScratchStrength(value)
                );

            periscopeFolder.open();
        }

        const dofFolder = this.datgui.addFolder(
            "Depth of Field (Free-Fly & Submarine)"
        );

        dofFolder
            .add(this.app.dofParams, "focus", 1.0, 100.0, 1)
            .name("Focus Distance")
            .onChange(() => {
                this.app.updateDoFParams();
            });
        dofFolder
            .add(this.app.dofParams, "aperture", 0, 0.01, 0.00001)
            .name("Aperture (Blur Intensity)")
            .onChange(() => {
                this.app.updateDoFParams();
            });
        dofFolder
            .add(this.app.dofParams, "maxblur", 0.0, 0.1, 0.001)
            .name("Max Blur")
            .onChange(() => {
                this.app.updateDoFParams();
            });

        const cameraFolder = this.datgui.addFolder("Camera Perspectives");
        cameraFolder
            .add(this.app, "activeCameraName", [
                "Perspective",
                "Left",
                "Top",
                "Front",
                "Free-Fly",
                "Underwater",
                "Aquarium View",
                "Submarine",
            ])
            .name("Camera Type")
            .onChange((value) => {
                this.app.setActiveCamera(value);
            });

        cameraFolder
            .add(this.app, "cameraDistance", [5, 15, 25, 35, 50, 70, 90])
            .name("Camera Distance (LOD)")
            .onChange(() => {
                this.app.onCameraDistanceChanged();
            });

        const positionFolder = cameraFolder.addFolder("Position Control");
        if (this.app.activeCamera) {
            positionFolder
                .add(this.app.activeCamera.position, "x", -20, 20)
                .name("X Position")
                .listen();
            positionFolder
                .add(this.app.activeCamera.position, "y", -20, 20)
                .name("Y Position")
                .listen();
            positionFolder
                .add(this.app.activeCamera.position, "z", -20, 20)
                .name("Z Position")
                .listen();
        }

        
        cameraFolder.open();

        this.addFlockingControls();

        this.addSubmarineControls();

        const particleFolder = this.datgui.addFolder("Particle Systems");

        const bubbleParams = {
            status: "Waiting...",
        };

        particleFolder
            .add(bubbleParams, "status")
            .name("Bubble LOD")
            .listen()
            .disable();

        Object.defineProperty(bubbleParams, "status", {
            get: () => this.contents.bubbleLODStatus || "OFF",
        });

        

        particleFolder.open();
    }

    /**
     * Add UI controls for the submarine, including the shield
     */
    addSubmarineControls() {
        if (!this.contents.submarine) return;

        const subFolder = this.datgui.addFolder("Submarine Controls");

        const params = {
            shieldActive: false,
            shieldColor: 0x00aaff,
            frontLightColor: this.contents.submarine.spotLight.color.getHex(),
        };

        subFolder
            .add(params, "shieldActive")
            .name("Energy Shield")
            .onChange((v) => {
                this.contents.submarine.setShieldActive(v);
            });

        subFolder
            .addColor(params, "shieldColor")
            .name("Shield Color")
            .onChange((v) => {
                this.contents.submarine.setShieldColor(v);
            });

        const lightFolder = subFolder.addFolder("Headlight (SpotLight)");

        lightFolder
            .addColor(params, "frontLightColor")
            .name("Color")
            .onChange((v) => {
                this.contents.submarine.spotLight.color.setHex(v);
            });

        lightFolder
            .add(this.contents.submarine.spotLight, "intensity", 0, 100)
            .name("Intensity");
        lightFolder
            .add(this.contents.submarine.spotLight, "distance", 0, 100)
            .name("Distance");
        lightFolder
            .add(this.contents.submarine.spotLight, "decay", 0, 5)
            .name("Attenuation (Decay)");

        const warningFolder = subFolder.addFolder("Warning Light");

        // Flash Speed (Class property)
        warningFolder
            .add(this.contents.submarine, "warningFlashSpeed", 0.1, 20)
            .name("Flash Frequency");

        // Max Intensity (Class property used in update loop)
        warningFolder
            .add(this.contents.submarine, "warningMaxIntensity", 0, 50)
            .name("Intensity");

        // Distance (Direct Light Property)
        warningFolder
            .add(this.contents.submarine.warningLight, "distance", 0, 100)
            .name("Distance");

        // Decay (Direct Light Property)
        warningFolder
            .add(this.contents.submarine.warningLight, "decay", 0, 5)
            .name("Attenuation (Decay)");

        subFolder.open();
    }

    /**
     * Add UI controls for flocking parameters
     */
    addFlockingControls() {
        const flockingFolder = this.datgui.addFolder("Flocking Behavior");

        const boidGroup = this.contents.boidGroup;
        if (!boidGroup || !boidGroup.boids || boidGroup.boids.length === 0) {
            return;
        }

        const sampleBoid = boidGroup.boids[0];

        const flockingParams = {
            maxSpeed: sampleBoid.maxSpeed,
            maxForce: sampleBoid.maxForce,
            perceptionRadius: sampleBoid.perceptionRadius,
            avoidanceRadius: sampleBoid.avoidanceRadius,
            predatorAvoidanceRadius: sampleBoid.predatorAvoidanceRadius,
            separationWeight: 1.5,
            alignmentWeight: 1.0,
            cohesionWeight: 1.0,
            boidCount: boidGroup.getBoidCount(),
            resetPositions: () => this.resetBoidPositions(boidGroup),
            addBoid: () => this.addNewBoid(boidGroup),
            removeBoid: () => this.removeRandomBoid(boidGroup),
        };

        const optFolder = flockingFolder.addFolder("Optimization (BVH/Grid)");
        optFolder
            .add(boidGroup, "useBVH")
            .name("Use BVH Optimization")
            .listen();
        optFolder
            .add(boidGroup, "showBVHVisuals")
            .name("Show BVH Visuals")
            .listen()
            .onChange((v) => {
                if (!v && boidGroup.debugHelper)
                    boidGroup.debugHelper.visible = false;
            });
        optFolder.open();

        flockingFolder
            .add(flockingParams, "maxSpeed", 0.1, 2.0)
            .name("Max Speed")
            .onChange((value) => {
                this.updateAllBoids(boidGroup, "maxSpeed", value);
            });

        flockingFolder
            .add(flockingParams, "maxForce", 0.01, 0.2)
            .name("Max Force")
            .onChange((value) => {
                this.updateAllBoids(boidGroup, "maxForce", value);
            });

        flockingFolder
            .add(flockingParams, "perceptionRadius", 1.0, 10.0)
            .name("Perception Radius")
            .onChange((value) => {
                this.updateAllBoids(boidGroup, "perceptionRadius", value);
                this.updateGridSize(boidGroup, flockingParams);
            });

        flockingFolder
            .add(flockingParams, "avoidanceRadius", 0.5, 5.0)
            .name("Avoidance Radius")
            .onChange((value) => {
                this.updateAllBoids(boidGroup, "avoidanceRadius", value);
                // Usually smaller than perception, but good to keep consistent
                this.updateGridSize(boidGroup, flockingParams);
            });

        flockingFolder
            .add(flockingParams, "predatorAvoidanceRadius", 1.0, 8.0)
            .name("Predator Avoidance")
            .onChange((value) => {
                this.updateAllBoids(
                    boidGroup,
                    "predatorAvoidanceRadius",
                    value
                );
                this.updateGridSize(boidGroup, flockingParams);
            });

        flockingFolder
            .add(flockingParams, "separationWeight", 0.0, 3.0)
            .name("Separation Weight")
            .onChange((value) => {
                console.log("Separation weight changed to:", value);
            });

        flockingFolder
            .add(flockingParams, "alignmentWeight", 0.0, 3.0)
            .name("Alignment Weight")
            .onChange((value) => {
                console.log("Alignment weight changed to:", value);
            });

        flockingFolder
            .add(flockingParams, "cohesionWeight", 0.0, 3.0)
            .name("Cohesion Weight")
            .onChange((value) => {
                console.log("Cohesion weight changed to:", value);
            });

        const managementFolder = flockingFolder.addFolder("Boid Management");

        managementFolder
            .add(flockingParams, "boidCount", 1, 100)
            .name("Boid Count")
            .listen()
            .onChange((value) => {
                this.adjustBoidCount(boidGroup, value);
                flockingParams.boidCount = boidGroup.getBoidCount();
            });

        managementFolder
            .add(flockingParams, "resetPositions")
            .name("Reset Positions");
        managementFolder.add(flockingParams, "addBoid").name("Add Boid");
        managementFolder.add(flockingParams, "removeBoid").name("Remove Boid");

        managementFolder.open();
        flockingFolder.open();
    }

    /**
     * Calculates the largest relevant radius and updates the Grid
     */
    updateGridSize(boidGroup, params) {
        const maxRadius = Math.max(
            params.perceptionRadius,
            params.predatorAvoidanceRadius,
            params.avoidanceRadius
        );
        boidGroup.updateGridCellSize(maxRadius);
    }

    updateAllBoids(boidGroup, parameter, value) {
        boidGroup.boids.forEach((boid) => {
            if (boid[parameter] !== undefined) {
                boid[parameter] = value;
            }
        });
    }

    adjustBoidCount(boidGroup, targetCount) {
        const currentCount = boidGroup.getBoidCount();
        if (targetCount > currentCount) {
            for (let i = currentCount; i < targetCount; i++) {
                const newBoid = new MyBoid(
                    this.app,
                    boidGroup.aquariumBounds,
                    boidGroup
                );
                boidGroup.addBoid(newBoid);
            }
        } else if (targetCount < currentCount) {
            for (let i = currentCount; i > targetCount; i--) {
                this.removeLastBoid(boidGroup);
            }
        }
    }

    resetBoidPositions(boidGroup) {
        boidGroup.boids.forEach((boid) => {
            boid.initializeRandom();
        });
    }

    addNewBoid(boidGroup) {
        const newBoid = new MyBoid(
            this.app,
            boidGroup.aquariumBounds,
            boidGroup
        );
        boidGroup.addBoid(newBoid);
    }

    removeRandomBoid(boidGroup) {
        if (boidGroup.boids.length > 1) {
            const randomIndex = Math.floor(
                Math.random() * boidGroup.boids.length
            );
            const boidToRemove = boidGroup.boids[randomIndex];
            this.safeRemoveBoid(boidGroup, boidToRemove);
        }
    }

    removeLastBoid(boidGroup) {
        if (boidGroup.boids.length > 1) {
            const boidToRemove = boidGroup.boids[boidGroup.boids.length - 1];
            this.safeRemoveBoid(boidGroup, boidToRemove);
        }
    }

    safeRemoveBoid(boidGroup, boidToRemove) {
        if (!boidToRemove) return;
        const index = boidGroup.boids.indexOf(boidToRemove);
        if (index > -1) {
            boidGroup.boids.splice(index, 1);
            if (boidToRemove.parent) {
                boidToRemove.parent.remove(boidToRemove);
            }
            if (boidToRemove.fishMesh && boidToRemove.fishMesh.dispose) {
                boidToRemove.fishMesh.dispose();
            }
            boidGroup.boidCount = boidGroup.boids.length;
        }
    }
}

export { MyGuiInterface };
