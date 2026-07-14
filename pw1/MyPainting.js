import * as THREE from 'three';

class MyPainting extends THREE.Object3D {

    /**
     * Creates a painting
     * @param {THREE.Texture} texture The painting image
     * @param {Object} options Options for painting size and position
     */
    constructor(texture, options = {}) {
        super();

        const width = options.width || 2.0;
        const height = options.height || 2.0;
        const depth = options.depth || 0.05;  // frame thickness
        const pos = options.position || new THREE.Vector3(0, 2.5, -4.9);
        const rotationY = options.rotationY || 0;

        this.position.copy(pos);
        this.rotation.y = rotationY;

        const frameColor = options.frameColor || 0x000000;

        // Frame: 4 cylinders
        const radius = depth / 2;
        const lengthX = width + depth;
        const lengthY = height + depth;

        // Top frame
        const topGeom = new THREE.CylinderGeometry(radius, radius, lengthX, 16);
        const topMat = new THREE.MeshPhongMaterial({ color: frameColor, specular: 0xffffff, shininess: 100 });
        const topMesh = new THREE.Mesh(topGeom, topMat);
        topMesh.rotation.z = Math.PI / 2;
        topMesh.position.set(0, height / 2 + radius, 0);
        this.add(topMesh);

        // Bottom frame
        const bottomMesh = topMesh.clone();
        bottomMesh.position.set(0, -height / 2 - radius, 0);
        this.add(bottomMesh);

        // Left frame
        const sideGeom = new THREE.CylinderGeometry(radius, radius, lengthY, 16);
        const leftMat = topMat.clone();
        const leftMesh = new THREE.Mesh(sideGeom, leftMat);
        leftMesh.rotation.x;
        leftMesh.position.set(-width / 2 - radius, 0, 0);
        this.add(leftMesh);

        // Right frame
        const rightMesh = leftMesh.clone();
        rightMesh.position.set(width / 2 + radius, 0, 0);
        this.add(rightMesh);

        // Inner painting plane
        const planeGeom = new THREE.PlaneGeometry(width, height);
        const planeMat = new THREE.MeshPhongMaterial({ map: texture, side: THREE.FrontSide });
        const planeMesh = new THREE.Mesh(planeGeom, planeMat);
        this.add(planeMesh);
    }
}

export { MyPainting };
