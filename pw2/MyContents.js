import * as THREE from "three";
import { OBB } from "three/addons/math/OBB.js";
import {
    computeBoundsTree,
    disposeBoundsTree,
    acceleratedRaycast,
} from "three-mesh-bvh";

import { MyAxis } from "./MyAxis.js";
import { MyBubbles } from "./MyBubbles.js";
import { MyRocks } from "./MyRocks.js";
import { MyCorals } from "./MyCorals.js";
import { MyTerrain } from "./MyTerrain.js";
import { MyBoidGroup } from "./MyBoidGroup.js";
import { MySubmarine } from "./MySubmarine.js";
import { MyKeyframeFish } from "./MyKeyframeFish.js";
import { MyKeyframeAnimation } from "./MyKeyframeAnimation.js";
import { MySeaweed } from "./MySeaweed.js";
import { MySunkenTv } from "./MySunkenTv.js";
import { MyMarineSnow } from "./MyMarineSnow.js";
import { MyRisingBubbles } from "./MyRisingBubbles.js";
import { MySandPuffs } from "./MySandPuffs.js";
import * as BufferGeometryUtils from "three/addons/utils/BufferGeometryUtils.js";

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

/**
 * This class contains the contents of our application
 */
class MyContents {
    constructor(app) {
        this.app = app;
        this.axis = null;

        // Aquarium bounds
        this.aquariumBounds = {
            width: 25,
            height: 15,
            depth: 25,
            get minX() {
                return -this.width / 2;
            },
            get maxX() {
                return this.width / 2;
            },
            get minY() {
                return -this.height / 2;
            },
            get maxY() {
                return this.height / 2;
            },
            get minZ() {
                return -this.depth / 2;
            },
            get maxZ() {
                return this.depth / 2;
            },
        };

        this.wireframeMode = false;
        this._originalWireframe = new WeakMap();

        this.keyframeFish = [];
        this.seaweeds = [];
        this.coralGroups = [];
        this.lodDistances = [0, 25, 45, 70];

        this.boidGroup = null;
        this.submarine = null;

        this.staticObstacles = [];

        this.collisionHelpers = []; // Stores the wireframe meshes for collision boxes
        this.showCollisionBoxes = false;

        this.raycaster = new THREE.Raycaster();
        this.raycaster.firstHitOnly = false;
        this.mouse = new THREE.Vector2();
        this.selectedObject = null;
        this.originalHex = null;
        this.originalEmissive = null;

        this.bvhCollisionOptimization = true;
        this.bvhStaticGroup = null;
        this.bvhStaticMesh = null;
        this.bvhHelper = null;

        this.axisEnabled = true;
    }

