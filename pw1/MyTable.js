import * as THREE from 'three';
import { MyApp } from './MyApp.js';

/**
 * This class contains a 3D axis representation
 */
class MyTable extends THREE.Object3D {

    constructor(app) {
        super();
        this.app = app;
        
        const textureLoader = new THREE.TextureLoader();
        const glassTexture = textureLoader.load('textures/glass.jpg'); 
        const woodTexture = textureLoader.load('textures/table-wood.png');
        const darkWoodTexture = textureLoader.load('textures/dark-wood-table.jpg');

        woodTexture.colorSpace = THREE.SRGBColorSpace;
        woodTexture.wrapS = THREE.RepeatWrapping;
        woodTexture.wrapT = THREE.RepeatWrapping;
        woodTexture.repeat.set(2, 2);        
        woodTexture.center.set(0.5, 0.5);

        let boxMaterial = new THREE.MeshPhongMaterial({
            map: woodTexture,     
            color: "#ffffff",    
            specular: "#222222",
            emissive: "#000000",
            shininess: 40
        });

        let object1material = new THREE.MeshPhongMaterial({
            map: glassTexture,             
            color: "#ffffff",              
            specular: "#aaaaaa",          
            emissive: "#000000",
            shininess: 150,
            transparent: true,              
            opacity: 0.8,                   
            reflectivity: 0.5
        });

        // Create a Cube Mesh with basic material
        let box = new THREE.BoxGeometry(  3.1,  0.5,3.1 );
        this.boxMesh = new THREE.Mesh( box, boxMaterial );
        this.boxMesh.position.set(0,2,0);
        this.add(this.boxMesh)

        let legMaterial = new THREE.MeshPhongMaterial({
            map: darkWoodTexture,
            color: "#563232",   
            specular: "#ffffff", 
            shininess: 100       
        });

        let leg1 = new THREE.CylinderGeometry(0.25, 0.25, 1.75);
        this.leg1mesh = new THREE.Mesh( leg1, legMaterial );
        this.leg1mesh.position.set(1.25,1.75/2,1.25);
        this.add(this.leg1mesh);

        let leg2 = new THREE.CylinderGeometry(0.25, 0.25, 1.75);
        this.leg2mesh = new THREE.Mesh( leg2, legMaterial );
        this.leg2mesh.position.set(1.25,1.75/2,-1.25);
        this.add(this.leg2mesh);

        let leg3 = new THREE.CylinderGeometry(0.25, 0.25, 1.75);
        this.leg3mesh = new THREE.Mesh( leg3, legMaterial );
        this.leg3mesh.position.set(-1.25,1.75/2,-1.25);
        this.add(this.leg3mesh);

        let leg4 = new THREE.CylinderGeometry(0.25, 0.25, 1.75);
        this.leg4mesh = new THREE.Mesh( leg4, legMaterial );
        this.leg4mesh.position.set(-1.25,1.75/2,1.25);
        this.add(this.leg4mesh);

        let object1 = new THREE.CylinderGeometry(0.1, 0.1, 0.25);
        this.object1mesh = new THREE.Mesh( object1, object1material );
        this.object1mesh.position.set(0.5,2.375,0);
        this.add(this.object1mesh);

        let object2 = new THREE.CircleGeometry( 0.25);
        this.object2mesh = new THREE.Mesh( object2, object1material );
        this.object2mesh.position.set(1,2.26,0);
        this.object2mesh.rotation.x = -Math.PI/2;
        this.add(this.object2mesh);
    }
}

MyTable.prototype.isGroup = true;

export { MyTable };