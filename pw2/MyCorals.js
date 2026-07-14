import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/**
 * This class creates 3D corals using stochastic L-system logic
 * with GPU-based shader animations for efficient wave movement
 */
class MyCorals extends THREE.Object3D {
    constructor(
        app,
        iterations = 4,
        angle = 30,
        length = 0.5,
        thickness = 0.1
    ) {
        super();
        this.app = app;
        this.iterations = iterations;
        this.angle = angle;
        this.initialLength = length;
        this.initialThickness = thickness;

        // Coral color variations
        this.coralColors = [
            "#ff69b4",
            "#ff1493",
            "#ff85c2",
            "#ffb6c1",
            "#db7093",
            "#ff4500",
            "#ff6347",
            "#ff7f50",
            "#ffa07a",
            "#ff8c00",
        ];

        this.baseColor = this.getRandomCoralColor();

        // Animation properties
        this.animationTime = 0;
        this.animationOffset = Math.random() * Math.PI * 2;
        this.swaySpeed = 0.8 + Math.random() * 0.4;
        this.swayAmplitude = 0.15 + Math.random() * 0.1;

        // Store animation data
        this.animatedSegments = [];

        // Shared shader material for better performance
        this.sharedMaterial = null;

        // Arrays for geometry merging
        this.segmentGeometries = [];
        this.polypGeometries = [];

        this.init();
    }

    async init() {
        this.sharedMaterial = await this.createShaderMaterial();
        this.generateCoral();
        this.mergeGeometries();
    }

    getRandomCoralColor() {
        return this.coralColors[
            Math.floor(Math.random() * this.coralColors.length)
        ];
    }

    generateCoral() {
        const axiom = this.generateLSystemAxiom(this.iterations);
        this.interpretLSystem(axiom);
    }

    mergeGeometries() {
        // Merge all segment geometries into one mesh
        if (this.segmentGeometries.length > 0) {
            const mergedSegmentGeometry = mergeGeometries(
                this.segmentGeometries
            );
            const segmentMesh = new THREE.Mesh(
                mergedSegmentGeometry,
                this.sharedMaterial
            );
            segmentMesh.castShadow = true;
            segmentMesh.receiveShadow = true;
            this.add(segmentMesh);
        }

        // Merge all polyp geometries into one mesh (if any)
        if (this.polypGeometries.length > 0) {
            const mergedPolypGeometry = mergeGeometries(this.polypGeometries);
            const polypMesh = new THREE.Mesh(
                mergedPolypGeometry,
                this.sharedMaterial
            );
            polypMesh.castShadow = true;
            polypMesh.receiveShadow = true;
            this.add(polypMesh);
        }

        // Clear temporary arrays
        this.segmentGeometries = [];
        this.polypGeometries = [];
    }

    generateLSystemAxiom(iterations) {
        let axiom = "A";

        for (let i = 0; i < iterations; i++) {
            axiom = axiom.replace(/A/g, "B[-A][+A]A").replace(/B/g, "C");
        }

        return axiom;
    }

    async loadShader(path) {
        const response = await fetch(path);
        return await response.text();
    }

    async createShaderMaterial() {
        const vertexShader = await this.loadShader("shaders/coralVertex.glsl");
        const fragmentShader = await this.loadShader(
            "shaders/coralFragment.glsl"
        );

        return new THREE.ShaderMaterial({
            uniforms: {
                uTime: { value: 0 },
                uSwaySpeed: { value: this.swaySpeed },
                uSwayAmplitude: { value: this.swayAmplitude },
                uAnimationOffset: { value: this.animationOffset },
                uColor: { value: new THREE.Color(this.baseColor) },
            },
            vertexShader,
            fragmentShader,
            side: THREE.DoubleSide,
        });
    }