    init() {
        if (this.axis === null) {
            this.axis = new MyAxis(this);
            this.app.scene.add(this.axis);
        }

        // --- UNDERWATER LIGHTING SETUP ---
        // Main sunlight: blueish directional light from above
        const sunLight = new THREE.DirectionalLight(0x7ecfff, 2.5); // Soft blue, moderate intensity
        sunLight.position.set(0, 20, 0); // Above aquarium
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.width = 1024;
        sunLight.shadow.mapSize.height = 1024;
        sunLight.shadow.camera.near = 2;
        sunLight.shadow.camera.far = 40;
        sunLight.shadow.camera.left = -12;
        sunLight.shadow.camera.right = 12;
        sunLight.shadow.camera.top = 12;
        sunLight.shadow.camera.bottom = -12;
        sunLight.shadow.bias = -0.0005;
        this.app.scene.add(sunLight);

        // Faint blue point light for extra underwater effect
        const bluePointLight = new THREE.PointLight(0x3399ff, 0.7, 40);
        bluePointLight.position.set(0, 12, 0);
        bluePointLight.castShadow = true; 
        bluePointLight.shadow.mapSize.width = 1024;
        bluePointLight.shadow.mapSize.height = 1024;
        this.app.scene.add(bluePointLight);

        const sunLightHelper = new THREE.DirectionalLightHelper(sunLight, 2);
        this.app.scene.add(sunLightHelper);
        const bluePointLightHelper = new THREE.PointLightHelper(
            bluePointLight,
            0.5
        );
        this.app.scene.add(bluePointLightHelper);

        // Ambient light: faint blue, low intensity
        const ambientLight = new THREE.AmbientLight(0x224466, 0.6);
        this.app.scene.add(ambientLight);

        this.terrain = new MyTerrain(this.app, this.aquariumBounds);
        // Enable terrain to receive shadows
        this.terrain.traverse((obj) => {
            if (obj.isMesh) {
                obj.receiveShadow = true;
            }
        });
        this.app.scene.add(this.terrain);

        this.bubbles = new MyBubbles(this.app, this.aquariumBounds);
        this.app.scene.add(this.bubbles);

        this.rocks = new MyRocks(
            this.app,
            10,
            this.aquariumBounds,
            this.terrain
        );
        this.rocks.traverse((obj) => {
            if (obj.isMesh) {
                obj.castShadow = true;
                obj.receiveShadow = true;
            }
        });
        this.app.scene.add(this.rocks);

        this.marineSnow = new MyMarineSnow(this.app, this.aquariumBounds);
        this.app.scene.add(this.marineSnow);

        const targetGroup = this.rocks.rockGroups[0];
        let bubbleSource = new THREE.Vector3(
            0,
            this.aquariumBounds.minY + 4.0,
            0
        );

        if (targetGroup && targetGroup.children.length > 0) {
            const targetRock = targetGroup.children[0];

            bubbleSource = new THREE.Vector3();
            targetRock.getWorldPosition(bubbleSource);

            bubbleSource.y += 0.5;
        }

        this.risingBubbles = new MyRisingBubbles(
            this.app,
            bubbleSource,
            this.aquariumBounds
        );

        this.app.scene.add(this.risingBubbles);

        this.sandPuffs = new MySandPuffs(this.app);
        this.app.scene.add(this.sandPuffs);

        this.bubbleLODStatus = "Initializing";

        this.rocks.updateMatrixWorld(true);
        this.captureStaticCollisions(this.rocks, "rock");
        this.buildBVHForGroup(this.rocks);

        this.createCoralLODs();

        this.createSeaweed();

        // TV Placement: Avoid All Rocks (Bounding Box Check)
        const tvSize = { x: 2, y: 1.5, z: 1 };
        function getTVBoundingBox(x, y, z) {
            const min = new THREE.Vector3(
                x - tvSize.x / 2,
                y - tvSize.y / 2,
                z - tvSize.z / 2
            );
            const max = new THREE.Vector3(
                x + tvSize.x / 2,
                y + tvSize.y / 2,
                z + tvSize.z / 2
            );
            return new THREE.Box3(min, max);
        }

        function getRockBoundingBoxes(rocks) {
            const boxes = [];
            for (const group of rocks.rockGroups) {
                group.traverse((obj) => {
                    if (obj.isMesh && obj.geometry) {
                        obj.updateMatrixWorld(true);
                        const box = new THREE.Box3().setFromObject(obj);
                        boxes.push(box);
                    }
                });
            }
            return boxes;
        }

        function isTVPositionSafe(x, y, z, rockBoxes) {
            const tvBox = getTVBoundingBox(x, y, z);
            for (const rockBox of rockBoxes) {
                if (tvBox.intersectsBox(rockBox)) return false;
            }
            return true;
        }

        function findSafeTVPosition(
            preferredX,
            preferredZ,
            terrain,
            rocks,
            bounds,
            maxTries = 50
        ) {
            const rockBoxes = getRockBoundingBoxes(rocks);
            let x = preferredX,
                z = preferredZ;
            let y = terrain.getHeightAt(x, z) + 0.6;
            let tries = 0;
            while (!isTVPositionSafe(x, y, z, rockBoxes) && tries < maxTries) {
                x = (Math.random() - 0.5) * (bounds.width - tvSize.x);
                z = (Math.random() - 0.5) * (bounds.depth - tvSize.z);
                y = terrain.getHeightAt(x, z) + 0.6;
                tries++;
            }
            return { x, y, z };
        }

        // TV Object 1: Near center, but avoid all rocks
        let tv1Pos = findSafeTVPosition(
            4,
            2,
            this.terrain,
            this.rocks,
            this.aquariumBounds
        );
        const tv1 = new MySunkenTv(
            this.app,
            tv1Pos.x,
            tv1Pos.y,
            tv1Pos.z,
            Math.PI / 4
        );
        if (tv1.mesh) {
            tv1.mesh.castShadow = true;
            tv1.mesh.receiveShadow = true;
        }
        this.app.scene.add(tv1);
        tv1.updateMatrixWorld(true);
        this.captureStaticCollisions(tv1, "structure");

        // TV Object 2: Farther away, but avoid all rocks
        let tv2Pos = findSafeTVPosition(
            -6,
            -4,
            this.terrain,
            this.rocks,
            this.aquariumBounds
        );
        const tv2 = new MySunkenTv(
            this.app,
            tv2Pos.x,
            tv2Pos.y,
            tv2Pos.z,
            -Math.PI / 3
        );
        if (tv2.mesh) {
            tv2.mesh.castShadow = true;
            tv2.mesh.receiveShadow = true;
        }
        this.app.scene.add(tv2);
        tv2.updateMatrixWorld(true);
        this.captureStaticCollisions(tv2, "structure");
        this.createKeyframeFish();

        this.boidGroup = new MyBoidGroup(
            this.app,
            this.aquariumBounds,
            20,
            null,
            this.staticObstacles,
            this.keyframeFish
        );
        this.app.scene.add(this.boidGroup);

        if (this.submarine === null) {
            this.submarine = new MySubmarine(this.app, this.aquariumBounds);

            if (this.submarine.mesh) {
                this.submarine.mesh.castShadow = true;
                this.submarine.mesh.receiveShadow = true;
            }

            this.app.scene.add(this.submarine);
            this.boidGroup.submarine = this.submarine;
        }

        if (this.bvhCollisionOptimization) {
            this.buildStaticBVH();
        }

        this.enablePicking();
    }

