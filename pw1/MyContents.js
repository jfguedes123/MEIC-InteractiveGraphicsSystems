import * as THREE from 'three';
import { MyAxis } from './MyAxis.js';
import { MyTable} from './MyTable.js';
import { MyPainting } from './MyPainting.js';

// DirectionalLightHelper and SpotLightHelper are now correctly referenced via the THREE namespace.


/**
 * This class contains the contents of out application
 */
class MyContents  {

    /**
       constructs the object
       @param {MyApp} app The application object
    */ 
    constructor(app) {
        this.app = app
        this.axis = null
        this.textureLoader = new THREE.TextureLoader();

        // box related attributes
        this.boxMesh = null
        this.boxMeshSize = 1.0
        this.boxEnabled = false
        this.lastBoxEnabled = null
        this.boxDisplacement = new THREE.Vector3(0,2,0)

        // plane related attributes
        this.diffusePlaneColor = "#808080"      // 50% gray
        this.specularPlaneColor = "#808080"     // 50% gray 
        this.planeShininess = 100
        this.planeMaterial = new THREE.MeshPhongMaterial({ color: this.diffusePlaneColor, 
            specular: this.specularPlaneColor, emissive: "#000000", shininess: this.planeShininess, side: THREE.DoubleSide })
            
        
        this.directionalLight = null
        this.directionalLightHelper = null

        this.pointLight = null; 

        this.spotLight = null;
        this.spotLightHelper = null;
    }
    
    get directionalLightVisible() {
        return this.directionalLight.visible;
    }
    set directionalLightVisible(value) {
        this.directionalLight.visible = value;
        this.directionalLightHelper.visible = value;
    }
    
    get spotLightVisible() {
        return this.spotLight.visible;
    }
    set spotLightVisible(value) {
        this.spotLight.visible = value;
        this.spotLightHelper.visible = value;
    }

    /**
     * builds the box mesh with material assigned
     */
    buildBox() {    
        let boxMaterial = new THREE.MeshPhongMaterial({ color: "#ffff77", 
        specular: "#000000", emissive: "#000000", shininess: 90 })

        // Create a Cube Mesh with basic material
        let box = new THREE.BoxGeometry(  this.boxMeshSize,  this.boxMeshSize,  this.boxMeshSize );
        this.boxMesh = new THREE.Mesh( box, boxMaterial );
        this.boxMesh.position.y = this.boxDisplacement.y;
        this.boxMesh.rotation.x = -Math.PI / 2;
        this.boxMesh.rotation.x = -Math.PI / 2;
        this.boxMesh.scale.set(3,2,1);
    }