    interpretLSystem(axiom) {
        const stack = [];
        let currentPosition = new THREE.Vector3(0, 0, 0);
        let currentDirection = new THREE.Vector3(0, 1, 0);
        let currentLength = this.initialLength;
        let currentThickness = this.initialThickness;

        let branchLevel = 0;
        let segmentId = 0;

        for (let i = 0; i < axiom.length; i++) {
            const char = axiom[i];

            switch (char) {
                case "A":
                case "B":
                case "C":
                    // Draw forward segment
                    const segmentGroup = this.createSegment(
                        currentPosition,
                        currentDirection,
                        currentLength,
                        currentThickness,
                        branchLevel,
                        segmentId
                    );
                    this.add(segmentGroup);
                    segmentId++;

                    // Update position
                    currentPosition.add(
                        currentDirection.clone().multiplyScalar(currentLength)
                    );

                    // Add slight random rotation for organic 3D growth
                    const randomTwist =
                        ((Math.random() - 0.5) * 10 * Math.PI) / 180;
                    const randomYaw =
                        ((Math.random() - 0.5) * 10 * Math.PI) / 180;
                    currentDirection.applyAxisAngle(
                        new THREE.Vector3(0, 1, 0),
                        randomYaw
                    );
                    currentDirection.applyAxisAngle(
                        new THREE.Vector3(0, 0, 1),
                        randomTwist
                    );

                    // Stochastic length and thickness reduction
                    currentLength *= 0.7 + Math.random() * 0.3;
                    currentThickness *= 0.6 + Math.random() * 0.3;
                    break;

                case "[":
                    // Save current state and increase branch level
                    stack.push({
                        position: currentPosition.clone(),
                        direction: currentDirection.clone(),
                        length: currentLength,
                        thickness: currentThickness,
                        branchLevel: branchLevel,
                    });
                    branchLevel++;
                    break;

                case "]":
                    // Restore previous state and decrease branch level
                    if (stack.length > 0) {
                        const state = stack.pop();
                        currentPosition = state.position;
                        currentDirection = state.direction;
                        currentLength = state.length;
                        currentThickness = state.thickness;
                        branchLevel = state.branchLevel;
                    }
                    break;

                case "+":
                    const rightAngle =
                        ((this.angle + (Math.random() - 0.5) * 20) * Math.PI) /
                        180;
                    currentDirection.applyAxisAngle(
                        new THREE.Vector3(0, 0, 1),
                        rightAngle
                    );
                    const yawRight =
                        ((Math.random() - 0.5) * 30 * Math.PI) / 180;
                    currentDirection.applyAxisAngle(
                        new THREE.Vector3(0, 1, 0),
                        yawRight
                    );
                    break;

                case "-":
                    const leftAngle =
                        ((this.angle + (Math.random() - 0.5) * 20) * Math.PI) /
                        180;
                    currentDirection.applyAxisAngle(
                        new THREE.Vector3(0, 0, 1),
                        -leftAngle
                    );
                    const yawLeft =
                        ((Math.random() - 0.5) * 30 * Math.PI) / 180;
                    currentDirection.applyAxisAngle(
                        new THREE.Vector3(0, 1, 0),
                        yawLeft
                    );
                    break;

                case ">":
                    // Pitch up
                    const upAngle =
                        ((15 + (Math.random() - 0.5) * 10) * Math.PI) / 180;
                    currentDirection.applyAxisAngle(
                        new THREE.Vector3(1, 0, 0),
                        upAngle
                    );
                    break;

                case "<":
                    // Pitch down
                    const downAngle =
                        ((15 + (Math.random() - 0.5) * 10) * Math.PI) / 180;
                    currentDirection.applyAxisAngle(
                        new THREE.Vector3(1, 0, 0),
                        -downAngle
                    );
                    break;
            }
        }
    }

    // Creates a segment of the coral branch
    createSegment(start, direction, length, thickness, branchLevel, segmentId) {
        const segmentGroup = new THREE.Group();

        // Create the main branch segment geometry
        const segmentGeometry = new THREE.CylinderGeometry(
            thickness * 0.8,
            thickness,
            length,
            5, // Reduced from 6 to 5 segments
            1
        );

        // Position and orient the segment
        const end = start.clone().add(direction.clone().multiplyScalar(length));
        const center = start.clone().add(end).multiplyScalar(0.5);

        // Create matrix for positioning and rotation
        const matrix = new THREE.Matrix4();
        const quaternion = new THREE.Quaternion();
        quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            direction.clone().normalize()
        );
        matrix.compose(center, quaternion, new THREE.Vector3(1, 1, 1));

        // Apply transformation to geometry
        segmentGeometry.applyMatrix4(matrix);

        // Store geometry for merging
        this.segmentGeometries.push(segmentGeometry);

        // Reduce polyp generation - only for thicker branches and less frequently
        if (thickness > 0.05 && Math.random() > 0.5) {
            const numPolyps = Math.floor(1 + Math.random() * 2); // Reduced from 2-4 to 1-2
            for (let i = 0; i < numPolyps; i++) {
                const polypSize = thickness * (0.3 + Math.random() * 0.4);
                const polypGeometry = new THREE.SphereGeometry(polypSize, 4, 3); // Reduced segments

                // Position polyp randomly along the segment
                const t = 0.2 + Math.random() * 0.6;
                const polypPos = start.clone().lerp(end, t);

                // Offset slightly from main branch
                const offset = new THREE.Vector3(
                    (Math.random() - 0.5) * thickness * 2,
                    (Math.random() - 0.5) * thickness * 2,
                    (Math.random() - 0.5) * thickness * 2
                );
                polypPos.add(offset);

                // Apply transformation to geometry
                polypGeometry.translate(polypPos.x, polypPos.y, polypPos.z);

                // Store geometry for merging
                this.polypGeometries.push(polypGeometry);
            }
        }

        return segmentGroup;
    }

    update(deltaTime) {
        if (!this.sharedMaterial || !this.sharedMaterial.uniforms) {
            return;
        }

        this.animationTime += deltaTime;

        this.sharedMaterial.uniforms.uTime.value = this.animationTime;
    }
}

MyCorals.prototype.isGroup = true;

export { MyCorals };
