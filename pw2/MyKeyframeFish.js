import * as THREE from "three";
// We still import OBB to READ the obstacles, but we won't create one for the fish
import { OBB } from "three/addons/math/OBB.js";
import { MyAnimatedFish } from "./MyAnimatedFish.js";

/**
 * MyKeyframeFish - An animated fish that follows a path but steers around obstacles
 */
class MyKeyframeFish extends THREE.Object3D {
    constructor(app, keyframeAnimation, options = {}) {
        super();
        this.app = app;
        this.animation = keyframeAnimation;
        this.options = options;

        // Avoidance settings
        this.avoidanceRadius = 2.5; // How close to an object before we react
        this.maxRepulse = 2.0; // How hard we push away

        // Create the visual fish mesh
        this.createFish();

        // Initialize position
        if (this.animation && this.animation.keyframes.length > 0) {
            const initialTransform = this.animation.getInterpolatedTransform(0);
            if (initialTransform) {
                this.position.copy(initialTransform.position);
                this.rotation.copy(initialTransform.rotation);
            }
        }
    }

    /**
     * Create the animated fish mesh
     */
    createFish() {
        const baseCoords = [
            -1, 0, 0, 0, 0, 0.5, 0, 1, 0, 0, 0, -0.5, 0, -1, 0, 2.5, 0, 0, 3.5,
            0, 0, 4, 1, 0, 4, -0.5, 0,
        ];

        const colors = ["#1e90ff"];
        const randomColor = colors[Math.floor(Math.random() * colors.length)];

        const animationParams = {
            color: this.options.color || randomColor,
            swimSpeed: this.options.swimSpeed || 1.5 + Math.random() * 1.0,
            tailWagAmplitude:
                this.options.tailWagAmplitude || 0.4 + Math.random() * 0.3,
        };

        this.fish = new MyAnimatedFish(
            this.app,
            ...baseCoords,
            animationParams
        );

        const scale = this.options.scale || 0.4 + Math.random() * 0.3;
        this.fish.scale.set(scale, scale, scale);

        this.add(this.fish);
    }

    /**
     * Update the fish position based on keyframes + obstacle avoidance
     */
    update(deltaTime, obstacles = []) {
        let transform = null;
        if (this.animation) {
            transform = this.animation.update(deltaTime);
        }

        if (!transform) return;

        const avoidanceOffset = this.calculateAvoidance(
            transform.position,
            obstacles
        );

        this.position.copy(transform.position).add(avoidanceOffset);

        this.rotation.y = transform.rotation.y;
        this.rotation.x = transform.rotation.x;

        // Update internal swimming animation
        if (this.fish && this.fish.update) {
            this.fish.update(deltaTime);
        }
    }

    /**
     * Checks static obstacles and returns a vector pushing the fish away
     */
    calculateAvoidance(targetPosition, obstacles) {
        const pushVector = new THREE.Vector3(0, 0, 0);
        const closestPoint = new THREE.Vector3();

        for (const obstacle of obstacles) {
            if (!obstacle.obb) continue;

            // Quick distance check to center (optimization)
            // Use the obstacle's halfSize length as a rough radius
            const boxRadius = obstacle.obb.halfSize.length();
            const distToCenter = targetPosition.distanceTo(obstacle.obb.center);

            // If we are way outside the possible range, skip precise math
            if (distToCenter > boxRadius + this.avoidanceRadius) {
                continue;
            }

            // Precise Check: Find closest point on the box surface to the fish
            obstacle.obb.clampPoint(targetPosition, closestPoint);
            const distToSurface = targetPosition.distanceTo(closestPoint);

            // If we are too close to the surface
            if (distToSurface < this.avoidanceRadius) {
                const diff = new THREE.Vector3();

                // Calculate vector AWAY from the surface point
                diff.subVectors(targetPosition, closestPoint);

                // Special case: If inside the box (dist ~ 0), push away from center
                if (diff.lengthSq() < 0.0001) {
                    diff.subVectors(targetPosition, obstacle.obb.center);
                }

                diff.normalize();

                // The closer we are, the stronger the push
                const strength = 1.0 - distToSurface / this.avoidanceRadius;

                // Add to total push vector
                diff.multiplyScalar(strength * this.maxRepulse);
                pushVector.add(diff);
            }
        }

        return pushVector;
    }

    getAnimationTime() {
        return this.animation ? this.animation.currentTime : 0;
    }

    resetAnimation() {
        if (this.animation) {
            this.animation.reset();
        }
    }
}

export { MyKeyframeFish };