    /**
     * Initializes the scene contents including axis, table, lighting, geometries and textures
     */
    init() {
       
        // create once 
        if (this.axis === null) {
            // create and attach the axis to the scene
            this.axis = new MyAxis(this.app) 
            this.app.scene.add(this.axis)
        }

        this.table = new MyTable(this.app);
        this.app.scene.add(this.table);
        
        // Ambient light remains
        const ambientLight = new THREE.AmbientLight(0x555555);
        this.app.scene.add(ambientLight);

        // Initial Properties: Color: white, Intensity: 1 cd, Position: (0, 10, 0)
        this.directionalLight = new THREE.DirectionalLight(0xffffff, 1);
        this.directionalLight.position.set(0, 10, 0);

        // Set target required for manipulation step (1, 0, 1)
        this.directionalLight.target.position.set(1, 0, 1);
        this.app.scene.add(this.directionalLight.target);
        this.app.scene.add(this.directionalLight);

        this.directionalLightHelper = new THREE.DirectionalLightHelper(this.directionalLight, 3);
        this.app.scene.add(this.directionalLightHelper);

        // Properties: Intensity 15, Distance 14, Angle 20deg (0.349 rad), Penumbra 0, Decay 0, Position (5, 10, 2), Target (1, 0, 1)
        this.spotLight = new THREE.SpotLight(0xffffff, 15, 14, 20 * Math.PI / 180, 0, 0);
        this.spotLight.position.set(5, 10, 2);
        this.spotLight.target.position.set(1, 0, 1);
        this.app.scene.add(this.spotLight.target);
        this.app.scene.add(this.spotLight);

        this.spotLightHelper = new THREE.SpotLightHelper(this.spotLight, 0xffffff);
        this.app.scene.add(this.spotLightHelper);
        
        this.pointLight = new THREE.PointLight(0xffffff, 1.0, 0);
        this.pointLight.position.set(0, 4.5, 0);
        this.pointLight.visible = false;
        this.app.scene.add(this.pointLight);
        
        // Set the directional light's properties to match the spot light (Intensity: 15, Position: 5, 10, 2)
        this.directionalLight.intensity = 15;
        this.directionalLight.position.set(5, 10, 2);
        this.directionalLightHelper.update();
        
        this.buildBox()
        
        // ===== FLOOR SETUP =====
        // Create a Plane Mesh with basic material
        let plane = new THREE.PlaneGeometry(10, 10);
        this.planeMesh = new THREE.Mesh(plane, this.planeMaterial);
        this.planeMesh.rotation.x = -Math.PI / 2;
        this.planeMesh.position.y = 0;
        this.app.scene.add(this.planeMesh);

        // Apply floor texture with repeat pattern
        const floorTex = this.textureLoader.load('textures/floor.png');
        floorTex.colorSpace = THREE.SRGBColorSpace;
        floorTex.wrapS = THREE.RepeatWrapping;
        floorTex.wrapT = THREE.RepeatWrapping;
        floorTex.repeat.set(3, 4);
        this.planeMaterial.map = floorTex;
        this.planeMaterial.needsUpdate = true;

        // ===== WALLS SETUP =====
        // Wall Meshes
        let wall1 = new THREE.PlaneGeometry(10, 5);
        let wall2 = new THREE.PlaneGeometry(10, 5);
        let wall3 = new THREE.PlaneGeometry(10, 5);
        let wall4 = new THREE.PlaneGeometry(10, 5);

        // Create base wall material (clone from plane material, no texture)
        this.wallMat = this.planeMaterial.clone();
        this.wallMat.map = null;
        this.wallMat.needsUpdate = true;

        // Position walls around the room
        this.wall1Mesh = new THREE.Mesh(wall1, this.wallMat);
        this.wall1Mesh.position.set(0, 2.5, -5);        // Front wall
        this.app.scene.add(this.wall1Mesh);

        this.wall2Mesh = new THREE.Mesh(wall2, this.wallMat);
        this.wall2Mesh.position.set(0, 2.5, 5);         // Back wall
        this.wall2Mesh.rotation.y = Math.PI;
        this.app.scene.add(this.wall2Mesh);

        this.wall3Mesh = new THREE.Mesh(wall3, this.wallMat);
        this.wall3Mesh.rotation.y = Math.PI / 2;
        this.wall3Mesh.position.set(-5, 2.5, 0);        // Left wall
        this.app.scene.add(this.wall3Mesh);

        this.wall4Mesh = new THREE.Mesh(wall4, this.wallMat);
        this.wall4Mesh.rotation.y = Math.PI / 2;
        this.wall4Mesh.position.set(5, 2.5, 0);         // Right wall
        this.app.scene.add(this.wall4Mesh);

        // ===== BRICK TEXTURE APPLICATION =====
        // Load and configure brick texture
        const brickTex = this.textureLoader.load('textures/brick-wall.jpg');
        brickTex.colorSpace = THREE.SRGBColorSpace;
        brickTex.wrapS = THREE.MirroredRepeatWrapping;
        brickTex.wrapT = THREE.MirroredRepeatWrapping;
        brickTex.repeat.set(3, 1);

        // Apply brick texture to all walls
        const brickMat = this.wallMat.clone();
        brickMat.map = brickTex;
        brickMat.needsUpdate = true;
        this.wall1Mesh.material = brickMat;
        this.wall2Mesh.material = brickMat;
        this.wall3Mesh.material = brickMat;
        this.wall4Mesh.material = brickMat;

        // ===== WINDOW OVERLAY SETUP =====
        this.wall1Tex = this.textureLoader.load('textures/window.jpg');
        this.wall1Tex.colorSpace = THREE.SRGBColorSpace;
        this.wall1Tex.wrapS = THREE.ClampToEdgeWrapping;
        this.wall1Tex.wrapT = THREE.ClampToEdgeWrapping;
        this.wall1Tex.center.set(0.5, 0.5);

        // Calculate texture scaling and positioning
        const WALL_W = 10, WALL_H = 5;
        const WIN_SIZE = 2.0;
        const rU = WALL_W / WIN_SIZE;
        const rV = WALL_H / WIN_SIZE;
        this.wall1Tex.repeat.set(rU, rV);
        this.wall1Tex.offset.set(0, 0);

        const windowMat = this.wallMat.clone();
        windowMat.map = this.wall1Tex;
        windowMat.needsUpdate = true;

        // Create and position window overlay on wall1
        const windowGeo = new THREE.PlaneGeometry(10, 5);
        this.wall1Overlay = new THREE.Mesh(windowGeo, windowMat);
        this.wall1Mesh.add(this.wall1Overlay);
        this.wall1Overlay.position.set(0, 0, 0.01);     // Slightly in front to avoid z-fighting
        this.wall1Overlay.renderOrder = 1;

        // ===== PAINTINGS SETUP =====
        const paintingTexture = this.textureLoader.load('textures/fiunte.jpg');
        paintingTexture.colorSpace = THREE.SRGBColorSpace;

        const paintingTexture2 = this.textureLoader.load('textures/chico.jpg');
        paintingTexture.colorSpace = THREE.SRGBColorSpace;

        this.painting = new MyPainting(paintingTexture, {
            width: 1,
            height: 2,
            depth: 0.05,
            rotationY: Math.PI / 2,
            position: new THREE.Vector3(-4.99, 3, 2),
            frameColor: 0x000000
        });
        this.app.scene.add(this.painting);

        this.painting2 = new MyPainting(paintingTexture2, {
            width: 1,
            height: 2,
            depth: 0.05,
            rotationY: Math.PI / 2,
            position: new THREE.Vector3(-4.99, 3, -2),
            frameColor: 0x000000
        });
        this.app.scene.add(this.painting2);

        // ===== WINTER WINDOW PAINTING  =====
        const winterTex = this.textureLoader.load('textures/window-landscape.jpg');
        winterTex.colorSpace = THREE.SRGBColorSpace;

        const winterHeight = 2.0;
        const winterWidth  = winterHeight * (16/9);

        this.winterPainting = new MyPainting(winterTex, {
            width: winterWidth,
            height: winterHeight,
            depth: 0.05,
            rotationY: -Math.PI / 2,
            position: new THREE.Vector3(4.99, 2.5, 0),
            frameColor: 0x222222
        });
        this.app.scene.add(this.winterPainting);

    }
    