    /**
     * Traverses a group and computes the Bounds Tree (BVH) for every mesh geometry.
     */
    buildBVHForGroup(group) {
        group.traverse((child) => {
            if (child.isMesh && child.geometry) {
                try {
                    child.geometry.computeBoundsTree();
                } catch (e) {
                    console.warn("Could not compute BVH for", child);
                }
            }
        });
    }

    updateAxisVisibility(value) {
        this.axisEnabled = value;
        if (this.axis) {
            this.axis.visible = value;
        }
    }

    /**
     * Creates a visible wireframe mesh for an OBB and stores it.
     */
    createOBBHelper(obb, color = 0xff0000) {
        const geometry = new THREE.BoxGeometry(
            obb.halfSize.x * 2,
            obb.halfSize.y * 2,
            obb.halfSize.z * 2
        );

        const edges = new THREE.EdgesGeometry(geometry);
        const material = new THREE.LineBasicMaterial({ color: color });
        const mesh = new THREE.LineSegments(edges, material);

        mesh.position.copy(obb.center);

        const rot3 = obb.rotation;
        const rot4 = new THREE.Matrix4().setFromMatrix3(rot3);
        mesh.setRotationFromMatrix(rot4);

        mesh.visible = this.showCollisionBoxes;

        this.app.scene.add(mesh);
        this.collisionHelpers.push(mesh);
    }

    /**
     * Toggles visibility for all registered collision helpers
     */
    updateCollisionHelpersVisiblity(value) {
        this.showCollisionBoxes = value;
        this.updateBVHHelperVisibility();
    }

