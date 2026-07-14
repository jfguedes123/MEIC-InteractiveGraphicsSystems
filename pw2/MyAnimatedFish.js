import * as THREE from "three";
import { MyFish } from "./MyFish.js";

/**
 * MyAnimatedFish extends MyFish with skeletal animation using two bones
 * Keeps the original body and fins but adds skeletal deformation
 */
class MyAnimatedFish extends MyFish {
    constructor(
        app,
        x0,
        y0,
        z0,
        x1,
        y1,
        z1,
        x2,
        y2,
        z2,
        x3,
        y3,
        z3,
        x4,
        y4,
        z4,
        x5,
        y5,
        z5,
        x6,
        y6,
        z6,
        x7,
        y7,
        z7,
        x8,
        y8,
        z8,
        opts = {}
    ) {
        super(
            app,
            x0,
            y0,
            z0,
            x1,
            y1,
            z1,
            x2,
            y2,
            z2,
            x3,
            y3,
            z3,
            x4,
            y4,
            z4,
            x5,
            y5,
            z5,
            x6,
            y6,
            z6,
            x7,
            y7,
            z7,
            x8,
            y8,
            z8,
            opts
        );

        this.animationTime = 0;
        this.swimSpeed = opts.swimSpeed || 2.0;
        this.tailWagAmplitude = opts.tailWagAmplitude || 0.5;

        this.storeOriginalGeometry();
        this.createSkeletalSystem();
        this.setupSkeletalAnimation();
    }

    /**
     * Stores original vertex positions for animation
     */
    storeOriginalGeometry() {
        if (this.bodyMesh && this.bodyMesh.geometry) {
            const bodyGeometry = this.bodyMesh.geometry;
            this.originalBodyPositions = new Float32Array(
                bodyGeometry.attributes.position.array
            );
        }

        this.originalFinPositions = new Map();

        // Store fin positions relative to their pivots
        if (this.dorsalFinPivot && this.dorsalFinPivot.children[0]) {
            const dorsalFin = this.dorsalFinPivot.children[0];
            if (dorsalFin.geometry) {
                this.originalFinPositions.set(
                    "dorsal",
                    new Float32Array(
                        dorsalFin.geometry.attributes.position.array
                    )
                );
                // Store the pivot position for dorsal fin
                this.dorsalPivotPosition = this.dorsalFinPivot.position.clone();
            }
        }

        if (this.bellyFinLPivot && this.bellyFinLPivot.children[0]) {
            const bellyFinL = this.bellyFinLPivot.children[0];
            if (bellyFinL.geometry) {
                this.originalFinPositions.set(
                    "bellyL",
                    new Float32Array(
                        bellyFinL.geometry.attributes.position.array
                    )
                );
                // Store the pivot position for belly fins
                this.bellyPivotPosition = this.bellyFinLPivot.position.clone();
            }
        }

        if (this.bellyFinRPivot && this.bellyFinRPivot.children[0]) {
            const bellyFinR = this.bellyFinRPivot.children[0];
            if (bellyFinR.geometry) {
                this.originalFinPositions.set(
                    "bellyR",
                    new Float32Array(
                        bellyFinR.geometry.attributes.position.array
                    )
                );
            }
        }
    }

    /**
     * Creates a skeleton with two bones for the fish spine
     * - First bone: p0 to p5 (main body)
     * - Tail bone: p5 to end (tail section)
     */
    createSkeletalSystem() {
        this.bones = [];

        // Bone 0: Main body bone (p0 to p5)
        const bone0 = new THREE.Bone();
        bone0.position.set(0, 0, 0);
        this.bones.push(bone0);

        // Bone 1: Tail bone (p5 to end)
        const bone1 = new THREE.Bone();
        bone1.position.set(this.p5.x, this.p5.y, this.p5.z);
        this.bones.push(bone1);
        bone0.add(bone1);

        this.skeleton = new THREE.Skeleton(this.bones);

        this.initialBoneRotations = this.bones.map((bone) =>
            bone.rotation.clone()
        );
        this.initialBonePositions = this.bones.map((bone) =>
            bone.position.clone()
        );
    }

    /**
     * Sets up skeletal animation by modifying vertex positions based on bone influences
     */
    setupSkeletalAnimation() {
        this.boneMatrices = [];
        for (let i = 0; i < this.bones.length; i++) {
            this.boneMatrices.push(new THREE.Matrix4());
        }
    }

    /**
     * Calculate bone influence for a vertex based on its position relative to p5
     */
    getBoneInfluence(vertexX) {
        const minX = Math.min(
            this.p0.x,
            this.p1.x,
            this.p2.x,
            this.p3.x,
            this.p4.x,
            this.p5.x,
            this.p6.x,
            this.p7.x,
            this.p8.x
        );
        const maxX = Math.max(
            this.p0.x,
            this.p1.x,
            this.p2.x,
            this.p3.x,
            this.p4.x,
            this.p5.x,
            this.p6.x,
            this.p7.x,
            this.p8.x
        );
        const normalizedX = (vertexX - minX) / (maxX - minX);

        const p5Normalized = (this.p5.x - minX) / (maxX - minX);

        let bone0 = 0,
            bone1 = 0;

        if (normalizedX <= p5Normalized) {
            // Body region - ONLY influenced by bone 0 (no tail influence)
            bone0 = 1.0;
            bone1 = 0.0;
        } else {
            // Tail region - mostly influenced by bone 1
            const t = (normalizedX - p5Normalized) / (1 - p5Normalized);
            bone0 = 0.1 * (1 - t);
            bone1 = 0.9 + 0.1 * t;
        }

        const total = bone0 + bone1;
        return {
            bone0: bone0 / total,
            bone1: bone1 / total,
        };
    }