    /**
     * updates the diffuse plane color and the material
     * @param {THREE.Color} value 
     */
    updateDiffusePlaneColor(value) {
        this.diffusePlaneColor = value
        this.planeMaterial.color.set(this.diffusePlaneColor)
    }
    /**
     * updates the specular plane color and the material
     * @param {THREE.Color} value 
     */
    updateSpecularPlaneColor(value) {
        this.specularPlaneColor = value
        this.planeMaterial.specular.set(this.specularPlaneColor)
    }
    /**
     * updates the plane shininess and the material
     * @param {number} value 
     */
    updatePlaneShininess(value) {
        this.planeShininess = value
        this.planeMaterial.shininess = this.planeShininess
    }

    /**
     * sets the window texture wrap mode
     * @param {string} mode 'ClampToEdge' or 'Repeat'
     */
    setWindowWrap(mode) {
        if (!this.wall1Tex) return;
        const wrap =
            mode === 'Repeat'
            ? THREE.RepeatWrapping
            : THREE.ClampToEdgeWrapping; 
        this.wall1Tex.wrapS = wrap;
        this.wall1Tex.wrapT = wrap;
        this.wall1Tex.needsUpdate = true;
    }
    
    /**
     * rebuilds the box mesh if required
     * this method is called from the gui interface
     */
    rebuildBox() {
        // remove boxMesh if exists
        if (this.boxMesh !== undefined && this.boxMesh !== null) {  
            this.app.scene.remove(this.boxMesh)
        }
        this.buildBox();
        this.lastBoxEnabled = null
    }
    
    /**
     * updates the box mesh if required
     * this method is called from the render method of the app
     * updates are trigered by boxEnabled property changes
     */
    updateBoxIfRequired() {
        if (this.boxEnabled !== this.lastBoxEnabled) {
            this.lastBoxEnabled = this.boxEnabled
            if (this.boxEnabled) {
                this.app.scene.add(this.boxMesh)
            }
            else {
                this.app.scene.remove(this.boxMesh)
            }
        }
    }

    /**
     * updates the contents
     * this method is called from the render method of the app
     * */
    update() {
        // check if box mesh needs to be updated
        this.updateBoxIfRequired()

        // sets the box mesh position based on the displacement vector
        this.boxMesh.position.x = this.boxDisplacement.x
        this.boxMesh.position.y = this.boxDisplacement.y
        this.boxMesh.position.z = this.boxDisplacement.z
        
        this.directionalLightHelper.update();
        this.spotLightHelper.update();
    }

}

export { MyContents };