    buildStaticBVH() {
        const geometries = [];

        const collectGeometry = (mesh) => {
            if (mesh.isMesh && mesh.geometry) {
                const geometry = mesh.geometry.clone();
                geometry.applyMatrix4(mesh.matrixWorld);

                if (geometry.attributes.uv) geometry.deleteAttribute("uv");
                if (geometry.attributes.normal)
                    geometry.deleteAttribute("normal");
                if (geometry.attributes.color)
                    geometry.deleteAttribute("color");
                if (geometry.index) geometry.deleteAttribute("index");

                geometries.push(geometry);
            }
        };

        this.rocks.traverse(collectGeometry);

        this.coralGroups.forEach((coralGroup) => {
            coralGroup.traverse(collectGeometry);
        });

        this.seaweeds.forEach((seaweed) => {
            if (seaweed.seaweedMesh) collectGeometry(seaweed.seaweedMesh);
        });

        if (geometries.length === 0) return;

        // Merge all geometries into one unified collision mesh
        const mergedGeometry = BufferGeometryUtils.mergeGeometries(
            geometries,
            false
        );

        // Create BVH for merged geometry
        mergedGeometry.computeBoundsTree();

        // Create mesh for visualization
        const material = new THREE.MeshBasicMaterial({
            color: 0x00ff00,
            wireframe: true,
            transparent: true,
            opacity: 0.5,
        });

        this.bvhStaticMesh = new THREE.Mesh(mergedGeometry, material);
        this.bvhStaticMesh.visible = false;

        this.app.scene.add(this.bvhStaticMesh);

        this.createBVHHelper(mergedGeometry);
    }

    /**
     * Creates visualization for BVH structure
     */
    createBVHHelper(geometry) {
        if (!geometry.boundsTree) return;

        const box = new THREE.Box3();
        geometry.boundsTree.getBoundingBox(box);

        const helper = new THREE.Box3Helper(box, 0xffff00);
        helper.visible = false;
        this.app.scene.add(helper);
        this.bvhHelper = helper;
    }

    /**
     * Updates BVH optimization state
     */
    updateBVHOptimization(value) {
        this.bvhCollisionOptimization = value;

        if (value && !this.bvhStaticMesh) {
            this.buildStaticBVH();
        }

        this.updateBVHHelperVisibility();
    }

    updateBVHHelperVisibility() {
        // Show BVH Union ONLY if boxes are enabled AND optimization is ON
        const showingBVH =
            this.showCollisionBoxes && this.bvhCollisionOptimization;

        // Show Individual OBBs ONLY if boxes are enabled AND optimization is OFF
        const showingIndividuals =
            this.showCollisionBoxes && !this.bvhCollisionOptimization;

        // Update BVH Mesh Visibility
        if (this.bvhStaticMesh) {
            this.bvhStaticMesh.visible = showingBVH;
        }
        if (this.bvhHelper) {
            this.bvhHelper.visible = showingBVH;
        }

        // Update Individual OBB Helpers Visibility
        this.collisionHelpers.forEach((helper) => {
            helper.visible = showingIndividuals;
        });
    }

    captureStaticCollisions(group, type) {
        // Skip axis objects
        if (group instanceof MyAxis) return;
        group.traverse((child) => {
            if (child.isMesh) {
                const aabb = new THREE.Box3().setFromObject(child);
                const center = new THREE.Vector3();
                const size = new THREE.Vector3();
                aabb.getCenter(center);
                aabb.getSize(size);

                // Skip meshes at origin with zero or near-zero size
                if (
                    center.equals(new THREE.Vector3(0, 0, 0)) &&
                    size.length() < 0.001
                )
                    return;

                const obb = new OBB();
                obb.center.copy(center);
                obb.halfSize.copy(size.multiplyScalar(0.5));

                this.staticObstacles.push({ obb: obb, type: type });

                this.createOBBHelper(obb, 0xff0000);
            }
        });
    }