    /**
     * Apply skeletal deformation to body geometry
     */
    applySkeletalDeformationToBody(geometry, originalPositions) {
        if (!geometry || !originalPositions) return;

        const positionAttribute = geometry.attributes.position;
        const positions = positionAttribute.array;

        // Reset to original positions
        for (let i = 0; i < positions.length; i++) {
            positions[i] = originalPositions[i];
        }

        // Update bone matrices
        this.bones[0].updateMatrixWorld(true);

        // Apply bone transformations to vertices
        for (let i = 0; i < positions.length; i += 3) {
            const originalVertex = new THREE.Vector3(
                originalPositions[i],
                originalPositions[i + 1],
                originalPositions[i + 2]
            );

            const influence = this.getBoneInfluence(originalVertex.x);

            const transformedVertex = new THREE.Vector3();

            if (influence.bone0 > 0) {
                transformedVertex.add(
                    originalVertex.clone().multiplyScalar(influence.bone0)
                );
            }

            // Apply bone 1 transformation (rotation around p5) - ONLY TAIL MOVES
            if (influence.bone1 > 0) {
                const tempVertex1 = originalVertex.clone();

                // First, translate vertex to local space of bone1 (relative to p5)
                tempVertex1.sub(this.initialBonePositions[1]);

                // Apply bone1 rotation - ONLY TAIL MOVES
                const rotationMatrix1 = new THREE.Matrix4().makeRotationY(
                    this.bones[1].rotation.y
                );
                tempVertex1.applyMatrix4(rotationMatrix1);

                // Translate back to world space
                tempVertex1.add(this.initialBonePositions[1]);

                transformedVertex.add(
                    tempVertex1.multiplyScalar(influence.bone1)
                );
            }

            positions[i] = transformedVertex.x;
            positions[i + 1] = transformedVertex.y;
            positions[i + 2] = transformedVertex.z;
        }

        positionAttribute.needsUpdate = true;
        geometry.computeVertexNormals();
    }

    /**
     * Apply skeletal deformation to fins - FINS STAY COMPLETELY STILL
     */
    applySkeletalDeformationToFin(geometry, originalPositions, pivotPosition) {
        if (!geometry || !originalPositions) return;

        const positionAttribute = geometry.attributes.position;
        const positions = positionAttribute.array;

        for (let i = 0; i < positions.length; i++) {
            positions[i] = originalPositions[i];
        }

        positionAttribute.needsUpdate = true;
        geometry.computeVertexNormals();
    }

    /**
     * Update animation - called each frame
     */
    update(deltaTime) {
        this.animationTime += deltaTime;
        this.animateBones();
        this.applySkeletalDeformationToAll();
    }

    /**
     * Animates the bones to create swimming motion
     * - Bone 0 (body): NO MOVEMENT - stays at zero rotation
     * - Bone 1 (tail): Periodic left-right movement
     */
    animateBones() {
        if (!this.bones || this.bones.length < 2) return;

        for (let i = 0; i < this.bones.length; i++) {
            this.bones[i].rotation.copy(this.initialBoneRotations[i]);
            this.bones[i].position.copy(this.initialBonePositions[i]);
        }

        const time = this.animationTime * this.swimSpeed;

        // Bone 0 (Body): NO MOVEMENT - stays completely still
        this.bones[0].rotation.y = 0;

        // Bone 1 (Tail): Strong periodic left-right movement
        const tailWave = Math.sin(time + 0.5) * this.tailWagAmplitude;
        this.bones[1].rotation.y = tailWave;
    }

    /**
     * Apply skeletal deformation to all geometry (body and fins)
     */
    applySkeletalDeformationToAll() {
        // Apply to body (only tail moves)
        if (this.bodyMesh && this.originalBodyPositions) {
            this.applySkeletalDeformationToBody(
                this.bodyMesh.geometry,
                this.originalBodyPositions
            );
        }

        // Apply to dorsal fin - NO MOVEMENT
        if (
            this.dorsalFinPivot &&
            this.dorsalFinPivot.children[0] &&
            this.originalFinPositions.has("dorsal")
        ) {
            this.applySkeletalDeformationToFin(
                this.dorsalFinPivot.children[0].geometry,
                this.originalFinPositions.get("dorsal")
            );
        }

        // Apply to belly fins - NO MOVEMENT
        if (
            this.bellyFinLPivot &&
            this.bellyFinLPivot.children[0] &&
            this.originalFinPositions.has("bellyL")
        ) {
            this.applySkeletalDeformationToFin(
                this.bellyFinLPivot.children[0].geometry,
                this.originalFinPositions.get("bellyL")
            );
        }

        if (
            this.bellyFinRPivot &&
            this.bellyFinRPivot.children[0] &&
            this.originalFinPositions.has("bellyR")
        ) {
            this.applySkeletalDeformationToFin(
                this.bellyFinRPivot.children[0].geometry,
                this.originalFinPositions.get("bellyR")
            );
        }
    }

    /**
     * Sets animation parameters
     */
    setAnimationParameters(params) {
        if (params.swimSpeed !== undefined) this.swimSpeed = params.swimSpeed;
        if (params.tailWagAmplitude !== undefined)
            this.tailWagAmplitude = params.tailWagAmplitude;
    }
}

export { MyAnimatedFish };
