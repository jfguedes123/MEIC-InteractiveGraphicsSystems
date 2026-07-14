import * as THREE from "three";

/*
 * Particle system that simulates sand puffs in the underwater scene.
 * Particles are emitted from a point and rise up while being affected by gravity and drag.
 */
class MySandPuffs extends THREE.Points {
    constructor(app) {
        const count = 2000;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(count * 3);
        const velocities = new Float32Array(count * 3);
        const lifetimes = new Float32Array(count);

        const positionAttribute = new THREE.BufferAttribute(positions, 3);
        positionAttribute.setUsage(THREE.DynamicDrawUsage);
        geometry.setAttribute("position", positionAttribute);

        const material = new THREE.PointsMaterial({
            color: 0xd2b48c,
            size: 0.12,
            sizeAttenuation: true,
            transparent: true,
            opacity: 0.9,
            map: new THREE.CanvasTexture(MySandPuffs.createGrainTexture()),
            depthTest: true,
            depthWrite: false,
        });

        super(geometry, material);

        this.app = app;
        this.count = count;
        this.lifetimes = lifetimes;
        this.velocities = velocities;

        for (let i = 0; i < count; i++) {
            this.lifetimes[i] = 0;
            positions[i * 3 + 1] = -9999;
        }

        this.frustumCulled = false;
        this.gravity = 7.0;
        this.drag = 1.5;
    }

    static createGrainTexture() {
        const canvas = document.createElement("canvas");
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext("2d");
        const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
        grad.addColorStop(0, "rgba(255,255,255,1)");
        grad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 16, 16);
        return canvas;
    }

    explode(position) {
        let particlesSpawned = 0;
        const particlesToSpawn = 200;

        for (let i = 0; i < this.count; i++) {
            if (this.lifetimes[i] <= 0) {
                this.lifetimes[i] = 1.2;

                const ix = i * 3;
                const iy = i * 3 + 1;
                const iz = i * 3 + 2;

                const pos = this.geometry.attributes.position.array;
                pos[ix] = position.x;
                pos[iy] = position.y + 0.2;
                pos[iz] = position.z;

                const vel = this.velocities;
                const angle = Math.random() * Math.PI * 2;
                const speed = 1.5 + Math.random() * 2.5;
                const spread = 1.0 + Math.random() * 1.5;

                vel[ix] = Math.cos(angle) * spread;
                vel[iy] = speed;
                vel[iz] = Math.sin(angle) * spread;

                particlesSpawned++;
                if (particlesSpawned >= particlesToSpawn) break;
            }
        }
        this.geometry.attributes.position.needsUpdate = true;
    }

    update(deltaTime) {
        const positions = this.geometry.attributes.position.array;
        let activeParticles = 0;

        for (let i = 0; i < this.count; i++) {
            if (this.lifetimes[i] > 0) {
                activeParticles++;
                const ix = i * 3;
                const iy = i * 3 + 1;
                const iz = i * 3 + 2;

                this.velocities[iy] -= this.gravity * deltaTime;
                this.velocities[ix] *= 1 - this.drag * deltaTime;
                this.velocities[iz] *= 1 - this.drag * deltaTime;

                positions[ix] += this.velocities[ix] * deltaTime;
                positions[iy] += this.velocities[iy] * deltaTime;
                positions[iz] += this.velocities[iz] * deltaTime;

                this.lifetimes[i] -= deltaTime;

                if (this.lifetimes[i] <= 0 || positions[iy] < -10) {
                    this.lifetimes[i] = 0;
                    positions[iy] = -9999;
                }
            }
        }

        if (activeParticles > 0) {
            this.geometry.attributes.position.needsUpdate = true;
        }
    }
}

export { MySandPuffs };