    checkCollision(candidateOBB, candidateType) {
        if (this.bvhCollisionOptimization && this.bvhStaticMesh) {
            const center = candidateOBB.center.clone();
            const size = candidateOBB.halfSize.clone().multiplyScalar(2);

            const candidateBox = new THREE.Box3();
            candidateBox.setFromCenterAndSize(center, size);

            if (this.bvhStaticMesh.geometry.boundsTree) {
                const tempMatrix = new THREE.Matrix4();
                const result =
                    this.bvhStaticMesh.geometry.boundsTree.intersectsBox(
                        candidateBox,
                        tempMatrix
                    );
                if (result) return true;
            }
        } else {
            for (const obstacle of this.staticObstacles) {
                if (candidateType === "rock" && obstacle.type === "rock")
                    continue;
                if (candidateOBB.intersectsOBB(obstacle.obb)) return true;
            }
        }

        return false;
    }

    createKeyframeFish() {
        const numKeyframeFish = 2;

        const halfwayY =
            this.aquariumBounds.minY + this.aquariumBounds.height / 2;

        const upperHalfBounds = {
            minX: this.aquariumBounds.minX,
            maxX: this.aquariumBounds.maxX,
            minY: halfwayY + 1.0,
            maxY: this.aquariumBounds.maxY,
            minZ: this.aquariumBounds.minZ,
            maxZ: this.aquariumBounds.maxZ,
            width: this.aquariumBounds.width,
            depth: this.aquariumBounds.depth,
            height: this.aquariumBounds.height / 2,
        };

        for (let i = 0; i < numKeyframeFish; i++) {
            let animation;
            switch (i % 3) {
                case 0:
                    const keyframes = MyKeyframeAnimation.generateRandomPath(
                        upperHalfBounds,
                        8,
                        20 + Math.random() * 10
                    );
                    animation = new MyKeyframeAnimation(keyframes, {
                        loop: true,
                    });
                    break;
                case 1:
                    const centerY_1 = halfwayY + 2 + Math.random() * 3;
                    const circleKeyframes =
                        MyKeyframeAnimation.generateCircularPath(
                            new THREE.Vector3(0, centerY_1, 0),
                            5 + Math.random() * 3,
                            2,
                            12,
                            15 + Math.random() * 5
                        );
                    animation = new MyKeyframeAnimation(circleKeyframes, {
                        loop: true,
                    });
                    break;
                case 2:
                    const centerY_2 = halfwayY + 2 + Math.random() * 2;
                    const figure8Keyframes =
                        MyKeyframeAnimation.generateFigure8Path(
                            new THREE.Vector3(0, centerY_2, 0),
                            4 + Math.random() * 2,
                            16,
                            18 + Math.random() * 6
                        );
                    animation = new MyKeyframeAnimation(figure8Keyframes, {
                        loop: true,
                    });
                    break;
            }
            const fish = new MyKeyframeFish(this.app, animation, {
                scale: 0.5 + Math.random() * 0.3,
            });
            this.keyframeFish.push(fish);
            this.app.scene.add(fish);
        }
    }

