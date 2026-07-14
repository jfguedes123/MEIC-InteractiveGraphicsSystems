import * as THREE from "three";
import { MyAnimatedFish } from "./MyAnimatedFish.js";

class MyBoid extends THREE.Object3D {
    constructor(app, aquariumBounds, boidGroup = null) {
        super();
        this.app = app;
        this.aquariumBounds = aquariumBounds;
        this.boidGroup = boidGroup;

        // Boid physics parameters
        this._velocity = new THREE.Vector3();
        this._acceleration = new THREE.Vector3();

        // Boid behavior parameters
        this.maxSpeed = 0.5;
        this.maxForce = 0.05;
        this.perceptionRadius = 3.0;
        this.avoidanceRadius = 1.5;

        // Unified avoidance params
        this.predatorAvoidanceRadius = 2.5;
        this.obstacleAvoidanceRadius = 2.0;

        this.size = 0.3 + Math.random() * 0.2;
        this.color = this.getRandomFishColor();

        this.initializeRandom();
        this.createVisual();
    }

    initializeRandom() {
        const margin = 1;

        const minSpawnY =
            this.aquariumBounds.minY + this.aquariumBounds.height / 2;

        this.position.set(
            Math.random() * (this.aquariumBounds.width - margin * 2) +
                this.aquariumBounds.minX +
                margin,
            Math.random() * (this.aquariumBounds.height / 2 - margin * 2) +
                minSpawnY +
                margin,
            Math.random() * (this.aquariumBounds.depth - margin * 2) +
                this.aquariumBounds.minZ +
                margin
        );
        this._velocity.set(
            (Math.random() - 0.5) * this.maxSpeed,
            (Math.random() - 0.5) * this.maxSpeed,
            (Math.random() - 0.5) * this.maxSpeed
        );
    }

