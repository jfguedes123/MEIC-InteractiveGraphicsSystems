What were the differences between setting the rotation property and calling the rotateX() function? Did it behave as it would in WebGL/WebCGF?

After doubling the rotation property it stayed the same

![image](../screenshots/PW1-B-1.png)

After swapping both rotation property's with 2 rotateX() function it changed to the following

![image](../screenshots/PW1-B-2.png)


Doubling the rotation property does nothing because the rotation angle defined in that property stays the same (it only rotates one time by the value that was most recently defined). On the other hand, when we call rotateX() we are multiplying the object's position by the rotation matrix's specified as an argument. This is different because one is defining an object's property and the other is a method we are invoking on the object. Therefore when we call rotateX() twice, the object is rotated also twice.


In WebGL/WebCGF unlike in Three.js everytime we wanted to apply a geometric transformation on an object, we neither had a specific object property to do so neither a method we could call on the object to do it. Every single geometric transformation would be done on the scene transformation matrix itself and not to on the object's. This made working with scenes containing multiple objects and numerous transformations much more tedious and error-prone.