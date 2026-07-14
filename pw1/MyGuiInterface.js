import { GUI } from 'three/addons/libs/lil-gui.module.min.js';
import { MyApp } from './MyApp.js';
import { MyContents } from './MyContents.js';

/**
    This class customizes the gui interface for the app
*/
class MyGuiInterface  {

    /**
     * * @param {MyApp} app The application object 
     */
    constructor(app) {
        this.app = app
        this.datgui =  new GUI();
        this.contents = null
        
        // Data proxy for Spot Light Angle (to use degrees in the UI)
        // Initial value is 20 degrees, which is 20 * (Math.PI / 180) radians
        this.spotLightAngleData = { 
            // We initialize it to the angle in degrees that the light is set to in MyContents.js (20 degrees)
            angleDegrees: 20 
        };
    }

    /**
     * Set the contents object
     * @param {MyContents} contents the contents objects 
     */
    setContents(contents) {
        this.contents = contents
        // Set the initial angle data based on the contents' initial value
        if (this.contents.spotLight) {
            this.spotLightAngleData.angleDegrees = this.contents.spotLight.angle * (180 / Math.PI);
        }
    }

    /**
     * Initialize the gui interface
     */
    init() {
        // add a folder to the gui interface for the box
        const boxFolder = this.datgui.addFolder( 'Box' );
        // note that we are using a property from the contents object 
        boxFolder.add(this.contents, 'boxMeshSize', 0, 10).name("size").onChange( () => { this.contents.rebuildBox() } );
        boxFolder.add(this.contents, 'boxEnabled', true).name("enabled");
        boxFolder.add(this.contents.boxDisplacement, 'x', -5, 5).name("displacement x")
        boxFolder.add(this.contents.boxDisplacement, 'y', -5, 5).name("displacement y")
        boxFolder.add(this.contents.boxDisplacement, 'z', -5, 5).name("displacement z")
        boxFolder.open()
        
        const data = {  
            'diffuse color': this.contents.diffusePlaneColor,
            'specular color': this.contents.specularPlaneColor,
        };

        // adds a folder to the gui interface for the plane
        const planeFolder = this.datgui.addFolder( 'Plane' );
        planeFolder.addColor( data, 'diffuse color' ).onChange( (value) => { this.contents.updateDiffusePlaneColor(value) } );
        planeFolder.addColor( data, 'specular color' ).onChange( (value) => { this.contents.updateSpecularPlaneColor(value) } );
        planeFolder.add(this.contents, 'planeShininess', 0, 1000).name("shininess").onChange( (value) => { this.contents.updatePlaneShininess(value) } );
        planeFolder.open();

        const pointLightData = { 
            color: this.contents.pointLight.color.getHex() 
        };
        const pointLightFolder = this.datgui.addFolder( 'Point Ligh' );
        
        pointLightFolder.add(this.contents.pointLight, 'visible').name("visible");
        pointLightFolder.addColor( pointLightData, 'color' ).onChange( (value) => { this.contents.pointLight.color.set(value) } );
        pointLightFolder.add(this.contents.pointLight, 'intensity', 0, 10).name("intensity");
        
        const pointLightPositionFolder = pointLightFolder.addFolder('Posicion');
        pointLightPositionFolder.add(this.contents.pointLight.position, 'x', -5, 5).name('x');
        pointLightPositionFolder.add(this.contents.pointLight.position, 'y', 0, 10).name('y');
        pointLightPositionFolder.add(this.contents.pointLight.position, 'z', -5, 5).name('z');
        
        pointLightFolder.close();
        
        const directionalLightData = { 
            color: this.contents.directionalLight.color.getHex() 
        };
        const dirLightFolder = this.datgui.addFolder( 'Directional Light' );
        // NEW: Visibility control
        dirLightFolder.add(this.contents, 'directionalLightVisible').name("Visible");
        
        dirLightFolder.addColor( directionalLightData, 'color' ).onChange( (value) => { this.contents.directionalLight.color.set(value) } );
        dirLightFolder.add(this.contents.directionalLight, 'intensity', 0, 50).name("intensity");

        // Position controls
        const dirLightPositionFolder = dirLightFolder.addFolder('Position');
        dirLightPositionFolder.add(this.contents.directionalLight.position, 'x', -20, 20).name('x');
        dirLightPositionFolder.add(this.contents.directionalLight.position, 'y', 0, 20).name('y');
        dirLightPositionFolder.add(this.contents.directionalLight.position, 'z', -20, 20).name('z');

        // Target controls
        const dirLightTargetFolder = dirLightFolder.addFolder('Target');
        dirLightTargetFolder.add(this.contents.directionalLight.target.position, 'x', -20, 20).name('x');
        dirLightTargetFolder.add(this.contents.directionalLight.target.position, 'y', 0, 20).name('y');
        dirLightTargetFolder.add(this.contents.directionalLight.target.position, 'z', -20, 20).name('z');

        dirLightFolder.close();

        // ----------------------------------------------------------------------
        // Spot Light Folder (Final Task Controls)
        // ----------------------------------------------------------------------
        const spotLightData = { 
            color: this.contents.spotLight.color.getHex() 
        };
        const spotLightFolder = this.datgui.addFolder( 'Spot Light' );
        
        // NEW: Visibility control (Task requirement)
        spotLightFolder.add(this.contents, 'spotLightVisible').name("Visible"); 
        
        // a) Color
        spotLightFolder.addColor( spotLightData, 'color' ).onChange( (value) => { this.contents.spotLight.color.set(value) } );
        // b) Intensity
        spotLightFolder.add(this.contents.spotLight, 'intensity', 0, 50).name("intensity");
        // c) Limit distance
        spotLightFolder.add(this.contents.spotLight, 'distance', 0, 30).name("distance");
        // d) Angle of spot (Converted to degrees for better control)
        spotLightFolder.add(this.spotLightAngleData, 'angleDegrees', 0, 90).name("angle (\u00B0)").step(1).onChange((value) => {
            this.contents.spotLight.angle = value * (Math.PI / 180); // Convert degrees to radians
            this.contents.spotLightHelper.update(); // Helper needs update when angle changes
        });
        // e) Penumbra (task requires 0.2, 0.7, 1.0)
        spotLightFolder.add(this.contents.spotLight, 'penumbra', 0, 1).name("penumbra (0-1)").step(0.01);
        // f) Decay
        spotLightFolder.add(this.contents.spotLight, 'decay', 0, 2).name("decay").step(0.01);


        // Position controls (Y coordinate control is a required task change)
        const spotLightPositionFolder = spotLightFolder.addFolder('Position');
        spotLightPositionFolder.add(this.contents.spotLight.position, 'x', -20, 20).name('x');
        spotLightPositionFolder.add(this.contents.spotLight.position, 'y', 0, 20).name('y');
        spotLightPositionFolder.add(this.contents.spotLight.position, 'z', -20, 20).name('z');

        // Target controls (Y coordinate control is a required task change)
        const spotLightTargetFolder = spotLightFolder.addFolder('Target');
        spotLightTargetFolder.add(this.contents.spotLight.target.position, 'x', -20, 20).name('x');
        spotLightTargetFolder.add(this.contents.spotLight.target.position, 'y', 0, 20).name('y').onChange(() => {
            // Target position is not updated automatically, and changing Y often needs visualization
            this.contents.spotLightHelper.update(); 
        });
        spotLightTargetFolder.add(this.contents.spotLight.target.position, 'z', -20, 20).name('z');
        
        spotLightFolder.close();

        // adds a folder to the gui interface for the camera
        const cameraFolder = this.datgui.addFolder('Camera')
        cameraFolder.add(this.app, 'activeCameraName', [ 'Perspective', 'Perspective2', 'Left', 'Top', 'Front', 'Right', 'Back' ] ).name("active camera");
        // note that we are using a property from the app 
        cameraFolder.add(this.app.activeCamera.position, 'x', 0, 10).name("x coord")
        cameraFolder.open()

        // adds a folder to the gui interface for the window texture
        const windowTexFolder = this.datgui.addFolder('Window Texture');
        const windowParams = { wrap: 'ClampToEdge' };
        windowTexFolder.add(windowParams, 'wrap', ['ClampToEdge', 'Repeat']).name('Wrap mode').onChange((v) => this.contents.setWindowWrap(v));
        windowTexFolder.open();
    }
}

export { MyGuiInterface };