    createSeaweed() {
        const numSeaweed = 15;
        const margin = 2;

        for (let i = 0; i < numSeaweed; i++) {
            let validPosition = false;
            let attempts = 0;
            let position = new THREE.Vector3();

            const height = 2 + Math.random() * 3;
            const thickness = 0.08 + Math.random() * 0.05;
            const rotationY = Math.random() * Math.PI * 2;

            const boxWidth = thickness * 6;
            const size = new THREE.Vector3(boxWidth, height, boxWidth);
            const obb = new OBB();
            obb.halfSize.copy(size.clone().multiplyScalar(0.5));

            const rotationMatrix = new THREE.Matrix4().makeRotationY(rotationY);
            const rotationMatrix3 = new THREE.Matrix3().setFromMatrix4(
                rotationMatrix
            );
            obb.rotation.copy(rotationMatrix3);

            while (!validPosition && attempts < 100) {
                attempts++;
                const x =
                    (Math.random() - 0.5) *
                    (this.aquariumBounds.width - margin);
                const z =
                    (Math.random() - 0.5) *
                    (this.aquariumBounds.depth - margin);

                const terrainHeight = this.terrain.getHeightAt(x, z);

                position.set(x, terrainHeight, z);
                obb.center.set(position.x, position.y + size.y / 2, position.z);

                if (!this.checkCollision(obb, "seaweed")) {
                    validPosition = true;
                }
            }

            if (validPosition) {
                const seaweed = new MySeaweed(this.app, {
                    height: height,
                    thickness: thickness,
                    segments: 8 + Math.floor(Math.random() * 8),
                    swaySpeed: 0.5 + Math.random() * 1.0,
                    swayAmplitude: 0.3 + Math.random() * 0.4,
                });
                seaweed.position.copy(position);
                seaweed.rotation.y = rotationY;
                if (seaweed.seaweedMesh) {
                    seaweed.seaweedMesh.castShadow = true;
                    seaweed.seaweedMesh.receiveShadow = true;
                }
                this.seaweeds.push(seaweed);
                this.app.scene.add(seaweed);
                this.staticObstacles.push({ obb: obb, type: "seaweed" });

                this.createOBBHelper(obb, 0x00ff00);

                if (seaweed.seaweedMesh) {
                    seaweed.seaweedMesh.geometry.computeBoundsTree();
                }
            }
        }
    }

    createCoralLODs() {
        const count = 12;
        const margin = 2;
        for (let i = 0; i < count; i++) {
            const detailedCoral = new MyCorals(
                this.app,
                4 + Math.floor(Math.random() * 3),
                25 + Math.random() * 20,
                0.4 + Math.random() * 0.3,
                0.08 + Math.random() * 0.04
            );
            const scaleVal = 0.8 + Math.random() * 0.4;
            const rotationY = Math.random() * Math.PI * 2;
            detailedCoral.scale.set(scaleVal, scaleVal, scaleVal);
            detailedCoral.updateMatrixWorld(true);
            const localBox = new THREE.Box3().setFromObject(detailedCoral);

            const center = new THREE.Vector3();
            const size = new THREE.Vector3();
            localBox.getCenter(center);
            localBox.getSize(size);

            const obb = new OBB();
            obb.halfSize.copy(size.multiplyScalar(0.5));
            const rotationMatrix = new THREE.Matrix4().makeRotationY(rotationY);
            const rotationMatrix3 = new THREE.Matrix3().setFromMatrix4(
                rotationMatrix
            );
            obb.rotation.copy(rotationMatrix3);
            center.applyMatrix4(rotationMatrix);

            let validPosition = false;
            let attempts = 0;
            let x, z;

            while (!validPosition && attempts < 100) {
                attempts++;
                x =
                    Math.random() * (this.aquariumBounds.width - margin * 2) +
                    this.aquariumBounds.minX +
                    margin;
                z =
                    Math.random() * (this.aquariumBounds.depth - margin * 2) +
                    this.aquariumBounds.minZ +
                    margin;

                const terrainHeight = this.terrain.getHeightAt(x, z);
                const worldPos = new THREE.Vector3(x, terrainHeight, z);
                obb.center.copy(worldPos).add(center);

                if (!this.checkCollision(obb, "coral")) {
                    validPosition = true;
                }
            }

            if (validPosition) {
                const coralLOD = new THREE.LOD();
                detailedCoral.rotation.y = rotationY;
                detailedCoral.traverse((obj) => {
                    if (obj.isMesh) {
                        obj.castShadow = true;
                        obj.receiveShadow = true;
                    }
                });
                this.buildBVHForGroup(detailedCoral);

                coralLOD.addLevel(detailedCoral, this.lodDistances[0]);

                const basicCoralMaterial = new THREE.MeshPhongMaterial({
                    color: "#ff69b4",
                    specular: "#ff1493",
                    emissive: "#000000",
                    shininess: 30,
                });
                const basicCoralGeometry = new THREE.ConeGeometry(
                    size.x / 2,
                    size.y,
                    6
                );
                basicCoralGeometry.computeBoundsTree();

                const basicCoral = new THREE.Mesh(
                    basicCoralGeometry,
                    basicCoralMaterial
                );
                basicCoral.position.set(0, size.y / 2, 0);
                basicCoral.rotation.y = rotationY;
                basicCoral.scale.set(scaleVal, scaleVal, scaleVal);
                basicCoral.castShadow = true;
                basicCoral.receiveShadow = true;
                coralLOD.addLevel(basicCoral, this.lodDistances[2]);

                coralLOD.position.set(x, this.terrain.getHeightAt(x, z), z);

                this.coralGroups.push(detailedCoral);
                this.app.scene.add(coralLOD);
                this.staticObstacles.push({ obb: obb, type: "coral" });

                this.createOBBHelper(obb, 0x0000ff);
            }
        }
    }

