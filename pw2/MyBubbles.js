import * as THREE from "three";

/**
 * Creates a group of many small bubbles inside the aquarium.
 * Bubbles stay fully contained within the aquarium boundaries.
 */
class MyBubbles extends THREE.Object3D {
    constructor(app, aquariumBounds) {
        super();
        this.app = app;
        this.aquariumBounds = aquariumBounds;

        // Bubble material - light blue, semi-transparent
        const bubbleMaterial = new THREE.MeshPhongMaterial({
            color: "#add8e6",
            specular: "#ffffff",
            emissive: "#000000",
            shininess: 100,
            transparent: true,
            opacity: 0.5,
        });

        this.bubbles = [];
        const bubbleCount = 300;

        for (let i = 0; i < bubbleCount; i++) {
            // Smaller bubbles
            const radius = Math.random() * 0.08 + 0.02; // Radius between 0.02 and 0.1
            const bubbleGeometry = new THREE.SphereGeometry(radius, 16, 16);
            const bubbleMesh = new THREE.Mesh(bubbleGeometry, bubbleMaterial);

            // Keep bubbles fully inside aquarium using bounds
            const minX = this.aquariumBounds.minX + radius;
            const maxX = this.aquariumBounds.maxX - radius;
            const minY = this.aquariumBounds.minY + radius;
            const maxY = this.aquariumBounds.maxY - radius;
            const minZ = this.aquariumBounds.minZ + radius;
            const maxZ = this.aquariumBounds.maxZ - radius;

            const x = Math.random() * (maxX - minX) + minX;
            const y = Math.random() * (maxY - minY) + minY;
            const z = Math.random() * (maxZ - minZ) + minZ;

            bubbleMesh.position.set(x, y, z);
            this.add(bubbleMesh);
            this.bubbles.push(bubbleMesh);
        }

        const boxGeometry = new THREE.BoxGeometry(
            this.aquariumBounds.width,
            this.aquariumBounds.height,
            this.aquariumBounds.depth
        );
        const boxMaterial = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            wireframe: true,
            transparent: true,
            opacity: 0.1,
        });
        const aquariumBox = new THREE.Mesh(boxGeometry, boxMaterial);
        this.add(aquariumBox);
    }
}

MyBubbles.prototype.isGroup = true;

export { MyBubbles };