    getRandomFishColor() {
        const colors = [
            "#ff8c00", "#ff6600", "#ffcc00", "#ff4444",
            "#00ffaa", "#aa00ff", "#ff88ff", "#32cd32",
            "#ff69b4", "#ffd700",
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    createVisual() {
        const lod = new THREE.LOD();

        const baseCoords = [
            -1, 0, 0, 0, 0, 0.5, 0, 1, 0, 0, 0, -0.5, 0, -1, 0, 2.5, 0, 0, 3.5,
            0, 0, 4, 1, 0, 4, -0.5, 0,
        ];
        
        const animationParams = {
            color: this.color,
            swimSpeed: 1.5 + Math.random() * 1.0,
            swimAmplitude: 0.3 + Math.random() * 0.3,
            tailWagSpeed: 2.5 + Math.random() * 2.0,
            tailWagAmplitude: 0.5 + Math.random() * 0.3,
        };

        const fish = new MyAnimatedFish(
            this.app,
            ...baseCoords,
            animationParams
        );
        fish.scale.set(this.size, this.size, this.size);
        fish.rotation.z = Math.PI / 2; // Original orientation
        
        // Add High Detail at distance 0
        lod.addLevel(fish, 0);

        // 2. Low Detail (Simple Parallelepiped)
        // Approximate size based on fish geometry
        const boxGeometry = new THREE.BoxGeometry(4 * this.size, 1.5 * this.size, 0.5 * this.size);
        const boxMaterial = new THREE.MeshBasicMaterial({ color: this.color });
        const box = new THREE.Mesh(boxGeometry, boxMaterial);
        
        // Match rotation of the fish
        box.rotation.z = Math.PI / 2; 

        // Add Low Detail at distance 15 (Simple X distance)
        lod.addLevel(box, 45);

        this.add(lod);
        
        // Store references
        this.fishMesh = fish; // To update animation
        this.visualRoot = lod; // To update rotation/orientation
    }

    /**
     * Update loop
     * @param {Number} deltaTime
     * @param {Array} nearbyEntities 
     */
    update(deltaTime, nearbyEntities = null) {
        if (!this.boidGroup) return;

        this._acceleration.set(0, 0, 0);

        let neighbors, obstacles, predators;

        if (nearbyEntities) {
            neighbors = [];
            obstacles = [];
            predators = [];

            for (const item of nearbyEntities) {
                if (item.type === "boid") neighbors.push(item.entity);
                else if (item.type === "obstacle") obstacles.push(item.entity);
                else if (item.type === "predator") predators.push(item.entity);
            }
        } else {
            neighbors = this.boidGroup.boids;
            obstacles = this.boidGroup.obstacles;
            predators = [];
            if (this.boidGroup.submarine)
                predators.push(this.boidGroup.submarine);
            if (this.boidGroup.keyframeFish)
                predators.push(...this.boidGroup.keyframeFish);
        }

        const flockingForce = this.flock(neighbors);
        this._acceleration.add(flockingForce);

        const boundaryForce = this.avoidBoundaries();
        this._acceleration.add(boundaryForce);

        const obstacleForce = this.avoidObstacles(obstacles);
        this._acceleration.add(obstacleForce);

        const predatorForce = this.avoidPredators(predators);
        this._acceleration.add(predatorForce);

        // Physics Update
        this._velocity.add(this._acceleration);
        const maxSpeed = 0.1;
        this._velocity.clampScalar(-maxSpeed, maxSpeed);
        this.position.add(this._velocity);

        // Visual Update 
        if (this.fishMesh && this.fishMesh.update) {
            this.fishMesh.update(deltaTime);
        }

        // Rotation Update (Applied to the LOD container)
        if (this._velocity.lengthSq() > 0.0001) {
            const forward = new THREE.Vector3(-1, 0, 0);
            const velocityDir = this._velocity.clone().normalize();
            const targetQuat = new THREE.Quaternion().setFromUnitVectors(
                forward,
                velocityDir
            );
            
            // Apply rotation to the visualRoot (LOD)
            if (this.visualRoot) {
                this.visualRoot.quaternion.slerp(targetQuat, 0.1);
            }
        }

        this.enforceBoundaries();
    }

    flock(neighbors) {
        const separation = this.separate(neighbors);
        const alignment = this.align(neighbors);
        const cohesion = this.cohere(neighbors);

        separation.multiplyScalar(1.5);
        alignment.multiplyScalar(1.0);
        cohesion.multiplyScalar(1.0);

        const flockingForce = new THREE.Vector3();
        flockingForce.add(separation);
        flockingForce.add(alignment);
        flockingForce.add(cohesion);

        return flockingForce;
    }

    separate(neighbors) {
        const steer = new THREE.Vector3();
        let count = 0;

        for (const other of neighbors) {
            if (other === this) continue;

            const distance = this.position.distanceTo(other.position);
            if (distance > 0 && distance < this.avoidanceRadius) {
                const diff = new THREE.Vector3();
                diff.subVectors(this.position, other.position);
                diff.normalize();
                diff.divideScalar(distance);
                steer.add(diff);
                count++;
            }
        }

        if (count > 0) {
            steer.divideScalar(count);
            steer.normalize();
            steer.multiplyScalar(this.maxSpeed);
            steer.sub(this._velocity);
            steer.clampScalar(-this.maxForce, this.maxForce);
        }
        return steer;
    }

    align(neighbors) {
        const sum = new THREE.Vector3();
        let count = 0;

        for (const other of neighbors) {
            if (other === this) continue;

            const distance = this.position.distanceTo(other.position);
            if (distance > 0 && distance < this.perceptionRadius) {
                sum.add(other._velocity);
                count++;
            }
        }

        if (count > 0) {
            sum.divideScalar(count);
            sum.normalize();
            sum.multiplyScalar(this.maxSpeed);
            const steer = new THREE.Vector3();
            steer.subVectors(sum, this._velocity);
            steer.clampScalar(-this.maxForce, this.maxForce);
            return steer;
        }
        return new THREE.Vector3();
    }

    cohere(neighbors) {
        const sum = new THREE.Vector3();
        let count = 0;

        for (const other of neighbors) {
            if (other === this) continue;

            const distance = this.position.distanceTo(other.position);
            if (distance > 0 && distance < this.perceptionRadius) {
                sum.add(other.position);
                count++;
            }
        }

        if (count > 0) {
            sum.divideScalar(count);
            return this.seek(sum);
        }
        return new THREE.Vector3();
    }

    seek(target) {
        const desired = new THREE.Vector3();
        desired.subVectors(target, this.position);
        desired.normalize();
        desired.multiplyScalar(this.maxSpeed);

        const steer = new THREE.Vector3();
        steer.subVectors(desired, this._velocity);
        steer.clampScalar(-this.maxForce, this.maxForce);
        return steer;
    }

    avoidObstacles(obstacles) {
        const steer = new THREE.Vector3();

        if (!obstacles || obstacles.length === 0) {
            return steer;
        }

        const closestPoint = new THREE.Vector3();

        for (const obstacle of obstacles) {
            if (!obstacle.obb) continue;

            const boxRadius = obstacle.obb.halfSize.length();
            const distToCenter = this.position.distanceTo(obstacle.obb.center);

            if (distToCenter > boxRadius + this.obstacleAvoidanceRadius) {
                continue;
            }

            obstacle.obb.clampPoint(this.position, closestPoint);
            const distToSurface = this.position.distanceTo(closestPoint);

            if (distToSurface < this.obstacleAvoidanceRadius) {
                const diff = new THREE.Vector3();
                diff.subVectors(this.position, closestPoint);

                if (diff.lengthSq() < 0.0001) {
                    diff.subVectors(this.position, obstacle.obb.center);
                }

                diff.normalize();
                const weight = 1 - distToSurface / this.obstacleAvoidanceRadius;

                diff.multiplyScalar(this.maxSpeed * weight * 2.0);
                steer.add(diff);
            }
        }

        if (steer.lengthSq() > 0) {
            steer.sub(this._velocity);
            steer.clampScalar(-this.maxForce * 3, this.maxForce * 3);
        }

        return steer;
    }

    avoidPredators(predators) {
        const steer = new THREE.Vector3();
        if (!predators || predators.length === 0) return steer;

        for (const predator of predators) {
            const distance = this.position.distanceTo(predator.position);

            if (distance < this.predatorAvoidanceRadius && distance > 0) {
                const diff = new THREE.Vector3();
                diff.subVectors(this.position, predator.position);
                diff.normalize();

                const weight = 1 - distance / this.predatorAvoidanceRadius;
                diff.multiplyScalar(this.maxSpeed * weight);
                steer.add(diff);
            }
        }

        if (steer.lengthSq() > 0) {
            steer.sub(this._velocity);
            steer.clampScalar(-this.maxForce * 2, this.maxForce * 2);
        }

        return steer;
    }

    avoidBoundaries() {
        const desired = new THREE.Vector3();
        const boundaryMargin = 2.0;

        if (this.position.x < this.aquariumBounds.minX + boundaryMargin) {
            desired.x = this.maxSpeed;
        } else if (
            this.position.x >
            this.aquariumBounds.maxX - boundaryMargin
        ) {
            desired.x = -this.maxSpeed;
        }

        if (this.position.y < this.aquariumBounds.minY + boundaryMargin) {
            desired.y = this.maxSpeed;
        } else if (
            this.position.y >
            this.aquariumBounds.maxY - boundaryMargin
        ) {
            desired.y = -this.maxSpeed;
        }

        if (this.position.z < this.aquariumBounds.minZ + boundaryMargin) {
            desired.z = this.maxSpeed;
        } else if (
            this.position.z >
            this.aquariumBounds.maxZ - boundaryMargin
        ) {
            desired.z = -this.maxSpeed;
        }

        if (desired.length() > 0) {
            desired.normalize();
            desired.multiplyScalar(this.maxSpeed);
            const steer = new THREE.Vector3();
            steer.subVectors(desired, this._velocity);
            steer.clampScalar(-this.maxForce, this.maxForce);
            return steer;
        }

        return new THREE.Vector3();
    }

    enforceBoundaries() {
        const margin = 0.5;
        this.position.x = THREE.MathUtils.clamp(
            this.position.x,
            this.aquariumBounds.minX + margin,
            this.aquariumBounds.maxX - margin
        );
        this.position.y = THREE.MathUtils.clamp(
            this.position.y,
            this.aquariumBounds.minY + margin,
            this.aquariumBounds.maxY - margin
        );
        this.position.z = THREE.MathUtils.clamp(
            this.position.z,
            this.aquariumBounds.minZ + margin,
            this.aquariumBounds.maxZ - margin
        );
    }
}

MyBoid.prototype.isGroup = true;
export { MyBoid };