    // Determines the main parent object for picking purposes
    getPickingParent(mesh) {
        let isRock = false;
        let temp = mesh;
        while (temp) {
            if (temp === this.rocks) {
                isRock = true;
                break;
            }
            temp = temp.parent;
        }

        if (isRock) {
            return mesh.parent;
        }

        let current = mesh;
        while (
            current.parent &&
            current.parent !== this.app.scene &&
            current.parent !== this.boidGroup
        ) {
            current = current.parent;
        }
        return current;
    }

    // Sets up event listener for mouse clicks to enable object picking
    enablePicking() {
        const canvas = this.app.renderer.domElement;

        canvas.addEventListener("pointerdown", (event) => {
            const rect = canvas.getBoundingClientRect();
            this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

            this.raycaster.setFromCamera(this.mouse, this.app.activeCamera);

            if (this.terrain && this.sandPuffs) {
                const terrainIntersects = this.raycaster.intersectObject(
                    this.terrain,
                    true
                );

                if (terrainIntersects.length > 0) {
                    const hitPoint = terrainIntersects[0].point;
                    this.sandPuffs.explode(hitPoint);
                }
            }

            const pickableObjects = [];

            pickableObjects.push(this.rocks);

            this.seaweeds.forEach((s) => {
                if (s.seaweedMesh) pickableObjects.push(s.seaweedMesh);
            });

            this.app.scene.traverse((obj) => {
                if (obj.isLOD) pickableObjects.push(obj);
            });

            if (this.boidGroup && this.boidGroup.boids) {
                this.boidGroup.boids.forEach((boid) => {
                    // UPDATED: Push the visualRoot (LOD) instead of just fishMesh
                    if (boid.visualRoot) pickableObjects.push(boid.visualRoot);
                });
            }

            if (this.submarine) pickableObjects.push(this.submarine);
            this.keyframeFish.forEach((kf) => pickableObjects.push(kf));

            const intersects = this.raycaster.intersectObjects(
                pickableObjects,
                true
            );

            if (intersects.length > 0) {
                const hitMesh = intersects[0].object;
                const mainObject = this.getPickingParent(hitMesh);
                this.handleObjectSelection(mainObject);
            } else {
                this.deselectObject();
            }
        });
    }

    // Highlights the selected object by changing its material colors
    handleObjectSelection(object) {
        if (this.selectedObject === object) return;
        this.deselectObject();
        this.selectedObject = object;
        console.log("Selected Group:", object);

        object.traverse((child) => {
            if (child.isMesh && child.material) {
                const materials = Array.isArray(child.material)
                    ? child.material
                    : [child.material];

                if (Array.isArray(child.material)) {
                    child.material = child.material.map((m) => m.clone());
                } else {
                    child.material = child.material.clone();
                }

                const activeMaterials = Array.isArray(child.material)
                    ? child.material
                    : [child.material];

                activeMaterials.forEach((m) => {
                    if (m.userData.originalColor === undefined) {
                        if (m.uniforms && m.uniforms.uColor) {
                            m.userData.originalColor =
                                m.uniforms.uColor.value.getHex();
                            m.userData.isShader = true;
                        } else {
                            m.userData.originalColor = m.color.getHex();
                            m.userData.isShader = false;
                        }

                        if (m.emissive) {
                            m.userData.originalEmissive = m.emissive.getHex();
                        }
                    }

                    if (m.userData.isShader) {
                        m.uniforms.uColor.value.setHex(0xff0000);
                    } else {
                        m.color.setHex(0xffaaaa); // Pinkish tint
                        if (m.emissive) m.emissive.setHex(0xff0000); // Red glow
                    }
                });
            }
        });
    }

