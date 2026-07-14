import { MyRock } from "./MyRock.js";
import * as THREE from "three";

/**
 * This class creates groups of rocks with different sizes spread across the terrain.
 * Uses a scene graph structure: MyRocks -> Groups -> Individual MyRock instances
 */
class MyRocks extends THREE.Object3D {
    constructor(app, numGroups = 8, aquariumBounds, terrain = null) {
        super();
        this.app = app;
        this.numGroups = numGroups;
        this.aquariumBounds = aquariumBounds;
        this.terrain = terrain;

        const margin = 3;

        this.rockGroups = [];

        for (let i = 0; i < this.numGroups; i++) {
            const rockGroup = this.createRockGroup();
            const x =
                (Math.random() - 0.5) *
                (this.aquariumBounds.width - margin * 2);
            const z =
                (Math.random() - 0.5) *
                (this.aquariumBounds.depth - margin * 2);
            rockGroup.position.set(x, 0, z); // We'll set individual rock heights based on terrain
            this.applyTerrainHeights(rockGroup);
            this.add(rockGroup);
            this.rockGroups.push(rockGroup);
        }
    }

    /**
     * Creates a single group of rocks clustered together
     */
    createRockGroup() {
        const rockGroup = new THREE.Group();

        const rocksPerGroup = 3 + Math.floor(Math.random() * 5);

        const groupBaseScale = 0.4 + Math.random() * 1.2; // Scale between 0.4 and 1.6

        for (let j = 0; j < rocksPerGroup; j++) {
            const rock = new MyRock(this.app);

            const clusterRadius = 2 + Math.random() * 2;
            const angle = Math.random() * Math.PI * 2;
            const distance = Math.random() * clusterRadius;

            rock.position.set(
                Math.cos(angle) * distance,
                0,
                Math.sin(angle) * distance
            );

            const rockScale = groupBaseScale * (0.6 + Math.random() * 0.8); // 60% to 140% of group base
            rock.scale.set(rockScale, rockScale, rockScale);

            rock.rotation.y = Math.random() * Math.PI * 2;

            // Enable shadow for each rock mesh
            if (rock.isMesh) {
                rock.castShadow = true;
                rock.receiveShadow = true;
            }

            rockGroup.add(rock);
        }

        return rockGroup;
    }

    /**
     * Adjusts each rock in a group so it "sits" on the terrain surface, following waves.
     */
    applyTerrainHeights(rockGroup) {
        if (!this.terrain) {
            rockGroup.position.y = this.aquariumBounds.minY;
            return;
        }

        rockGroup.children.forEach((rock) => {
            if (!rock.isObject3D) return;
            const worldX = rockGroup.position.x + rock.position.x;
            const worldZ = rockGroup.position.z + rock.position.z;
            const terrainY = this.terrain.getHeightAt(worldX, worldZ);
            const halfHeight = rock.scale.y; 
            const sinkFactor = 0.5;
            rock.position.y =
                terrainY + halfHeight * (1 - sinkFactor) - rockGroup.position.y;
        });
    }
}

MyRocks.prototype.isGroup = true;

export { MyRocks };
