import * as THREE from "three";

/**
 * MyKeyframeAnimation - Handles keyframe-based animation for fish movement
 * Interpolates position and orientation along a predefined or random path
 */
class MyKeyframeAnimation {
    constructor(keyframes, options = {}) {
        this.keyframes = keyframes; // Array of {time, position, rotation}
        this.duration = options.duration || this.calculateDuration();
        this.loop = options.loop !== undefined ? options.loop : true;
        this.currentTime = 0;
        this.isPlaying = true;

        // Sort keyframes by time
        this.keyframes.sort((a, b) => a.time - b.time);
    }

    /**
     * Calculate total duration from keyframes
     */
    calculateDuration() {
        if (this.keyframes.length === 0) return 0;
        return this.keyframes[this.keyframes.length - 1].time;
    }

    /**
     * Generate a random underwater path with smooth curves
     */
    static generateRandomPath(aquariumBounds, numKeyframes = 8, duration = 20) {
        const keyframes = [];
        const margin = 2;

        for (let i = 0; i < numKeyframes; i++) {
            const t = (i / (numKeyframes - 1)) * duration;

            // Random position within aquarium bounds
            const position = new THREE.Vector3(
                THREE.MathUtils.randFloat(
                    aquariumBounds.minX + margin,
                    aquariumBounds.minX + aquariumBounds.width - margin
                ),
                THREE.MathUtils.randFloat(
                    aquariumBounds.minY + margin,
                    aquariumBounds.minY + aquariumBounds.height - margin
                ),
                THREE.MathUtils.randFloat(
                    aquariumBounds.minZ + margin,
                    aquariumBounds.minZ + aquariumBounds.depth - margin
                )
            );

            keyframes.push({
                time: t,
                position: position,
                rotation: new THREE.Euler(0, 0, 0), 
            });
        }

        return keyframes;
    }

    /**
     * Generate a circular patrol path
     */
    static generateCircularPath(
        center,
        radius,
        height,
        numKeyframes = 12,
        duration = 15
    ) {
        const keyframes = [];

        for (let i = 0; i < numKeyframes; i++) {
            const t = (i / numKeyframes) * duration;
            const angle = (i / numKeyframes) * Math.PI * 2;

            const position = new THREE.Vector3(
                center.x + Math.cos(angle) * radius,
                center.y + Math.sin(t * 0.5) * height, // Vertical sine wave
                center.z + Math.sin(angle) * radius
            );

            keyframes.push({
                time: t,
                position: position,
                rotation: new THREE.Euler(0, angle + Math.PI / 2, 0),
            });
        }

        return keyframes;
    }

    /**
     * Generate a figure-8 path
     */
    static generateFigure8Path(center, size, numKeyframes = 16, duration = 20) {
        const keyframes = [];

        for (let i = 0; i < numKeyframes; i++) {
            const t = (i / numKeyframes) * duration;
            const angle = (i / numKeyframes) * Math.PI * 2;

            const position = new THREE.Vector3(
                center.x + Math.sin(angle) * size,
                center.y + Math.sin(angle * 2) * (size * 0.3),
                center.z + Math.sin(angle * 2) * size * 0.5
            );

            keyframes.push({
                time: t,
                position: position,
                rotation: new THREE.Euler(0, 0, 0),
            });
        }

        return keyframes;
    }

    /**
     * Update animation
     */
    update(deltaTime) {
        if (!this.isPlaying) return null;

        this.currentTime += deltaTime;

        // Handle looping
        if (this.currentTime > this.duration) {
            if (this.loop) {
                this.currentTime = this.currentTime % this.duration;
            } else {
                this.currentTime = this.duration;
                this.isPlaying = false;
                return null;
            }
        }

        return this.getInterpolatedTransform(this.currentTime);
    }

    /**
     * Get interpolated position and rotation at current time
     */
    getInterpolatedTransform(time) {
        if (this.keyframes.length === 0) return null;
        if (this.keyframes.length === 1) {
            return {
                position: this.keyframes[0].position.clone(),
                rotation: this.keyframes[0].rotation.clone(),
            };
        }

        // Find surrounding keyframes
        let keyframe1 = this.keyframes[0];
        let keyframe2 = this.keyframes[this.keyframes.length - 1];

        for (let i = 0; i < this.keyframes.length - 1; i++) {
            if (
                time >= this.keyframes[i].time &&
                time <= this.keyframes[i + 1].time
            ) {
                keyframe1 = this.keyframes[i];
                keyframe2 = this.keyframes[i + 1];
                break;
            }
        }

        // Calculate interpolation factor
        const timeDiff = keyframe2.time - keyframe1.time;
        const t = timeDiff > 0 ? (time - keyframe1.time) / timeDiff : 0;

        // Smooth interpolation using smoothstep
        const smoothT = this.smoothstep(t);

        // Interpolate position
        const position = new THREE.Vector3().lerpVectors(
            keyframe1.position,
            keyframe2.position,
            smoothT
        );

        // Calculate rotation based on movement direction
        const direction = new THREE.Vector3()
            .subVectors(keyframe2.position, keyframe1.position)
            .normalize();

        // Calculate rotation to face movement direction
        const rotation = new THREE.Euler();
        if (direction.length() > 0.001) {
            // Y rotation (heading)
            rotation.y = Math.atan2(direction.x, direction.z) + Math.PI / 2;
            // X rotation (pitch)
            rotation.x = -Math.asin(direction.y);
        }

        return { position, rotation };
    }

    /**
     * Smooth interpolation function (smoothstep)
     */
    smoothstep(t) {
        return t * t * (3 - 2 * t);
    }

    /**
     * Control playback
     */
    play() {
        this.isPlaying = true;
    }

    pause() {
        this.isPlaying = false;
    }

    reset() {
        this.currentTime = 0;
        this.isPlaying = true;
    }

    setSpeed(speed) {
        this.speed = speed;
    }
}

export { MyKeyframeAnimation };
