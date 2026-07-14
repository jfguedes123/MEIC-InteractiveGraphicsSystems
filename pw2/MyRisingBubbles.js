import * as THREE from "three";

/**
 * MyRisingBubbles - Simulates rising bubbles in an aquarium with LOD optimization
 * Bubbles are spawned at a source position and rise upwards with slight wobble
 */
class MyRisingBubbles extends THREE.Object3D {
    constructor(app, sourcePosition, aquariumBounds) {
        super();
        this.app = app;
        this.sourcePosition = sourcePosition;
        this.aquariumBounds = aquariumBounds;

        this.bubbles = [];
        this.maxBubbles = 50;
        this.spawnTimer = 0;
        this.spawnRate = 0.1;

        this.bubbleMaterial = new THREE.MeshPhongMaterial({
            color: "#add8e6",
            specular: "#ffffff",
            emissive: "#000000",
            shininess: 100,
            transparent: true,
            opacity: 0.5,
        });

        this.lodDistance = 25;
        this.lodStatus = "HIGH";
    }

    createBubble() {
        const radius = Math.random() * 0.1 + 0.05;
        const geometry = new THREE.SphereGeometry(radius, 8, 8);
        const mesh = new THREE.Mesh(geometry, this.bubbleMaterial);

        mesh.position.set(
            this.sourcePosition.x + (Math.random() - 0.5) * 0.5,
            this.sourcePosition.y,
            this.sourcePosition.z + (Math.random() - 0.5) * 0.5
        );

        mesh.userData = {
            speed: 1.0 + Math.random() * 1.0,
            wobbleOffset: Math.random() * Math.PI * 2,
        };

        this.add(mesh);
        this.bubbles.push(mesh);
    }

    update(deltaTime) {
        let currentLODStatus = "LOD OFF";

        const camera = this.app.activeCamera;
        if (camera) {
            const dist = camera.position.distanceTo(this.sourcePosition);

            if (dist > this.lodDistance) {
                currentLODStatus = "LOD ON";

                const limit = Math.floor(this.bubbles.length * 0.2);

                for (let i = 0; i < this.bubbles.length; i++) {
                    this.bubbles[i].visible = i < limit;
                }

                this.visible = false;
            } else {
                currentLODStatus = "LOD OFF";

                for (let i = 0; i < this.bubbles.length; i++) {
                    this.bubbles[i].visible = true;
                }

                this.visible = true;
            }
        }

        if (currentLODStatus === "LOD OFF") {
            this.spawnTimer += deltaTime;
            if (
                this.bubbles.length < this.maxBubbles &&
                this.spawnTimer > this.spawnRate
            ) {
                this.createBubble();
                this.spawnTimer = 0;
            }
        }

        for (let i = this.bubbles.length - 1; i >= 0; i--) {
            const b = this.bubbles[i];

            b.position.y += b.userData.speed * deltaTime;

            const time = Date.now() * 0.003;
            b.position.x += Math.sin(time + b.userData.wobbleOffset) * 0.01;
            b.position.z += Math.cos(time + b.userData.wobbleOffset) * 0.01;

            if (b.position.y > this.aquariumBounds.maxY) {
                this.remove(b);
                this.bubbles.splice(i, 1);
                b.geometry.dispose();
            }
        }

        return currentLODStatus;
    }
}

export { MyRisingBubbles };
