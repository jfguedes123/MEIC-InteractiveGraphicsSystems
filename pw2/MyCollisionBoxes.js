// MyCollisionBoxes.js
import * as THREE from "three";

class MyCollisionBoxes {
    constructor() {
        this.boxes = []; // Stores THREE.Box3 instances
        this.meshes = []; // Corresponding meshes 
    }


    // Adds a static object's bounding box
    addObject(object, visualize = false) {
        // Compute the bounding box of the object
        const box = new THREE.Box3().setFromObject(object);
        this.boxes.push(box);

        if (visualize) {
            const helper = new THREE.Box3Helper(box, 0xff0000);
            this.meshes.push(helper);
            object.parent.add(helper);
        }
    }

    /**
     * Recalculates all bounding boxes (useful if objects move/scale)
     */
    update() {
        for (let i = 0; i < this.boxes.length; i++) {
            const box = this.boxes[i];
            const obj = this.meshes[i] ? this.meshes[i].object : null;
            if (obj) box.setFromObject(obj);
        }
    }

    /**
     * Checks collision between a point and all boxes
     */
    checkPointCollision(point) {
        return this.boxes.some((box) => box.containsPoint(point));
    }

    /**
     * Checks collision between a mesh/object and all boxes
     */
    checkObjectCollision(object) {
        const testBox = new THREE.Box3().setFromObject(object);
        return this.boxes.some((box) => box.intersectsBox(testBox));
    }
}

export { MyCollisionBoxes };
