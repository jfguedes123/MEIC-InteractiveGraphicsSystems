Yes. I was able to see the wrap-mode changes in real time by toggling in the UI between ClampToEdge and Repeat: the wall texture updated immediately without reloading the scene. For this to happen, it was necessary, in the UI handler, to change both wrap axes (texture.wrapS and texture.wrapT) and force a texture update with texture.needsUpdate = true. 

![image](../screenshots/PW1-5-1.png)
![image](../screenshots/PW1-5-2.png)