    // Reverts the selected object's materials to their original colors
    deselectObject() {
        if (this.selectedObject) {
            const object = this.selectedObject;

            object.traverse((child) => {
                if (child.isMesh && child.material) {
                    const materials = Array.isArray(child.material)
                        ? child.material
                        : [child.material];

                    materials.forEach((m) => {
                        if (m.userData.originalColor !== undefined) {
                            if (m.userData.isShader) {
                                m.uniforms.uColor.value.setHex(
                                    m.userData.originalColor
                                );
                            } else {
                                m.color.setHex(m.userData.originalColor);
                                if (
                                    m.emissive &&
                                    m.userData.originalEmissive !== undefined
                                ) {
                                    m.emissive.setHex(
                                        m.userData.originalEmissive
                                    );
                                }
                            }

                            delete m.userData.originalColor;
                            delete m.userData.originalEmissive;
                            delete m.userData.isShader;
                        }
                    });
                }
            });

            this.selectedObject = null;
        }
    }

    // Toggles wireframe mode for all mesh materials in the scene
    updateWireframeMode(value) {
        this.wireframeMode = value;
        this.app.scene.traverse((object) => {
            if (object.isMesh && object.material) {
                const applyMat = (mat) => {
                    if (!mat) return;
                    if (this.wireframeMode) {
                        if (!this._originalWireframe.has(mat)) {
                            this._originalWireframe.set(mat, !!mat.wireframe);
                        }
                        mat.wireframe = true;
                    } else {
                        if (this._originalWireframe.has(mat)) {
                            mat.wireframe = !!this._originalWireframe.get(mat);
                            this._originalWireframe.delete(mat);
                        } else {
                            mat.wireframe = false;
                        }
                    }
                };
                if (Array.isArray(object.material)) {
                    object.material.forEach(applyMat);
                } else {
                    applyMat(object.material);
                }
            }
        });
    }

    // Main update loop called every frame
    update(deltaTime) {
        if (this.boidGroup) this.boidGroup.update(deltaTime);
        if (this.submarine) {
            this.submarine.update(deltaTime, this.staticObstacles);
            const submarineCamera = this.app.cameras["Submarine"];
            if (submarineCamera) {
                const cameraOffset = new THREE.Vector3(0.6, 1.6, 0);
                cameraOffset.applyEuler(this.submarine.rotation);
                submarineCamera.position
                    .copy(this.submarine.position)
                    .add(cameraOffset);
                submarineCamera.rotation.set(
                    0,
                    this.submarine.rotation.y - Math.PI / 2,
                    this.submarine.rotation.z
                );
            }

            if (
                this.app.periscopeEffect &&
                !this.app.periscopeEffect.submarine
            ) {
                this.app.periscopeEffect.setSubmarine(this.submarine);
            }
        }

        for (const fish of this.keyframeFish) {
            if (fish.update) fish.update(deltaTime, this.staticObstacles);
        }

        if (this.marineSnow) this.marineSnow.update(deltaTime);

        if (this.risingBubbles) {
            this.bubbleLODStatus = this.risingBubbles.update(deltaTime);
        }

        if (this.sandPuffs) this.sandPuffs.update(deltaTime);

        for (const seaweed of this.seaweeds)
            if (seaweed.update) seaweed.update(deltaTime);
        for (const coral of this.coralGroups)
            if (coral.update) coral.update(deltaTime);
    }
}

export { MyContents };