import * as THREE from "three";
import { MyBoid } from "./MyBoid.js";

/**
 * MyBoidGroup - Manages a group of boids (fish) with spatial partitioning for efficient neighbor queries
 */
class MySpatialGrid {
    constructor(bounds, cellSize) {
        this.bounds = bounds;
        this.cellSize = cellSize;
        this.cells = new Map();
    }

    clear() {
        this.cells.clear();
    }

    getKey(position) {
        const x = Math.floor(position.x / this.cellSize);
        const y = Math.floor(position.y / this.cellSize);
        const z = Math.floor(position.z / this.cellSize);
        return `${x},${y},${z}`;
    }

    add(entity, type) {
        const pos = entity.obb ? entity.obb.center : entity.position;
        if (!pos) return;

        const key = this.getKey(pos);
        if (!this.cells.has(key)) {
            this.cells.set(key, []);
        }
        this.cells.get(key).push({ entity, type });
    }

    query(position) {
        const results = [];
        const cx = Math.floor(position.x / this.cellSize);
        const cy = Math.floor(position.y / this.cellSize);
        const cz = Math.floor(position.z / this.cellSize);

        for (let x = cx - 1; x <= cx + 1; x++) {
            for (let y = cy - 1; y <= cy + 1; y++) {
                for (let z = cz - 1; z <= cz + 1; z++) {
                    const key = `${x},${y},${z}`;
                    if (this.cells.has(key)) {
                        const cellContent = this.cells.get(key);
                        for (let i = 0; i < cellContent.length; i++) {
                            results.push(cellContent[i]);
                        }
                    }
                }
            }
        }
        return results;
    }
}

class MyBoidGroup extends THREE.Object3D {
    constructor(
        app,
        aquariumBounds,
        boidCount = 20,
        submarine = null,
        obstacles = [],
        keyframeFish = []
    ) {
        super();
        this.app = app;
        this.aquariumBounds = aquariumBounds;
        this.boidCount = boidCount;
        this.boids = [];
        this.submarine = submarine;
        this.obstacles = obstacles;
        this.keyframeFish = keyframeFish;

        this.useBVH = true;
        this.showBVHVisuals = false;

        this.grid = new MySpatialGrid(this.aquariumBounds, 5.0);

        this.maxVisualHelpers = 20;
        this.helperPool = [];
        this.initHelperPool();

        this.init();
    }

    initHelperPool() {
        for (let i = 0; i < this.maxVisualHelpers; i++) {
            const box = new THREE.Box3();
            const helper = new THREE.Box3Helper(box, 0xffff00);
            helper.visible = false;
            this.add(helper); 
            this.helperPool.push({ box, helper });
        }
    }

    init() {
        for (let i = 0; i < this.boidCount; i++) {
            const boid = new MyBoid(this.app, this.aquariumBounds, this);
            this.boids.push(boid);
            this.add(boid);
        }
    }

    updateGridCellSize(newSize) {
        const safeSize = Math.max(newSize, 2.0);
        this.grid.cellSize = safeSize;
    }

    update(deltaTime) {
        if (this.useBVH) {
            this.grid.clear();
            for (const boid of this.boids) this.grid.add(boid, "boid");
            if (this.submarine) this.grid.add(this.submarine, "predator");
            for (const fish of this.keyframeFish)
                this.grid.add(fish, "predator");
            for (const obs of this.obstacles) this.grid.add(obs, "obstacle");
        } else {
            this.hideAllVisuals();
        }

        const processedBoidsForVisuals = new Set();
        let activeHelperIndex = 0;

        for (const boid of this.boids) {
            let relevantEntities = null;

            if (this.useBVH) {
                relevantEntities = this.grid.query(boid.position);

                if (
                    this.showBVHVisuals &&
                    !processedBoidsForVisuals.has(boid)
                ) {
                    if (activeHelperIndex < this.helperPool.length) {
                        const currentHelperObj =
                            this.helperPool[activeHelperIndex];

                        currentHelperObj.box.makeEmpty();
                        currentHelperObj.helper.visible = true;

                        for (const item of relevantEntities) {
                            const entity = item.entity;

                            if (entity.obb)
                                currentHelperObj.box.expandByPoint(
                                    entity.obb.center
                                );
                            else
                                currentHelperObj.box.expandByPoint(
                                    entity.position
                                );

                            if (item.type === "boid") {
                                processedBoidsForVisuals.add(entity);
                            }
                        }

                        currentHelperObj.box.expandByScalar(1.0);

                        activeHelperIndex++;
                    }
                }
            }

            boid.update(deltaTime, relevantEntities);
        }

        if (this.showBVHVisuals) {
            for (let i = activeHelperIndex; i < this.helperPool.length; i++) {
                this.helperPool[i].helper.visible = false;
            }
        } else {
            this.hideAllVisuals();
        }
    }

    hideAllVisuals() {
        for (const h of this.helperPool) {
            h.helper.visible = false;
        }
    }

    addBoid(boid) {
        this.boids.push(boid);
        this.add(boid);
        this.boidCount = this.boids.length;
    }

    removeBoid(boid) {
        const index = this.boids.indexOf(boid);
        if (index > -1) {
            this.boids.splice(index, 1);
            this.remove(boid);
            this.boidCount = this.boids.length;
        }
    }

    getBoidCount() {
        return this.boids.length;
    }
}

MyBoidGroup.prototype.isGroup = true;

export { MyBoidGroup };
