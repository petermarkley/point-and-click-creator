//                                                                                   Go down. You're too far up.                                                                                                                                                                                                                                                                                                                               //direction 1.5*z

//#include "camera_values.inc"
//#declare CAMERA_LOCATION = <40.0, 7.0, -180.0>;
//#declare CAMERA_LOOK_AT  = <40.0, 5.0, -220.0>;
                                                                                                                                                                                                                                                                                                                                                                                                                    //right     4/3*x
#version 3.7;

// Render with:  povray Pikachu.pov pause_when_done=on width=640 height=360 antialias=on output_file_name=Pikachu.png

#declare BIRD = union {
sphere
{
  <0,0,0>
  .5
  pigment {rgb <.2,.1,.1>}
}
sphere
{
  <0,.75,0>
  .45
  pigment {rgb <.2,.1,.1>}
}
cone
{
  <0,.675,0>.2
  <0,.525,-1>0
  pigment {rgb <1,1,0>}
}
sphere
{
  <-.2,.875,-.5>
  .05
  pigment {rgb <0,0,0>}
}
sphere
{
  <.2,.875,-.5>
  .05
  pigment {rgb <0,0,0>}
}
difference
{
cone  
{
  <0,0,0>0
  <0,0,1.5>.5
  pigment {rgb <.2,.1,.1>}
}
box
{
  <10,.025,-10>
  <-10,25,10>
  pigment {rgb <.2,.1,.1>}
}
box
{
  <10,-.025,-10>
  <-10,-25,10>
  pigment {rgb <.2,.1,.1>}
}
}
}
#declare BIRD_IN_FLIGHT = union {
sphere
{
  <0,0,0>
  .5
  pigment {rgb <.2,.1,.1>}
}
union
{
sphere
{
  <0,.75,0>
  .45
  pigment {rgb <.2,.1,.1>}
}
cone
{
  <0,.675,0>.2
  <0,.525,-1>0
  pigment {rgb <1,1,0>}
}
sphere
{
  <-.2,.875,-.5>
  .05
  pigment {rgb <0,0,0>}
}
sphere
{
  <.2,.875,-.5>
  .05
  pigment {rgb <0,0,0>}
}
translate <0,-.5,-.5>
}
difference
{
cone  
{
  <0,0,0>0
  <0,0,1.5>.5
  pigment {rgb <.2,.1,.1>}
}
box
{
  <10,.025,-10>
  <-10,25,10>
  pigment {rgb <.2,.1,.1>}
}
box
{
  <10,-.025,-10>
  <-10,-25,10>
  pigment {rgb <.2,.1,.1>}
}
}
difference
{
cone  
{
  <0,0,0>0
  <0,0,1.5>.5
  pigment {rgb <.2,.1,.1>}
}
box
{
  <10,.025,-10>
  <-10,25,10>
  pigment {rgb <.2,.1,.1>}
}
box
{
  <10,-.025,-10>
  <-10,-25,10>
  pigment {rgb <.2,.1,.1>}
}
rotate <0,90,0>
translate <-1.75,0,0>
}
difference
{
cone  
{
  <0,0,0>0
  <0,0,1.5>.5
  pigment {rgb <.2,.1,.1>}
}
box
{
  <10,.025,-10>
  <-10,25,10>
  pigment {rgb <.2,.1,.1>}
}
box
{
  <10,-.025,-10>
  <-10,-25,10>
  pigment {rgb <.2,.1,.1>}
}
rotate <0,-90,0>
translate <1.75,0,0>
}
}    
//#version 3.1;
#declare ODDACHU4 = union {
sphere
{
  <0,0,0> 
  .3
  pigment {rgb <1,.5,0>}
}
cone
{
  <0,0,0> .2
  <0,-.5,0> .2
  pigment{rgb <1,.5,0>}
}
cone
{
  <.1,-.375,.05>.01
  <.1,-.375,-.3>.01
  pigment {rgb <1,.5,0>}
}
cone
{
  <-.1,-.375,.05>.01
  <-.1,-.375,-.3>.01
  pigment {rgb <1,.5,0>}
}
difference
{
cone
{
  <.15,.15,.15>.09
  <.5,.5,.5>0
  pigment {rgb <1,.5,0>}
}
cone
{
  <.5,.5,.5>.1
  <.25,.25,.25>.2
}
}    
cone
{
  <.5,.5,.5>0
  <.25,.25,.25>.07
}
difference
{
cone
{
  <-.15,.15,.15>.09
  <-.5,.5,.5>0
  pigment {rgb <1,.5,0>}
}  
cone
{
  <-.5,.5,.5>.1
  <-.25,.25,.25>.2
}
}    
cone
{
  <-.5,.5,.5>0
  <-.25,.25,.25>.07
}
sphere
{
  <-.15,-.0001,-.25>
  .05
  pigment {rgb <1,0,0>}
} 
sphere
{
  <.15,-.0001,-.25>
  .05
  pigment {rgb <1,0,0>}
}
sphere
{
  <0,-.11,-.3>
  .02
  pigment {rgb <0,0,0>}
}
sphere
{
  <0,.1,-.3>
  .015
  pigment {rgb <0,0,0>}
}
sphere
{
  <.1,.11,-.3>
  .02
  pigment {rgb <0,0,0>}
} 
sphere
{
  <-.1,.11,-.3>
  .02
  pigment {rgb <0,0,0>}
}
cone
{
  <-.1,-.2,.2>.01
  <.1,-.2,.2>.01
  pigment {rgb <.9,.6,.6>}
} 
cone
{
  <-.1,-.25,.2>.01
  <.1,-.25,.2>.01
  pigment {rgb <.9,.6,.6>}
} 
box
{
  <0,-.3,.2>
  <-.2,-.375,.21>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <-.1,-.3,.2>
  <-.3,-.225,.21>
  pigment {rgb <1,.5,0>}
}
box
{
  <-.2,-.225,.2>
  <-.4,-.15,.21>
  pigment {rgb <1,.5,0>}
}
box
{
  <-.25,-.15,.2>
  <-.6,0,.21>
  pigment {rgb <1,.5,0>}
}
}

#declare ODDACHU1 = union {
sphere
{
  <0,0,0> 
  .3
  pigment {rgb <1,0,0>}
}
cone
{
  <0,0,0> .2
  <0,-.5,0> .2
  pigment{rgb <1,0,0>}
}
cone
{
  <.1,-.375,.05>.01
  <.1,-.375,-.3>.01
  pigment {rgb <1,0,0>}
}
cone
{
  <-.1,-.375,.05>.01
  <-.1,-.375,-.3>.01
  pigment {rgb <1,0,0>}
}
difference
{
cone
{
  <.15,.15,.15>.09
  <.5,.5,.5>0
  pigment {rgb <1,0,0>}
}
cone
{
  <.5,.5,.5>.1
  <.25,.25,.25>.2
}
}    
cone
{
  <.5,.5,.5>0
  <.25,.25,.25>.07
}
difference
{
cone
{
  <-.15,.15,.15>.09
  <-.5,.5,.5>0
  pigment {rgb <1,0,0>}
}  
cone
{
  <-.5,.5,.5>.1
  <-.25,.25,.25>.2
}
}    
cone
{
  <-.5,.5,.5>0
  <-.25,.25,.25>.07
}
sphere
{
  <-.15,-.0001,-.25>
  .05
  pigment {rgb <1,0,0>}
} 
sphere
{
  <.15,-.0001,-.25>
  .05
  pigment {rgb <1,0,0>}
}
sphere
{
  <0,-.11,-.3>
  .02
  pigment {rgb <0,0,0>}
}
sphere
{
  <0,.1,-.3>
  .015
  pigment {rgb <0,0,0>}
}
sphere
{
  <.1,.11,-.3>
  .02
  pigment {rgb <0,0,0>}
} 
sphere
{
  <-.1,.11,-.3>
  .02
  pigment {rgb <0,0,0>}
}
cone
{
  <-.1,-.2,.2>.01
  <.1,-.2,.2>.01
  pigment {rgb <.9,.6,.6>}
} 
cone
{
  <-.1,-.25,.2>.01
  <.1,-.25,.2>.01
  pigment {rgb <.9,.6,.6>}
} 
box
{
  <0,-.3,.2>
  <-.2,-.375,.21>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <-.1,-.3,.2>
  <-.3,-.225,.21>
  pigment {rgb <1,0,0>}
}
box
{
  <-.2,-.225,.2>
  <-.4,-.15,.21>
  pigment {rgb <1,0,0>}
}
box
{
  <-.25,-.15,.2>
  <-.6,0,.21>
  pigment {rgb <1,0,0>}
}
}
#declare ODDACHU2 = union {
sphere
{
  <0,0,0> 
  .3
  pigment {rgb <0,0,1>}
}
cone
{
  <0,0,0> .2
  <0,-.5,0> .2
  pigment{rgb <0,0,1>}
}
cone
{
  <.1,-.375,.05>.01
  <.1,-.375,-.3>.01
  pigment {rgb <0,0,1>}
}
cone
{
  <-.1,-.375,.05>.01
  <-.1,-.375,-.3>.01
  pigment {rgb <0,0,1>}
}
difference
{
cone
{
  <.15,.15,.15>.09
  <.5,.5,.5>0
  pigment {rgb <0,0,1>}
}
cone
{
  <.5,.5,.5>.1
  <.25,.25,.25>.2
}
}    
cone
{
  <.5,.5,.5>0
  <.25,.25,.25>.07
}
difference
{
cone
{
  <-.15,.15,.15>.09
  <-.5,.5,.5>0
  pigment {rgb <0,0,1>}
}  
cone
{
  <-.5,.5,.5>.1
  <-.25,.25,.25>.2
}
}    
cone
{
  <-.5,.5,.5>0
  <-.25,.25,.25>.07
}
//Taisy!!
sphere
{
  <-.15,-.0001,-.25>
  .05
  pigment {rgb <1,0,0>}
} 
//Taisy!!
sphere
{
  <.15,-.0001,-.25>
  .05
  pigment {rgb <1,0,0>}
}
sphere
{
  <0,-.11,-.3>
  .02
  pigment {rgb <0,0,0>}
}
sphere
{
  <0,.1,-.3>
  .015
  pigment {rgb <0,0,0>}
}
sphere
{
  <.1,.11,-.3>
  .02
  pigment {rgb <0,0,0>}
} 
sphere
{
  <-.1,.11,-.3>
  .02
  pigment {rgb <0,0,0>}
}
cone
{
  <-.1,-.2,.2>.01
  <.1,-.2,.2>.01
  pigment {rgb <.9,.6,.6>}
} 
cone
{
  <-.1,-.25,.2>.01
  <.1,-.25,.2>.01
  pigment {rgb <.9,.6,.6>}
} 
box
{
  <0,-.3,.2>
  <-.2,-.375,.21>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <-.1,-.3,.2>
  <-.3,-.225,.21>
  pigment {rgb <0,0,1>}
}
box
{
  <-.2,-.225,.2>
  <-.4,-.15,.21>
  pigment {rgb <0,0,1>}
}
box
{
  <-.25,-.15,.2>
  <-.6,0,.21>
  pigment {rgb <0,0,1>}
}
}
#declare ODDACHU3 = union {
sphere
{
  <0,0,0> 
  .3
  pigment {rgb <0,1,0>}
}
cone
{
  <0,0,0> .2
  <0,-.5,0> .2
  pigment{rgb <0,1,0>}
}
cone
{
  <.1,-.375,.05>.01
  <.1,-.375,-.3>.01
  pigment {rgb <0,1,0>}
}
cone
{
  <-.1,-.375,.05>.01
  <-.1,-.375,-.3>.01
  pigment {rgb <0,1,0>}
}
difference
{
cone
{
  <.15,.15,.15>.09
  <.5,.5,.5>0
  pigment {rgb <0,1,0>}
}
cone
{
  <.5,.5,.5>.1
  <.25,.25,.25>.2
}
}    
cone
{
  <.5,.5,.5>0
  <.25,.25,.25>.07
}
difference
{
cone
{
  <-.15,.15,.15>.09
  <-.5,.5,.5>0
  pigment {rgb <0,1,0>}
}  
cone
{
  <-.5,.5,.5>.1
  <-.25,.25,.25>.2
}
}    
cone
{
  <-.5,.5,.5>0
  <-.25,.25,.25>.07
}
//Taisy!!
sphere
{
  <-.15,-.0001,-.25>
  .05
  pigment {rgb <1,0,0>}
} 
//Taisy!!
sphere
{
  <.15,-.0001,-.25>
  .05
  pigment {rgb <1,0,0>}
}
sphere
{
  <0,-.11,-.3>
  .02
  pigment {rgb <0,0,0>}
}
sphere
{
  <0,.1,-.3>
  .015
  pigment {rgb <0,0,0>}
}
sphere
{
  <.1,.11,-.3>
  .02
  pigment {rgb <0,0,0>}
} 
sphere
{
  <-.1,.11,-.3>
  .02
  pigment {rgb <0,0,0>}
}
cone
{
  <-.1,-.2,.2>.01
  <.1,-.2,.2>.01
  pigment {rgb <.9,.6,.6>}
} 
cone
{
  <-.1,-.25,.2>.01
  <.1,-.25,.2>.01
  pigment {rgb <.9,.6,.6>}
} 
box
{
  <0,-.3,.2>
  <-.2,-.375,.21>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <-.1,-.3,.2>
  <-.3,-.225,.21>
  pigment {rgb <0,1,0>}
}
box
{
  <-.2,-.225,.2>
  <-.4,-.15,.21>
  pigment {rgb <0,1,0>}
}
box
{
  <-.25,-.15,.2>
  <-.6,0,.21>
  pigment {rgb <0,1,0>}
}
}
#declare PIKACHU = union {
sphere
        {
        <0,0,0> .3
        pigment
                {
                rgb <1,1,0>
                }
        }
cone
        {
        <0,0,0> .2
        <0,-.5,0> .2
        pigment
                {
                rgb <1,1,0>
                }
        }
cone
{
  <.1,-.375,.05>.01
  <.1,-.375,-.3>.01
  pigment {rgb <1,1,0>}
}
cone
{
  <-.1,-.375,.05>.01
  <-.1,-.375,-.3>.01
  pigment {rgb <1,1,0>}
}
difference
{
cone
{
  <.15,.15,.15>.09
  <.5,.5,.5>0
  pigment {rgb <1,1,0>}
}
cone
{
  <.5,.5,.5>.1
  <.25,.25,.25>.2
}
}    
cone
{
  <.5,.5,.5>0
  <.25,.25,.25>.07
}
difference
{
cone
{
  <-.15,.15,.15>.09
  <-.5,.5,.5>0
  pigment {rgb <1,1,0>}
}
cone
{
  <-.5,.5,.5>.1
  <-.25,.25,.25>.2
}
}    
cone
{
  <-.5,.5,.5>0
  <-.25,.25,.25>.07
}
sphere
{
  <-.15,-.0001,-.25>
  .05
  pigment {rgb <1,0,0>}
} 
sphere
{
  <.15,-.0001,-.25>
  .05
  pigment {rgb <1,0,0>}
}
sphere
{
  <0,-.11,-.3>
  .02
  pigment {rgb <0,0,0>}
}
sphere
{
  <0,.1,-.3>
  .015
  pigment {rgb <0,0,0>}
}
sphere
{
  <.1,.11,-.3>
  .02
  pigment {rgb <0,0,0>}
} 
sphere
{
  <-.1,.11,-.3>
  .02
  pigment {rgb <0,0,0>}
}
cone
{
  <-.1,-.2,.2>.01
  <.1,-.2,.2>.01
  pigment {rgb <.3,.1,0>}
} 
cone
{
  <-.1,-.25,.2>.01
  <.1,-.25,.2>.01
  pigment {rgb <.3,.1,0>}
} 
box
{
  <0,-.3,.2>
  <-.2,-.375,.21>
  pigment {rgb <.3,.1,0>}
}
box
{
  <-.1,-.3,.2>
  <-.3,-.225,.21>
  pigment {rgb <1,1,0>}
}
box
{
  <-.2,-.225,.2>
  <-.4,-.15,.21>
  pigment {rgb <1,1,0>}
}
box
{
  <-.25,-.15,.2>
  <-.6,0,.21>
  pigment {rgb <1,1,0>}
}
}

#include "colors.inc"
                                                                                        
global_settings                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   
                                                                                        
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  
{
  assumed_gamma 1.0
}                                                                                                 
// Up from here is random stuff.                                                                                       
//--------------------------------------------------------------------------------00----------------------------------------------------------------------------T
//                                                                                |  Change camera location/look_at all you want. (Don't GO through anything you|
//                                                                                |  can't SEE through, and stay inside the town.) Scroll up and down all you   |
//                                                                                |  want.                                                                      |
//--------------------------------------------------------------------------------00----------------------------------------------------------------------------J

                                                                                        camera                                    
{                                                                                                                                 
                                                                                        location  <-2, 1, -1.6>
                                                                                        look_at   <0, 0, -1>
                                                                                        angle 100
                                                                                        right (16/9)*x
}

//                                                                                   Challenges:  
//                                                                                   
//                                                                                   #1: Find the secret room without disobeying the rule "Don't GO through  
//                                                                                   anything you can't SEE through."
//                                                                                   #2: Turn on the orange thing that sort of resembles a strange pencil, (by 
//                                                                                   going all the way down past "Yellow House's Light") just like you would a 
//                                                                                   light, and find it.
//                                                                                   #3: Find all four birds.
//
//                                                                                   
//                                                                                   Light Swiches: 
//                                                                                   
//                                                                                   To turn off lights, erase two /s on the bottom and one on the top. To turn 
//                                                                                   on lights, put two /s on the bottom and one on the top. The lights are down
//                                                                                   farther.
//
//
light_source                                                                                                                                                                                     
{                                                                                                   
  0*x
  color red 1.0  green 1.0  blue 1.0 
  translate <0, 100, -80>
}
light_source                                                                                                                                                                                     
{                                                                                                   
  0*x
  color red 1.0  green 1.0  blue 1.0 
  translate <0, 1000, 0>
}
light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0                                                                                                
  translate <-90, 48.9, -80>
}
                                                                                                                              
light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0 
  translate <-20, -51.6, -20>
}
//
//
// Lamp/Table
//
//
union
{
//                                                                                   Red House's Lamp:
                                                                                                         //*

light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0  
  translate <0,1.75,0>
}
                                                                                                         //*/                                                                                                         
  
//                                                                                   Go a long way down for the next light.
box
{
  <1.5,0,1.5>
  <-1.5,-.2,-1.5>
  pigment {rgb <.9,.6,.6>}
}
difference
{
box
{
  <.95,-.2,.95>
  <-.95,-.5,-.95>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <.9,-.2,.9>
  <-.9,-.5,-.9>
}
}
box
{
  <.9,-.2,.9>
  <.6,-1.2,.6>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <.9,-.2,-.9>
  <.6,-1.2,-.6>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <-.9,-.2,.9>
  <-.6,-1.2,.6>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <-.9,-.2,-.9>
  <-.6,-1.2,-.6>
  pigment {rgb <.9,.6,.6>}
}
difference
{
sphere
{
  <0,0,0>
  .5
  pigment {rgb <1,1,0>}
}
box
{
  <1,0,1>                                      
  <-1,-1,-1>                                 
}                                           
}
cylinder
{
  <0,0,0>
  <0,1.5,0>
  .2
  pigment {rgb <1,1,0>}
}
difference
{
cone
{
  <0,1,0>.8
  <0,2.25,0>.6
  pigment {rgbf <1,1,1,.05>}
}
cone
{
  <0,.75,0>.7
  <0,2.5,0>.5
  pigment {rgbf <1,1,1,1>}
}    
}
translate <3.5,.7,13.5>
}
// Red House Light
//                                                                                   Red House's light:
                                                                                                          //*
light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0 
  translate <0,9.4,10>
}
                                                                                                          //*/
//                                                                                   Again, the next one is down.
// Pikachu #1
object                                                                               
        {
        PIKACHU
        translate <0,0,0>
        }
//
// Stuff
//
difference
        {
        plane
                {
                y, -.5
                texture
                        {
                        pigment
                                {
                                color red 0.0 green 1.0 blue 0.0
                                }
                        }
                }
        cylinder
                {
                <0,-10.5,0>
                <0,10.5,0>
                20
                pigment
                        {
                        rgbf<.7,.9,1,.775>
                        }
                translate<-50,0,-50>
                }
       
        clipped_by
                {
                difference
                        {
                        plane {y, 0}
                        cylinder
                               {
                               <-90,-10.5,-80>
                               <-90,50,-80>
                               4.91
                               }
                        }
                }
        }
difference
        {
        box
                {
                <-80,-41,-80>
                <-20,-.50001,-20>
                texture
                        {
                        pigment
                                {
                                color red 0.7 green 0.9 blue 1.0
                                }
                        }
                }
        cylinder
                {
                <0,-10.5,0>
                <0,10.5,0>
                20
                pigment
                        {
                        rgb <.7,.9,1,>
                        }
                translate<-50,0,-50>
                }
        sphere
                {
                <0,-10.5,0>
                20
                pigment
                        {
                        rgbf <.7,.9,1,>
                        }
                translate<-50,-10,-50>        
                }
        } 
difference
        {
        sphere
                {
                <0,-10.5,0>
                20
                pigment
                        {
                        rgbf <.7,.9,1,.775>
                        }
                translate<-50,-10,-50>        
        }
        cylinder
                {
                <0,-10.5,0>
                <0,10.5,0>
                20
                pigment
                        {
                        rgbf <.7,.9,1,.775>
                        }
                translate<-50,0,-50>
                }
        }        
sky_sphere
        {
        pigment
                {
                rgb<0.35,0.75,1.0>
                }
        }        
cylinder
{
  <0,-10.5,0>
  <0,-.5,0>
  20
  pigment {rgbf <.7,.9,1,.775>}
  translate<-50,0,-50>
}
//
//
// Red House
//
//
box
{
  <-1.5,3,5.1>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-5,9.5,5.1>
  <5,3,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <1.5,3,5.1>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
//box
//{
//  <-4.9,9.5,15>
//  <-5,-.5,5>
//  pigment {rgb <1,.99999,.9>}
//}
box
{
  <-4.9,.5,15>
  <-5,2.5,11>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,9>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,15>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,9.5,15>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,9.5,15>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <5,9.5,15>
  <-5,-.5,14.9>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,-.49,14.9>
  <-4.9,-.49999,5.1>
  pigment {rgb <1,0,0>}
}
box
{
  <6,9.75,16>
  <-6,9.5,4>
  pigment {rgb <1,0,0>}
} 
//
//
// Door
//
//
box
{  
  <-1.5,3,5.1>
  <-1,-.49999,5>
  pigment {rgb <1,0,0>}
}
box
{  
  <1.5,3,5.1>
  <1,-.49999,5>
  pigment {rgb <1,0,0>}
}
box
{  
  <-1.5,3,5.1>
  <1.5,2.5,5>
  pigment {rgb <1,0,0>}
}
box
{  
  <-1.5,.5,5.1>
  <1.5,-.49999,5>
  pigment {rgb <1,0,0>}
}
cylinder
{
  <-.8,0,5.2>
  <-.8,0,4.9>
  .2
  pigment {rgb <1,1,0>}
}
box
{
  <-1,.5,5>
  <1,2.5,4.9>
  pigment {rgbf <.7,.9,1,.775>}
}
//window
box
{
  <-5,.5,11>
  <-4.9,2.5,9>
  pigment {rgbf <.7,.9,1,.775>}
}
//
//
// Pikachu #2
//
//
torus
{
  .35
  .2
  translate <-32,-.5,-55>
  pigment {rgbf <.3,.3,1,.1>}
}
object
{
  PIKACHU
  rotate <0,90,0>
  translate <-32,0,-55>
}  
//
//
// Plant
//
//
union
{
torus
{
  .75
  .1
  translate<0,1,0>
  pigment {rgb <1,.45,.45>}
}
sphere
{
  <0,.25,0>
  .75
  pigment {rgb <1,.45,.45>}
}
difference
{
cylinder
{
  <0,.25,0>
  <0,1,0>
  .75
  pigment {rgb <1,.45,.45>}
}
cylinder
{
  <0,3,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
}
cylinder
{
  <0,1,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
cylinder
{
  <0,1,0>         
  <0,3,0>
  .1
  pigment {rgb <.5,.4,.4>}
}
sphere
{
  <0,3,0>
  1
  pigment {rgb <0,.75,0>}
}  
translate <3,0,7>
}
//
//
// City Wall
//
//
difference
        {
        cylinder
                {
                <0,-90,0>
                <0,30,0>
                200
                pigment {rgb <.5,.5,.5>}
                }
        
        cylinder
                {
                <0,-90,0>
                <0,100,0>
                150
                pigment {rgb <.5,.5,.5>}
                }
        
        box
                {
                <-10,-.50001,-149>
                <10,101,-170>
                pigment {rgb <.5,.5,.5>}
                }
        box
                {
                <-10,-.50001,-190>
                <50,101,-170>
                pigment {rgb <.5,.5,.5>}
                }
        box
                {
                <50,-.50001,-200>
                <30,101,-170>
                pigment {rgb <.5,.5,.5>}
        
        }
}
union
{
       box
       {
         <50,-.50001,-190>
         <50,30,-170>
         pigment {rgb <.5,.5,.5>}
       }
       box
       {
         <10,-.50001,-170>      
         <50,30,-170>           
         pigment {rgb <.5,.5,.5>}
       }   
}         
difference
        {
        cylinder
                {
                <0,30.1,0>
                <0,30,0>
                200
                pigment {rgb <.25,.75,.25>}
                }
        
        cylinder
                {
                <0,-50,0>
                <0,100,0>
                150
                pigment {rgb <.25,.75,.25>}
                }
        
        box
                {
                <-10,-.6,-149>
                <10,101,-170>
                pigment {rgb <.25,.75,.25>}
                }
        box
                {
                <-10,-.6,-190>
                <50,101,-170>
                pigment {rgb <.25,.75,.25>}
                }
        box
                {
                <50,-.6,-200>
                <30,101,-170>
                pigment {rgb <.25,.75,.25>}
        
        }
}
//
//
// Bed in red house
//
//
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <-4,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <-4.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <-4,.75,11>
  <-4,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <-4,.75,14>
  <-4,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <0,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <3.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <0,.75,11>
  <0,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <0,.75,14>
  <0,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}  
box
{
  <0,0,14>
  <-4,-.2,11>
  pigment {rgb <.7,.6,.6>}
}
box
{
  <-.1,-.1,13.9>
  <-3.9,.5,11.1>
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.75,11.75>
  <-3,.75,13.25>
  .5
  pigment {rgb <1,0,0>}
}
sphere
{
  <-3,.75,11.75>
  .5
  pigment {rgb <1,0,0>}
}
sphere
{
  <-3,.75,13.25>
  .5
  pigment {rgb <1,0,0>}
}
cylinder
{
  <-2.45,.5,14>
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}  
cylinder
{
  <-2.45,.5,11>
  <-2.45,-1,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,13>
  .05
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-2.45,.5,13>
  <-2.45,-1,13>
  .05
  pigment {rgb <1,1,1>}
}
difference
{
  box
  {
    <-2.45,.51,14>
    <.01,-1,10.99>
    pigment {rgb <1,0,0>}
  }
  box
  {
    <-2.45,.5,13.99>
    <0,-1.1,11>
    pigment {rgb <1,0,0>}
  }
}
//
//
// Night Stand
//
//
box
{
  <-4,.5,10.75>
  <-3.25,.4,9.75>
  pigment {rgb <.4,.3,.3>}
}
difference
{
box
{
  <-3.9,.4,10.55>
  <-3.55,.2,9.95>
  pigment {rgb <.4,.3,.3>}
}
box
{
  <-3.8,.4,10.45>
  <-3.65,0,10.05>
  pigment {rgb <.4,.3,.3>}
}
}
box
{
  <-3.7,.4,10.45>
  <-3.8,-.49,10.35>
  pigment {rgb <.4,.3,.3>}
}
box
{
  <-3.55,.4,10.15>
  <-3.45,-.49,10.05>
  pigment {rgb <.4,.3,.3>}
}
box
{
  <-3.55,.4,10.45>
  <-3.45,-.49,10.35>
  pigment {rgb <.4,.3,.3>}
}
box
{
  <-3.7,.4,10.15>
  <-3.8,-.49,10.05>
  pigment {rgb <.4,.3,.3>}
}
//
// Glass of Water
//
difference
{
cone
{
  <-3.75,.50001,10.25>.1
  <-3.75,1,10.25>.15
  pigment {rgbf <1,1,1,.6>}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,1.00001,10.25>.095
  pigment {rgbf <1,1,1,.6>}
}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,.75,10.25>.08
  pigment {rgbf <.5,.8,1,.6>}
}
//
//
// Other Table
//
//
box
{
  <-4.9,.5,5.1>
  <-2,.3,8>
  pigment {rgb <.4,.3,.3>}
}
difference
{
box 
{
  <-4.75,.3,5.25>
  <-2.25,.1,7.75>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,5.35>
  <-2.35,0,7.65>
  pigment {rgb <.4,.3,.3>}
} 
}
box 
{
  <-4.65,.3,5.35>
  <-4.45,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,7.45>
  <-4.45,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.35,.3,5.35>
  <-2.55,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.55,.3,7.45>
  <-2.35,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
//
// Cup of Coffee
//
difference
{
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.51,6>
  <-3,1.01,6>
  .24
  pigment {rgb <1,1,1>}
}  
} 
cylinder
{
  <-3,.51,6>
  <-3,.76,6>
  .24
  pigment {rgb <.5,.4,.4>}
}
difference
{
torus
{
  .1
  .05
  pigment {rgb <1,1,1>}
  rotate <90,0,0>
  translate <-2.75,.75,6>
}
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
}
//
//
// Bookshelf with Books
//
//
difference
{
box
{
  <5,3.8,12>
  <3,-.49,8>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,3.6,11.8>
  <0,2.6,8.2>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,2.4,11.8>
  <0,1.4,8.2>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,.2,11.8>
  <0,1.2,8.2>
  pigment {rgb <.45,.35,.35>}
}
}
box
{
  
  <4.5,.2,11.7>
  <3,1.2,11.4>
  pigment {rgb <0,0,1>}
}
box
{
  
  <.75,-.5,.15>
  <-.75,.5,-.15>
  pigment {rgb <1,0,0>}
  rotate <22.5,0,0>
  translate <3.75,.7,11.15>
}
box
{
  <4.5,1.4,10.5>
  <3,1.7,9.5>
  pigment {rgb <0,1,0>}
}
//
//
// Tree #1
//
//
union
{
    difference
    {
        cylinder
        {
          <0,-91.5,0>
          <0,50,0>
          5
          pigment {rgb <.4,.3,.3>}
        }
        cylinder
        {
          <0,-90.5,0>
          <0,50,0>
          4.9
          pigment {rgb <.2,.1,.1>}
        }
        sphere
        {
          <5,40,-5>
          5
          pigment {rgb <.2,.1,.1>}
        }
        sphere
        {
          <5,-20,-5>
          5
          pigment {rgb <.2,.1,.1>}
        }  
    }
    sphere
    {
      <0,69,0>
      20
      pigment {rgb <0,1,0>}
    }  
    difference
    {
        cylinder
        {
          <0,30,0>
          <-20,45,0>
          2
          pigment {rgb <.4,.3,.3>}
        }
        cylinder
        {
          <0,-.49999,0>
          <0,50,0>
          5
          pigment {rgb <.2,.1,.1>}
        }
    }
    sphere
    {
      <-20,45,0>
      5
      pigment {rgb <0,1,0>}
    }  
    difference
    {
        cone
        {
          <0,-.5,0>5
          <-7.5,-.5,-7.5>0
          pigment {rgb <.4,.3,.3>}
        }
        box
        {
          <-100,-.5,-100>
          <100,-100,100>
          pigment {rgb <0,1,0>}
        }
        cylinder
        {
          <0,-10.5,0>
          <0,50,0>
          4.9
          pigment {rgb <.2,.1,.1>}
        }  
    }
    difference
    {
        cone
        {
          <0,-.5,0>5
          <7.5,-.5,-7.5>0
          pigment {rgb <.4,.3,.3>}
        }
        box
        {
          <-100,-.5,-100>
          <100,-100,100>
          pigment {rgb <0,1,0>}
        }
        cylinder
        {
          <0,-10.5,0>
          <0,50,0>
          4.9
          pigment {rgb <.2,.1,.1>}
        }  
    }
    difference
    {
        cone
        {
          <0,-.5,0>5
          <-7.5,-.5,7.5>0
          pigment {rgb <.4,.3,.3>}
        }
        box
        {
          <-100,-.5,-100>
          <100,-100,100>
          pigment {rgb <0,1,0>}
        }
        cylinder
        {
          <0,-10.5,0>
          <0,50,0>
          4.9
          pigment {rgb <.2,.1,.1>}
        }  
    }
    difference
    {
        cone
        {
          <0,-.5,0>5
          <7.5,-.5,7.5>0
          pigment {rgb <.4,.3,.3>}
        }
        box
        {
          <-100,-.5,-100>
          <100,-100,100>
          pigment {rgb <0,1,0>}
        }
        cylinder
        {
          <0,-10.5,0>
          <0,50,0>
          4.9
          pigment {rgb <.2,.1,.1>}
        }  
    }
    translate <-90,0,-80>
}
// Underground Ground
plane
{
y, -89.99999
texture {pigment {color red 0.4 green 0.3 blue 0.3}}
}
//
//
// Oddachu #1
//
//
object
{
  ODDACHU1
  translate <-2,-89.5,1.25>
}
//
//
// Oddachu #2
//
//
object
{
  ODDACHU2
  translate <2,-89.5,1.25>
}
//
//
// Oddachu #3
//
//
object
{
  PIKACHU
  translate <0,-89.5,0>
}
//
//
// Oddachu #4
//
//
object
{
  ODDACHU4
  translate <-1,-89.5,.5>
}
//
//
// Oddachu #5
//
//
object
{
  ODDACHU3
  translate <1,-89.5,.5>
}  
//
// Congratulations! You found the secret room!
//
text {
  ttf             
  "crystal.ttf",  
  "Congratulations!",      
  .1,              
  0               
  pigment {rgb <1,0,0>}
  translate <-4,-86.5,2>
}
text {
  ttf             
  "crystal.ttf",  
  "You",      
  .1,              
  0               
  pigment {rgb <1,.5,0>}
  translate <-3.25,-87.5,2>
}
text {
  ttf             
  "crystal.ttf",  
  "    found",      
  .1,              
  0               
  pigment {rgb <1,1,0>}
  translate <-3.25,-87.5,2>
}
text {
  ttf             
  "crystal.ttf",  
  "          the",      
  .1,              
  0               
  pigment {rgb <0,1,0>}
  translate <-3.25,-87.5,2>
}
text {
  ttf             
  "crystal.ttf",  
  "secret",      
  .1,              
  0               
  pigment {rgb <0,0,1>}
  translate <-3.1,-88.5,2>
}
text {
  ttf             
  "crystal.ttf",  
  "       room!",      
  .1,              
  0               
  pigment {rgb <1,0,1>}
  translate <-3.1,-88.5,2>
}
//
//
// Oddachu #6
//
//
object
{
  ODDACHU1
  translate <-80,-89.5,-30>
}
//
//
// Oddachu #7
//
//
object
{
  ODDACHU1
  rotate <0,180,0>
  translate <-80,-89.5,-70>
}
//
//
// Blue House
//
//
union
{
box
{
  <-1.5,3,5.1>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-5,9.5,5.1>
  <5,3,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <1.5,3,5.1>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
/*
box
{
  <-4.9,9.5,15>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
*/
box
{
  <-4.9,.5,15>
  <-5,2.5,11>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,9>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,15>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,9.5,15>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,9.5,15>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <5,9.5,15>
  <-5,-.5,14.9>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,-.49,14.9>
  <-4.9,-.49999,5.1>
  pigment {rgb <0,0,1>}
}
difference
{
box
{
  <4.99,9.75,14.99>
  <-4.99,9.5,5.11>
  pigment {rgb <0,0,1>}
}
box
{
  <-3.1,10,14.9>
  <-.1,9,12>
  pigment {rgb <0,0,1>}
}
}  
box
{
  <-4.9,-.49999,12>
  <1.9,9.49999,11.9>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <1.9,-.49999,12>
  <1.8,-.29999,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <1.7,-.09999,12>
  <1.8,-.29999,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <1.7,-.09999,12>
  <1.6,.111111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <1.5,.311111,12>
  <1.6,.111111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <1.5,.311111,12>
  <1.4,.511111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <1.3,.711111,12>
  <1.4,.511111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <1.3,.711111,12>
  <1.2,.911111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <1.1,1.111111,12>
  <1.2,.911111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <1,1.111111,12>
  <1.1,1.311111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <1,1.511111,12>
  <.9,1.311111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <.8,1.511111,12>
  <.9,1.711111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <.8,1.911111,12>
  <.7,1.711111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <.6,1.911111,12>
  <.7,2.111111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <.6,2.311111,12>
  <.5,2.111111,14.999>
  pigment {rgb <0,0,1>}
} 
box
{
  <.4,2.311111,12>
  <.5,2.511111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <.4,2.711111,12>
  <.3,2.511111,14.999>
  pigment {rgb <0,0,1>}
} 
box
{
  <.2,2.711111,12>
  <.3,2.911111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <.2,3.111111,12>
  <.1,2.911111,14.999>
  pigment {rgb <0,0,1>}
} 
box
{
  <0,3.111111,12>
  <.1,3.311111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <0,3.511111,12>
  <-.1,3.311111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-.2,3.511111,12>
  <-.1,3.711111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-.2,3.911111,12>
  <-.3,3.711111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-.4,3.911111,12>
  <-.3,4.111111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-.4,4.311111,12>
  <-.5,4.111111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-.6,4.311111,12>
  <-.5,4.511111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-.6,4.711111,12>
  <-.7,4.511111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-.8,4.711111,12>
  <-.7,4.911111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-.8,5.111111,12>
  <-.9,4.911111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-1,5.111111,12>
  <-.9,5.311111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-1,5.511111,12>
  <-1.1,5.311111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-1.2,5.511111,12>
  <-1.1,5.711111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-1.2,5.911111,12>
  <-1.3,5.711111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-1.4,5.911111,12>
  <-1.3,6.111111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-1.4,6.311111,12>
  <-1.5,6.111111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-1.6,6.311111,12>
  <-1.5,6.511111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-1.6,6.711111,12>
  <-1.7,6.511111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-1.8,6.711111,12>
  <-1.7,6.911111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-1.8,7.111111,12>
  <-1.9,6.911111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-2,7.111111,12>
  <-1.9,7.311111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-2,7.511111,12>
  <-2.1,7.311111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-2.2,7.511111,12>
  <-2.1,7.711111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-2.2,7.911111,12>
  <-2.3,7.711111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-2.4,7.911111,12>
  <-2.3,8.111111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-2.4,8.311111,12>
  <-2.5,8.111111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-2.6,8.311111,12>
  <-2.5,8.511111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-2.6,8.711111,12>
  <-2.7,8.511111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-2.8,8.711111,12>
  <-2.7,8.911111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-2.8,9.111111,12>
  <-2.9,8.911111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-3,9.111111,12>
  <-2.9,9.311111,14.999>
  pigment {rgb <0,0,1>}
}
box
{
  <-3,9.5,12>
  <-3.1,9.311111,14.999>
  pigment {rgb <0,0,1>}
}
difference
{
box
{
  <5,9.5,15>
  <-5,19.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,50,14.9>
  <-4.9,-50,5.1>
  pigment {rgb <1,.99999,.9>}
}
}
box
{
  <6,19.75,16>
  <-6,19.5,4>
  pigment {rgb <0,0,1>}
}  
//
//
// Door
//
//
box
{  
  <-1.5,3,5.1>
  <-1,-.49999,5>
  pigment {rgb <0,0,1>}
}
box
{  
  <1.5,3,5.1>
  <1,-.49999,5>
  pigment {rgb <0,0,1>}
}
box
{  
  <-1.5,3,5.1>
  <1.5,2.5,5>
  pigment {rgb <0,0,1>}
}
box
{  
  <-1.5,.5,5.1>
  <1.5,-.49999,5>
  pigment {rgb <0,0,1>}
}
cylinder
{
  <-.8,0,5.2>
  <-.8,0,4.9>
  .2
  pigment {rgb <1,1,0>}
}
box
{
  <-1,.5,5>
  <1,2.5,5.1>
  pigment {rgbf <.7,.9,1,.775>}
}
//window
box
{
  <-5,.5,11>
  <-4.9,2.5,9>
  pigment {rgbf <.7,.9,1,.775>}
}
rotate <0,90,0>
translate <10,0,-10>
}
// Blue House's Downstairs Light
//                                                                                   Blue House's Downstairs Light:
                                                                                                                     //*
light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0 
  translate <17,9.4,-10>
}
                                                                                                                     //*/

//                                                                                   Blue House's Hall Light:
                                                                                                                     //*
light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0 
  translate <24,9.4,-10>
}
                                                                                                                     //*/
// Blue House's Upstairs Light
//                                                                                   Blue House's Upstairs Light:
                                                                                                                     //*
light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0 
  translate <20,19.4,-10>
}
                                                                                                                     //*/
                                                                                                                     
//                                                                                   You know the drill. Down.                                  
//
//
// Plant
//
//
union
{
torus
{
  .75
  .1
  translate<0,1,0>
  pigment {rgb <1,.45,.45>}
}
sphere
{
  <0,.25,0>
  .75
  pigment {rgb <1,.45,.45>}
}
difference
{
cylinder
{
  <0,.25,0>
  <0,1,0>
  .75
  pigment {rgb <1,.45,.45>}
}
cylinder
{
  <0,3,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
}
cylinder
{
  <0,1,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
cylinder
{
  <0,1,0>
  <0,3,0>
  .1
  pigment {rgb <.5,.4,.4>}
}
sphere
{
  <0,3,0>
  1
  pigment {rgb <0,.75,0>}
}
translate <20.5,0,-6.5>
}
//
//
// Bed in blue house downstairs
//
//
union
{
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <-4,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <-4.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <-4,.75,11>
  <-4,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <-4,.75,14>
  <-4,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <0,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <3.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <0,.75,11>
  <0,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <0,.75,14>
  <0,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}  
box
{
  <0,0,14>
  <-4,-.2,11>
  pigment {rgb <.7,.6,.6>}
}
box
{
  <-.1,-.1,13.9>
  <-3.9,.5,11.1>
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.75,11.75>
  <-3,.75,13.25>
  .5
  pigment {rgb <0,0,1>}
}
sphere
{
  <-3,.75,11.75>
  .5
  pigment {rgb <0,0,1>}
}
sphere
{
  <-3,.75,13.25>
  .5
  pigment {rgb <0,0,1>}
}
cylinder
{
  <-2.45,.5,14>
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}  
cylinder
{
  <-2.45,.5,11>
  <-2.45,-1,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,13>
  .05
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-2.45,.5,13>
  <-2.45,-1,13>
  .05
  pigment {rgb <1,1,1>}
}
difference
{
  box
  {
    <-2.45,.51,14>
    <.01,-1,10.99>
    pigment {rgb <0,0,1>}
  }
  box
  {
    <-2.45,.5,13.99>
    <0,-1,11>
    pigment {rgb <0,0,1>}
  }
}
translate <19.575,0,-19.575>
}
//
//
// Bed in blue house upstairs
//
//
union
{
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <-4,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <-4.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <-4,.75,11>
  <-4,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <-4,.75,14>
  <-4,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <0,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <3.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <0,.75,11>
  <0,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <0,.75,14>
  <0,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}  
box
{
  <0,0,14>
  <-4,-.2,11>
  pigment {rgb <.7,.6,.6>}
}
box
{
  <-.1,-.1,13.9>
  <-3.9,.5,11.1>
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.75,11.75>
  <-3,.75,13.25>
  .5
  pigment {rgb <0,0,1>}
}
sphere
{
  <-3,.75,11.75>
  .5
  pigment {rgb <0,0,1>}
}
sphere
{
  <-3,.75,13.25>
  .5
  pigment {rgb <0,0,1>}
}
cylinder
{
  <-2.45,.5,14>
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}  
cylinder
{
  <-2.45,.5,11>
  <-2.45,-1,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,13>
  .05
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-2.45,.5,13>
  <-2.45,-1,13>
  .05
  pigment {rgb <1,1,1>}
}
difference
{
  box
  {
    <-2.45,.51,14>
    <.01,-1,10.99>
    pigment {rgb <0,0,1>}
  }
  box
  {
    <-2.45,.5,13.99>
    <0,-1,11>
    pigment {rgb <0,0,1>}
  }
}
translate <19.575,10,-19.575>
}
//
//
// Other Table
//
//
union
{
box
{
  <-4.9,.5,5.1>
  <-2,.3,8>
  pigment {rgb <.4,.3,.3>}
}
difference
{
box 
{
  <-4.75,.3,5.25>
  <-2.25,.1,7.75>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,5.35>
  <-2.35,0,7.65>
  pigment {rgb <.4,.3,.3>}
} 
}
box 
{
  <-4.65,.3,5.35>
  <-4.45,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,7.45>
  <-4.45,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.35,.3,5.35>
  <-2.55,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.55,.3,7.45>
  <-2.35,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
translate <20,10,-19.575>
}
//
// Glass of Water
//
union
{
difference
{
cone
{
  <-3.75,.50001,10.25>.1
  <-3.75,1,10.25>.15
  pigment {rgbf <1,1,1,.6>}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,1.00001,10.25>.095
  pigment {rgbf <1,1,1,.6>}
}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,.75,10.25>.08
  pigment {rgbf <.5,.8,1,.6>}
}
translate <19.575,10,-23.425>
}
//
// Cup of Coffee
//
union
{
difference
{
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.51,6>
  <-3,1.01,6>
  .24
  pigment {rgb <1,1,1>}
}  
} 
cylinder
{
  <-3,.51,6>
  <-3,.76,6>
  .24
  pigment {rgb <.5,.4,.4>}
}
difference
{
torus
{
  .1
  .05
  pigment {rgb <1,1,1>}
  rotate <90,0,0>
  translate <-2.75,.75,6>
}
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
}
translate <19.575,10,-19.575>
}
//
//
// Other Table
//
//
union
{
box
{
  <-4.9,.5,5.1>
  <-2,.3,8>
  pigment {rgb <.4,.3,.3>}
}
difference
{
box 
{
  <-4.75,.3,5.25>
  <-2.25,.1,7.75>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,5.35>
  <-2.35,0,7.65>
  pigment {rgb <.4,.3,.3>}
} 
}
box 
{
  <-4.65,.3,5.35>
  <-4.45,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,7.45>
  <-4.45,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.35,.3,5.35>
  <-2.55,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.55,.3,7.45>
  <-2.35,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
translate <20,0,-19.575>
}
//
// Glass of Water
//
union
{
difference
{
cone
{
  <-3.75,.5,10.25>.075
  <-3.75,.7,10.25>.1
  pigment {rgbf <1,1,1,.6>}
}
cone
{
  <-3.75,.51,10.25>.05
  <-3.75,.71,10.25>.075
  pigment {rgbf <1,1,1,.6>}
}
}
cone
{
  <-3.75,.51,10.25>.05
  <-3.75,.685,10.25>.0775
  pigment {rgbf <.35,.35,1,.6>}
}
translate <20.85,-.9,-20.85>
}
//
// Cup of Coffee
//
union
{
difference
{
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.51,6>
  <-3,1.01,6>
  .24
  pigment {rgb <1,1,1>}
}  
} 
cylinder
{
  <-3,.51,6>
  <-3,.76,6>
  .24
  pigment {rgb <.5,.4,.4>}
}
difference
{
torus
{
  .1
  .05
  pigment {rgb <1,1,1>}
  rotate <90,0,0>
  translate <-2.75,.75,6>
}
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
}
translate <19.575,0,-19.575>
}
//
//
// Plant
//
//
union
{
torus
{
  .75
  .1
  translate<0,1,0>
  pigment {rgb <1,.45,.45>}
}
sphere
{
  <0,.25,0>
  .75
  pigment {rgb <1,.45,.45>}
}
difference
{
cylinder
{
  <0,.25,0>
  <0,1,0>
  .75
  pigment {rgb <1,.45,.45>}
}
cylinder
{
  <0,3,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
}
cylinder
{
  <0,1,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
cylinder
{
  <0,1,0>
  <0,3,0>
  .1
  pigment {rgb <.5,.4,.4>}
}
sphere
{
  <0,3,0>
  1
  pigment {rgb <0,.75,0>}
}
translate <22.75,10,-13.5>
}
//
//
// Pikachu #3
//
//
object
{
  PIKACHU
  rotate <0,180,0>
  translate <17,0,-11>
}
//
//
// Bookshelf with Books
//
//
union
{
difference
{
box
{
  <5,3.8,12>
  <3,-.49,8>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,3.6,11.8>
  <0,2.6,8.2>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,2.4,11.8>
  <0,1.4,8.2>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,.2,11.8>
  <0,1.2,8.2>
  pigment {rgb <.45,.35,.35>}
}
}
box
{
  
  <4.5,.2,11.7>
  <3,1.2,11.4>
  pigment {rgb <0,0,1>}
}
box
{
  
  <.75,-.5,.15>
  <-.75,.5,-.15>
  pigment {rgb <1,0,0>}
  rotate <22.5,0,0>
  translate <3.75,.7,11.15>
}
box
{
  <4.5,1.4,10.5>
  <3,1.7,9.5>
  pigment {rgb <0,1,0>}
}
translate <16.75,0,-19.575>
}
//
//
// Green House
//
//
union
{
box
{
  <-1.5,3,5.1>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-5,9.5,5.1>
  <5,3,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <1.5,3,5.1>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
//box
//{
//  <-4.9,9.5,15>
//  <-5,-.5,5>
//  pigment {rgb <1,.99999,.9>}
//}
box
{
  <-4.9,.5,15>
  <-5,2.5,11>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,9>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,15>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,9.5,15>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,9.5,15>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <5,9.5,15>
  <-5,-.5,14.9>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,-.49,14.9>
  <-4.9,-.49999,5.1>
  pigment {rgb <0,1,0>}
}
box
{
  <6,9.75,16>
  <-6,9.5,4>
  pigment {rgb <0,1,0>}
} 
//
//
// Door
//
//
box
{  
  <-1.5,3,5.1>
  <-1,-.49999,5>
  pigment {rgb <0,1,0>}
}
box
{  
  <1.5,3,5.1>
  <1,-.49999,5>
  pigment {rgb <0,1,0>}
}
box
{  
  <-1.5,3,5.1>
  <1.5,2.5,5>
  pigment {rgb <0,1,0>}
}
box
{  
  <-1.5,.5,5.1>
  <1.5,-.49999,5>
  pigment {rgb <0,1,0>}
}
cylinder
{
  <-.8,0,5.2>
  <-.8,0,4.9>
  .2
  pigment {rgb <1,1,0>}
}
box
{
  <-1,.5,5>
  <1,2.5,5.1>
  pigment {rgbf <.7,.9,1,.775>}
}
//window
box
{
  <-5,.5,11>
  <-4.9,2.5,9>
  pigment {rgbf <.7,.9,1,.775>}
}
rotate <0,90,0>
translate <10,0,-30>
}
// Green House's Light
//                                                                                   Green House's Light:
                                                                                                                     //*
light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0 
  translate <20,9.4,-30>
}
                                                                                                                     //*/
                                                                                                                     
//                                                                                   You know the drill. Down.                                  
//
//
// Lamp/Table
//
//
union
{
//                                                                                   Green House's Lamp:
                                                                                                         /*

light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0  
  translate <0,1.75,0>
}
                                                                                                         */                                                                                                         
  
//                                                                                   Go a long way down for the next light.
box
{
  <1.5,0,1.5>
  <-1.5,-.2,-1.5>
  pigment {rgb <.9,.6,.6>}
}
difference
{
box
{
  <.95,-.2,.95>
  <-.95,-.5,-.95>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <.9,-.2,.9>
  <-.9,-.5,-.9>
}
}
box
{
  <.9,-.2,.9>
  <.6,-1.2,.6>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <.9,-.2,-.9>
  <.6,-1.2,-.6>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <-.9,-.2,.9>
  <-.6,-1.2,.6>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <-.9,-.2,-.9>
  <-.6,-1.2,-.6>
  pigment {rgb <.9,.6,.6>}
}
difference
{
sphere
{
  <0,0,0>
  .5
  pigment {rgb <1,1,0>}
}
box
{
  <1,0,1>                                      
  <-1,-1,-1>                                 
}                                           
}
cylinder
{
  <0,0,0>
  <0,1.5,0>
  .2
  pigment {rgb <1,1,0>}
}
difference
{
cone
{
  <0,1,0>.8
  <0,2.25,0>.6
  pigment {rgbf <1,1,1,.05>}
}
cone
{
  <0,.75,0>.7
  <0,2.5,0>.5
  pigment {rgbf <1,1,1,1>}
}    
}
translate <3.5,.7,13.5>
translate <19.575,0,-40.25>
}
//
//
// Bookshelf with Books
//
//
union
{
difference
{
box
{
  <5,3.8,12>
  <3,-.49,8>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,3.6,11.8>
  <0,2.6,8.2>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,2.4,11.8>
  <0,1.4,8.2>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,.2,11.8>
  <0,1.2,8.2>
  pigment {rgb <.45,.35,.35>}
}
}
box
{
  
  <4.5,.2,11.7>
  <3,1.2,11.4>
  pigment {rgb <0,0,1>}
}
box
{
  
  <.75,-.5,.15>
  <-.75,.5,-.15>
  pigment {rgb <1,0,0>}
  rotate <22.5,0,0>
  translate <3.75,.7,11.15>
}
box
{
  <4.5,1.4,10.5>
  <3,1.7,9.5>
  pigment {rgb <0,1,0>}
}
translate <19.575,0,-40.5>
}
//
//
// Plant
//
//
union
{
torus
{
  .75
  .1
  translate<0,1,0>
  pigment {rgb <1,.45,.45>}
}
sphere
{
  <0,.25,0>
  .75
  pigment {rgb <1,.45,.45>}
}
difference
{
cylinder
{
  <0,.25,0>
  <0,1,0>
  .75
  pigment {rgb <1,.45,.45>}
}
cylinder
{
  <0,3,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
}
cylinder
{
  <0,1,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
cylinder
{
  <0,1,0>
  <0,3,0>
  .1
  pigment {rgb <.5,.4,.4>}
}
sphere
{
  <0,3,0>
  1
  pigment {rgb <0,.75,0>}
}
translate <23,0,-33.75>
}
//
//
// Bed in green house
//
//
union
{
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <-4,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <-4.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <-4,.75,11>
  <-4,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <-4,.75,14>
  <-4,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <0,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <3.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <0,.75,11>
  <0,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <0,.75,14>
  <0,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}  
box
{
  <0,0,14>
  <-4,-.2,11>
  pigment {rgb <.7,.6,.6>}
}
box
{
  <-.1,-.1,13.9>
  <-3.9,.5,11.1>
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.75,11.75>
  <-3,.75,13.25>
  .5
  pigment {rgb <0,1,0>}
}
sphere
{
  <-3,.75,11.75>
  .5
  pigment {rgb <0,1,0>}
}
sphere
{
  <-3,.75,13.25>
  .5
  pigment {rgb <0,1,0>}
}
cylinder
{
  <-2.45,.5,14>
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}  
cylinder
{
  <-2.45,.5,11>
  <-2.45,-1,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,13>
  .05
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-2.45,.5,13>
  <-2.45,-1,13>
  .05
  pigment {rgb <1,1,1>}
}
difference
{
  box
  {
    <-2.45,.51,14>
    <.01,-1,10.99>
    pigment {rgb <0,1,0>}
  }
  box
  {
    <-2.45,.5,13.99>
    <0,-1,11>
    pigment {rgb <0,1,0>}
  }
}
translate <19.575,0,-39.575>
}
//
//
// Other Table
//
//
union
{
union
{
box
{
  <-4.9,.5,5.1>
  <-2,.3,8>
  pigment {rgb <.4,.3,.3>}
}
difference
{
box 
{
  <-4.75,.3,5.25>
  <-2.25,.1,7.75>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,5.35>
  <-2.35,0,7.65>
  pigment {rgb <.4,.3,.3>}
} 
}
box 
{
  <-4.65,.3,5.35>
  <-4.45,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,7.45>
  <-4.45,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.35,.3,5.35>
  <-2.55,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.55,.3,7.45>
  <-2.35,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
translate <20,0,-19.575>
}
//
// Glass of Water
//
union
{
difference
{
cone
{
  <-3.75,.50001,10.25>.1
  <-3.75,1,10.25>.15
  pigment {rgbf <1,1,1,.6>}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,1.00001,10.25>.095
  pigment {rgbf <1,1,1,.6>}
}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,.75,10.25>.08
  pigment {rgbf <.5,.8,1,.6>}
}
translate <19.575,0,-23.425>
}
//
// Cup of Coffee
//
union
{
difference
{
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.51,6>
  <-3,1.01,6>
  .24
  pigment {rgb <1,1,1>}
}  
} 
cylinder
{
  <-3,.51,6>
  <-3,.76,6>
  .24
  pigment {rgb <.5,.4,.4>}
}
difference
{
torus
{
  .1
  .05
  pigment {rgb <1,1,1>}
  rotate <90,0,0>
  translate <-2.75,.75,6>
}
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
}
translate <19.575,0,-19.575>
}
translate <.25,0,-20>
}
//
//
// Pikachu #4
//
//
object
{
  PIKACHU
  rotate <0,-90,0>
  translate <-34,0,-55>
}
torus
{
  .35
  .2
  translate <-34,-.5,-55>
  pigment {rgbf <.3,1,.3,.1>}
}
// Unused Fid
torus
{
  .35
  .2
  translate <20.5,4,-10>
  pigment {rgbf <.3,1,1,.1>}
}
// Unused Fid
torus
{
  .35
  .2
  translate <4,4,10>
  pigment {rgbf <1,.3,.3,.1>}
}
//
//
// Yellow House
//
//
union
{
union
{
union
{
box
{
  <-1.5,3,5.1>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-5,9.5,5.1>
  <5,3,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <1.5,3,5.1>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
/*
box
{
  <-4.9,9.5,15>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
*/
box
{
  <-4.9,.5,15>
  <-5,2.5,11>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,9>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,15>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,9.5,15>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,9.5,15>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <5,9.5,15>
  <-5,-.5,14.9>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,-.49,14.9>
  <-4.9,-.49999,5.1>
  pigment {rgb <1,1,0>}
}
difference
{
box
{
  <4.99,9.75,14.99>
  <-4.99,9.5,5.11>
  pigment {rgb <1,1,0>}
}
box
{
  <-3.1,10,14.9>
  <-.1,9,12>
  pigment {rgb <1,1,0>}
}
}  
box
{
  <-4.9,-.49999,12>
  <1.9,9.49999,11.9>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <1.9,-.49999,12>
  <1.8,-.29999,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <1.7,-.09999,12>
  <1.8,-.29999,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <1.7,-.09999,12>
  <1.6,.111111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <1.5,.311111,12>
  <1.6,.111111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <1.5,.311111,12>
  <1.4,.511111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <1.3,.711111,12>
  <1.4,.511111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <1.3,.711111,12>
  <1.2,.911111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <1.1,1.111111,12>
  <1.2,.911111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <1,1.111111,12>
  <1.1,1.311111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <1,1.511111,12>
  <.9,1.311111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <.8,1.511111,12>
  <.9,1.711111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <.8,1.911111,12>
  <.7,1.711111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <.6,1.911111,12>
  <.7,2.111111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <.6,2.311111,12>
  <.5,2.111111,14.999>
  pigment {rgb <1,1,0>}
} 
box
{
  <.4,2.311111,12>
  <.5,2.511111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <.4,2.711111,12>
  <.3,2.511111,14.999>
  pigment {rgb <1,1,0>}
} 
box
{
  <.2,2.711111,12>
  <.3,2.911111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <.2,3.111111,12>
  <.1,2.911111,14.999>
  pigment {rgb <1,1,0>}
} 
box
{
  <0,3.111111,12>
  <.1,3.311111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <0,3.511111,12>
  <-.1,3.311111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-.2,3.511111,12>
  <-.1,3.711111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-.2,3.911111,12>
  <-.3,3.711111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-.4,3.911111,12>
  <-.3,4.111111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-.4,4.311111,12>
  <-.5,4.111111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-.6,4.311111,12>
  <-.5,4.511111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-.6,4.711111,12>
  <-.7,4.511111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-.8,4.711111,12>
  <-.7,4.911111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-.8,5.111111,12>
  <-.9,4.911111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-1,5.111111,12>
  <-.9,5.311111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-1,5.511111,12>
  <-1.1,5.311111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-1.2,5.511111,12>
  <-1.1,5.711111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-1.2,5.911111,12>
  <-1.3,5.711111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-1.4,5.911111,12>
  <-1.3,6.111111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-1.4,6.311111,12>
  <-1.5,6.111111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-1.6,6.311111,12>
  <-1.5,6.511111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-1.6,6.711111,12>
  <-1.7,6.511111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-1.8,6.711111,12>
  <-1.7,6.911111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-1.8,7.111111,12>
  <-1.9,6.911111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-2,7.111111,12>
  <-1.9,7.311111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-2,7.511111,12>
  <-2.1,7.311111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-2.2,7.511111,12>
  <-2.1,7.711111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-2.2,7.911111,12>
  <-2.3,7.711111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-2.4,7.911111,12>
  <-2.3,8.111111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-2.4,8.311111,12>
  <-2.5,8.111111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-2.6,8.311111,12>
  <-2.5,8.511111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-2.6,8.711111,12>
  <-2.7,8.511111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-2.8,8.711111,12>
  <-2.7,8.911111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-2.8,9.111111,12>
  <-2.9,8.911111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-3,9.111111,12>
  <-2.9,9.311111,14.999>
  pigment {rgb <1,1,0>}
}
box
{
  <-3,9.5,12>
  <-3.1,9.311111,14.999>
  pigment {rgb <1,1,0>}
}
difference
{
box
{
  <5,9.5,15>
  <-5,19.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,50,14.9>
  <-4.9,-50,5.1>
  pigment {rgb <1,.99999,.9>}
}
}
box
{
  <6,19.75,16>
  <-6,19.5,4>
  pigment {rgb <1,1,0>}
}  
//
//
// Door
//
//
box
{  
  <-1.5,3,5.1>
  <-1,-.49999,5>
  pigment {rgb <1,1,0>}
}
box
{  
  <1.5,3,5.1>
  <1,-.49999,5>
  pigment {rgb <1,1,0>}
}
box
{  
  <-1.5,3,5.1>
  <1.5,2.5,5>
  pigment {rgb <1,1,0>}
}
box
{  
  <-1.5,.5,5.1>
  <1.5,-.49999,5>
  pigment {rgb <1,1,0>}
}
cylinder
{
  <-.8,0,5.2>
  <-.8,0,4.9>
  .2
  pigment {rgb <1,1,0>}
}
box
{
  <-1,.5,5>
  <1,2.5,5.1>
  pigment {rgbf <.7,.9,1,.775>}
}
//window
box
{
  <-5,.5,11>
  <-4.9,2.5,9>
  pigment {rgbf <.7,.9,1,.775>}
}
rotate <0,90,0>
translate <10,0,-10>
}
// Yellow House's Downstairs Light
//                                                                                   Yellow House's Downstairs Light:
                                                                                                                     //*
light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0 
  translate <17,9.4,-10>
}
                                                                                                                     //*/

//                                                                                   Yellow House's Hall Light:
                                                                                                                     //*
light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0 
  translate <24,9.4,-13>
}
                                                                                                                     //*/
// Yellow House's Upstairs Light
//                                                                                   Yellow House's Upstairs Light:
                                                                                                                     //*
light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0 
  translate <20,19.4,-10>
}
rotate <0,180,0>
translate <-20,0,0>
}
//
//
// Something Weird
//
//
//                                                                                   Strange Pencil:
                                                                                                      /*
union
{
sphere
{
  <0,2,0>
  .5
  pigment {rgb <1,.5,.25>}
}
cylinder
{
  <0,1,0>
  <0,2,0>
  .5
  pigment {rgb <1,.5,.25>}
}  
cone
{
  <0,1,0>.5
  <0,-.5,0>0
  pigment {rgb <1,.5,.25>}
}
translate <-40,20,10>
}
                                                                                                      */
                                                                                                      
//                                                                                   You know the drill. Down.                                  
union
{
//
//
// Plant
//
//
union
{
torus
{
  .75
  .1
  translate<0,1,0>
  pigment {rgb <1,.45,.45>}
}
sphere
{
  <0,.25,0>
  .75
  pigment {rgb <1,.45,.45>}
}
difference
{
cylinder
{
  <0,.25,0>
  <0,1,0>
  .75
  pigment {rgb <1,.45,.45>}
}
cylinder
{
  <0,3,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
}
cylinder
{
  <0,1,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
cylinder
{
  <0,1,0>
  <0,3,0>
  .1
  pigment {rgb <.5,.4,.4>}
}
sphere
{
  <0,3,0>
  1
  pigment {rgb <0,.75,0>}
}
translate <20.5,0,-6.5>
}
//
//
// Bed in yellow house downstairs
//
//
union
{
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <-4,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <-4.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <-4,.75,11>
  <-4,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <-4,.75,14>
  <-4,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <0,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <3.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <0,.75,11>
  <0,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <0,.75,14>
  <0,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}  
box
{
  <0,0,14>
  <-4,-.2,11>
  pigment {rgb <.7,.6,.6>}
}
box
{
  <-.1,-.1,13.9>
  <-3.9,.5,11.1>
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.75,11.75>
  <-3,.75,13.25>
  .5
  pigment {rgb <1,1,0>}
}
sphere
{
  <-3,.75,11.75>
  .5
  pigment {rgb <1,1,0>}
}
sphere
{
  <-3,.75,13.25>
  .5
  pigment {rgb <1,1,0>}
}
cylinder
{
  <-2.45,.5,14>
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}  
cylinder
{
  <-2.45,.5,11>
  <-2.45,-1,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,13>
  .05
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-2.45,.5,13>
  <-2.45,-1,13>
  .05
  pigment {rgb <1,1,1>}
}
difference
{
  box
  {
    <-2.45,.51,14>
    <.01,-1,10.99>
    pigment {rgb <1,1,0>}
  }
  box
  {
    <-2.45,.5,13.99>
    <0,-1,11>
    pigment {rgb <1,1,0>}
  }
}
translate <19.575,0,-19.575>
}
//
//
// Bed in yellow house upstairs
//
//
union
{
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <-4,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <-4.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <-4,.75,11>
  <-4,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <-4,.75,14>
  <-4,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <0,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <3.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <0,.75,11>
  <0,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <0,.75,14>
  <0,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}  
box
{
  <0,0,14>
  <-4,-.2,11>
  pigment {rgb <.7,.6,.6>}
}
box
{
  <-.1,-.1,13.9>
  <-3.9,.5,11.1>
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.75,11.75>
  <-3,.75,13.25>
  .5
  pigment {rgb <1,1,0>}
}
sphere
{
  <-3,.75,11.75>
  .5
  pigment {rgb <1,1,0>}
}
sphere
{
  <-3,.75,13.25>
  .5
  pigment {rgb <1,1,0>}
}
cylinder
{
  <-2.45,.5,14>
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}  
cylinder
{
  <-2.45,.5,11>
  <-2.45,-1,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,13>
  .05
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-2.45,.5,13>
  <-2.45,-1,13>
  .05
  pigment {rgb <1,1,1>}
}
difference
{
  box
  {
    <-2.45,.51,14>
    <.01,-1,10.99>
    pigment {rgb <1,1,0>}
  }
  box
  {
    <-2.45,.5,13.99>
    <0,-1,11>
    pigment {rgb <1,1,0>}
  }
}
translate <19.575,10,-19.575>
}
//
//
// Other Table
//
//
union
{
box
{
  <-4.9,.5,5.1>
  <-2,.3,8>
  pigment {rgb <.4,.3,.3>}
}
difference
{
box 
{
  <-4.75,.3,5.25>
  <-2.25,.1,7.75>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,5.35>
  <-2.35,0,7.65>
  pigment {rgb <.4,.3,.3>}
} 
}
box 
{
  <-4.65,.3,5.35>
  <-4.45,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,7.45>
  <-4.45,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.35,.3,5.35>
  <-2.55,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.55,.3,7.45>
  <-2.35,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
translate <20,10,-19.575>
}
//
// Glass of Water
//
union
{
difference
{
cone
{
  <-3.75,.50001,10.25>.1
  <-3.75,1,10.25>.15
  pigment {rgbf <1,1,1,.6>}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,1.00001,10.25>.095
  pigment {rgbf <1,1,1,.6>}
}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,.75,10.25>.08
  pigment {rgbf <.5,.8,1,.6>}
}
translate <19.575,10,-23.425>
}
//
// Cup of Coffee
//
union
{
difference
{
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.51,6>
  <-3,1.01,6>
  .24
  pigment {rgb <1,1,1>}
}  
} 
cylinder
{
  <-3,.51,6>
  <-3,.76,6>
  .24
  pigment {rgb <.5,.4,.4>}
}
difference
{
torus
{
  .1
  .05
  pigment {rgb <1,1,1>}
  rotate <90,0,0>
  translate <-2.75,.75,6>
}
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
}
translate <19.575,10,-19.575>
}
//
//
// Other Table
//
//
union
{
box
{
  <-4.9,.5,5.1>
  <-2,.3,8>
  pigment {rgb <.4,.3,.3>}
}
difference
{
box 
{
  <-4.75,.3,5.25>
  <-2.25,.1,7.75>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,5.35>
  <-2.35,0,7.65>
  pigment {rgb <.4,.3,.3>}
} 
}
box 
{
  <-4.65,.3,5.35>
  <-4.45,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,7.45>
  <-4.45,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.35,.3,5.35>
  <-2.55,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.55,.3,7.45>
  <-2.35,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
translate <20,0,-19.575>
}
//
// Glass of Water
//
union
{
difference
{
cone
{
  <-3.75,.50001,10.25>.1
  <-3.75,1,10.25>.15
  pigment {rgbf <1,1,1,.6>}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,1.00001,10.25>.095
  pigment {rgbf <1,1,1,.6>}
}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,.75,10.25>.08
  pigment {rgbf <.5,.8,1,.6>}
}
translate <19.575,0,-23.425>
}
//
// Cup of Coffee
//
union
{
difference
{
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.51,6>
  <-3,1.01,6>
  .24
  pigment {rgb <1,1,1>}
}  
} 
cylinder
{
  <-3,.51,6>
  <-3,.76,6>
  .24
  pigment {rgb <.5,.4,.4>}
}
difference
{
torus
{
  .1
  .05
  pigment {rgb <1,1,1>}
  rotate <90,0,0>
  translate <-2.75,.75,6>
}
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
}
translate <19.575,0,-19.575>
}
//
//
// Plant
//
//
union
{
torus
{
  .75
  .1
  translate<0,1,0>
  pigment {rgb <1,.45,.45>}
}
sphere
{
  <0,.25,0>
  .75
  pigment {rgb <1,.45,.45>}
}
difference
{
cylinder
{
  <0,.25,0>
  <0,1,0>
  .75
  pigment {rgb <1,.45,.45>}
}
cylinder
{
  <0,3,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
}
cylinder
{
  <0,1,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
cylinder
{
  <0,1,0>
  <0,3,0>
  .1
  pigment {rgb <.5,.4,.4>}
}
sphere
{
  <0,3,0>
  1
  pigment {rgb <0,.75,0>}
}
translate <22.75,10,-13.5>
}
//
//
// Bookshelf with Books
//
//
union
{
difference
{
box
{
  <5,3.8,12>
  <3,-.49,8>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,3.6,11.8>
  <0,2.6,8.2>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,2.4,11.8>
  <0,1.4,8.2>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,.2,11.8>
  <0,1.2,8.2>
  pigment {rgb <.45,.35,.35>}
}
}
box
{
  
  <4.5,.2,11.7>
  <3,1.2,11.4>
  pigment {rgb <0,0,1>}
}
box
{
  
  <.75,-.5,.15>
  <-.75,.5,-.15>
  pigment {rgb <1,0,0>}
  rotate <22.5,0,0>
  translate <3.75,.7,11.15>
}
box
{
  <4.5,1.4,10.5>
  <3,1.7,9.5>
  pigment {rgb <0,1,0>}
}
translate <16.75,0,-19.575>
}
rotate <0,180,0>
translate <-20,0,0>
}
translate <10,0,0>
}
//
//
// Pikachu #5
//
//
object
{
  PIKACHU
  rotate <0,180,0>
  translate <0,0,-2>
}
//
//
// Pikachu #6
//
//
union
{
torus
{
  .35
  .2
  pigment {rgb <1,1,.3>}
  translate <0,-.5,0>
}
object
{
  PIKACHU
  rotate <0,180,0>
  translate <0,0,0>
}
torus
{
  .35
  .2
  pigment {rgb <1,.9,.3>}
  translate <2.5,-.3,0>
}  
translate <-33,0,-56>
}
//
//
// Tree #2
//
//
union
{
cylinder
{
  <0,-91.5,0>
  <0,50,0>
  5
  pigment {rgb <.4,.3,.3>}
}  
sphere
{
  <0,69,0>
  20
  pigment {rgb <0,1,0>}
}  
difference
{
cylinder
{
  <0,30,0>
  <-20,45,0>
  2
  pigment {rgb <.4,.3,.3>/*<0,1,0>*/}
}
cylinder
{
  <0,-.49999,0>
  <0,50,0>
  5
  pigment {rgb <.4,.3,.3>}
}
}
sphere
{
  <-20,45,0>
  5
  pigment {rgb <0,1,0>}
}  
difference
{
cone
{
  <0,-.5,0>5
  <-7.5,-.5,-7.5>0
  pigment {rgb <.4,.3,.3>}
}
box
{
  <-100,-.5,-100>
  <100,-100,100>
  pigment {rgb <0,1,0>}
}
cylinder
{
  <0,-10.5,0>
  <0,50,0>
  4.9
  pigment {rgb <.2,.1,.1>}
}  
}
difference
{
cone
{
  <0,-.5,0>5
  <7.5,-.5,-7.5>0
  pigment {rgb <.4,.3,.3>}
}
box
{
  <-100,-.5,-100>
  <100,-100,100>
  pigment {rgb <0,1,0>}
}
}
difference
{
cone
{
  <0,-.5,0>5
  <-7.5,-.5,7.5>0
  pigment {rgb <.4,.3,.3>}
}
box
{
  <-100,-.5,-100>
  <100,-100,100>
  pigment {rgb <0,1,0>}
}
}
difference
{
cone
{
  <0,-.5,0>5
  <7.5,-.5,7.5>0
  pigment {rgb <.4,.3,.3>}
}
box
{
  <-100,-.5,-100>
  <100,-100,100>
  pigment {rgb <0,1,0>}
}
}
translate <90,0,80>
}
//
// Bird #1
//
object
{
  BIRD
  translate <84,37.5,80>
}
//
// Bird #2
//
object
{
  BIRD
  translate <-96.0, 37.5, -80.0>
}
//
// Bird #3
//
object
{
  BIRD
  rotate <0,-45,0>
  translate <-96,30.5,120>
}
//
// Bird #4
//
object
{
  BIRD_IN_FLIGHT
  rotate <0,-90,0>
  translate <-5,31,10>
}
//
//
// Gray Shop
//
//
union
{
box
{
  <-1.5,3,5.1>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-5,9.5,5.1>
  <5,3,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <1.5,3,5.1>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
//box
//{
//  <-4.9,9.5,15>
//  <-5,-.5,5>
//  pigment {rgb <1,.99999,.9>}
//}
box
{
  <-4.9,.5,15>
  <-5,2.5,11>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,9>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,15>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,9.5,15>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,9.5,15>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <5,9.5,15>
  <-5,-.5,14.9>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,-.49,14.9>
  <-4.9,-.49999,5.1>
  pigment {rgb <.5,.5,.5>}
}
box
{
  <6,9.75,16>
  <-6,9.5,4>
  pigment {rgb <.5,.5,.5>}
} 
//
//
// Door
//
//
box
{  
  <-1.5,3,5.1>
  <-1,-.49999,5>
  pigment {rgb <.5,.5,.5>}
}
box
{  
  <1.5,3,5.1>
  <1,-.49999,5>
  pigment {rgb <.5,.5,.5>}
}
box
{  
  <-1.5,3,5.1>
  <1.5,2.5,5>
  pigment {rgb <.5,.5,.5>}
}
box
{  
  <-1.5,.5,5.1>
  <1.5,-.49999,5>
  pigment {rgb <.5,.5,.5>}
}
cylinder
{
  <-.8,0,5.2>
  <-.8,0,4.9>
  .2
  pigment {rgb <1,1,0>}
}
box
{
  <-1,.5,5>
  <1,2.5,5.1>
  pigment {rgbf <.7,.9,1,.775>}
}
text {
  ttf             
  "crystal.ttf",  
  "OPEN",      
  .1,              
  0               
  pigment {rgb <0,0,0>}
  translate <-1,4,4.9>
}
//window
box
{
  <-5,.5,11>
  <-4.9,2.5,9>
  pigment {rgbf <.7,.9,1,.775>}
}
translate <0,0,-30>
}
// Gray Shop Light
//                                                                                   Gray Shop Light
                                                                                                     //*
light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0                                                                                                
  translate <0, 9.4, -20>
}
                                                                                                     //*/
//
//
// Pikachu #7
//
//
object
{
  PIKACHU
  translate <-4,0,-16>
}
torus
{
  .35
  .2
  pigment {rgbf <1,.3,1,.1>}
  translate <-18,4,-40>
}
union
{
cylinder
{
  <0,.25,0>
  <0,.251,0>
  .3
  pigment {rgb <0,.5,1>}
}
difference
{
sphere
{
  <0,.251,0>
  .2
  pigment {rgb <0,.5,1>}
}
box
{
  <10,.251,-10>
  <-10,-10,10>
  pigment {rgb <0,.5,1>}
}
}
translate <-4,0,-16>
} 
//
//
// Desk
//
//
box
{
  <-4.99999,-.49999,-16.25>
  <0,-.2,-17>
  pigment {rgb <.3,.2,.2>}
}
//
//
// Fids
//
//
torus
{
  .35
  .2
  pigment {rgbf <1,.3,.3,.1>}
  translate <3.5,-.3,-16>
}  
torus
{
  .35
  .2
  pigment {rgbf <1,.6,.3,.1>}
  translate <3.5,.1,-16>
}                                                                                                     
torus
{
  .35
  .2
  pigment {rgbf <1,.8,.3,.1>}
  translate <3.5,.5,-16>
}
torus
{
  .35
  .2
  pigment {rgbf <1,1,.3,.1>}
  translate <3.5,.9,-16>
}
torus
{
  .35
  .2
  pigment {rgbf <.3,1,.3,.1>}
  translate <3.5,1.3,-16>
}
torus
{
  .35
  .2
  pigment {rgbf <.3,1,1,.1>}
  translate <3.5,1.7,-16>
}
torus
{
  .35
  .2
  pigment {rgbf <.3,.3,1,.1>}
  translate <3.5,2.1,-16>
}
torus
{
  .35
  .2
  pigment {rgbf <1,.3,1,.1>}
  translate <3.5,2.5,-16>
}
//
torus
{
  .35
  .2
  pigment {rgbf <1,.3,.3,.1>}
  /*translate <3.5,-.3,-17>*/
  translate <3.5,2.5,-17>
}  
torus
{
  .35
  .2
  pigment {rgbf <1,.6,.3,.1>}
  /*translate <3.5,.1,-17>*/
  translate <3.5,2.1,-17>
}                                                                                                     
torus
{
  .35
  .2
  pigment {rgbf <1,.8,.3,.1>}
  /*translate <3.5,.5,-17>*/
  translate <3.5,1.7,-17>
}
torus
{
  .35
  .2
  pigment {rgbf <1,1,.3,.1>}
  /*translate <3.5,.9,-17>*/
  translate <3.5,1.3,-17>
}
torus
{
  .35
  .2
  pigment {rgbf <.3,1,.3,.1>}
  /*translate <3.5,1.3,-17>*/
  translate <3.5,.9,-17>
}
torus
{
  .35
  .2
  pigment {rgbf <.3,1,1,.1>}
  /*translate <3.5,1.7,-17>*/
  translate <3.5,.5,-17>
}
torus
{
  .35
  .2
  pigment {rgbf <.3,.3,1,.1>}
  /*translate <3.5,2.1,-17>*/
  translate <3.5,.1,-17>
}
torus
{
  .35
  .2
  pigment {rgbf <1,.3,1,.1>}
  /*translate <3.5,2.5,-17>*/
  translate <3.5,-.3,-17>
}
text {
  ttf             
  "crystal.ttf",  
  "FLOATIES",      
  .1,              
  0               
  pigment {rgb <0,0,0>}
  translate <.5,3,-15.2>
}
text {
  ttf             
  "crystal.ttf",  
  "$1 ea.",      
  .1,              
  0               
  pigment {rgb <0,0,0>}
  translate <.25,2,-15.2>
}
//
//
// Cups
//
//
union
{
box
{
  <-2,-.2,-2>
  <1.5,-.25,2>
  pigment {rgb <.3,.2,.2>}
}
difference
{
box
{
  <-1.5,-.25,-1.5>
  <1,-.35,1.5>
  pigment {rgb <.3,.2,.2>}
}
box
{
  <-1.4,-.25,1.4>
  <.9,-.36,-1.4>
  pigment {rgb <.3,.2,.2>}
}
}
box
{
  <-1.4,-.25,1.4>
  <-1.2,-.49999,1.2>
  pigment {rgb <.3,.2,.2>}
}
box
{
  <.7,-.25,-1.4>
  <.9,-.49999,-1.2>
  pigment {rgb <.3,.2,.2>}
}
box
{
  <-1.4,-.25,-1.4>
  <-1.2,-.49999,-1.2>
  pigment {rgb <.3,.2,.2>}
}
box
{
  <.7,-.25,1.4>
  <.9,-.49999,1.2>
  pigment {rgb <.3,.2,.2>}
}    
difference
{
cylinder
{
  <1,-.2,-1>
  <1,.2,-1>
  .25
  pigment {rgb <1,1,.9>}
}
cylinder
{
  <1,-.19,-1>
  <1,.21,-1>
  .24
  pigment {rgb <1,1,.9>}
}
}
difference
{
torus
{
  .125
  .025
  rotate <0,0,90>
  translate <1,0,-.675>
  pigment {rgb <1,1,.9>}
}
cylinder
{
  <1,-.19,-1>
  <1,.21,-1>
  .24
  pigment {rgb <1,1,.9>}
}
}
union
{
difference
{
cylinder
{
  <1,-.2,-1>
  <1,.2,-1>
  .25
  pigment {rgb <1,1,.9>}
}
cylinder
{
  <1,-.19,-1>
  <1,.21,-1>
  .24
  pigment {rgb <1,1,.9>}
}
}
difference
{
torus
{
  .125
  .025
  rotate <0,0,90>
  translate <1,0,-.675>
  pigment {rgb <1,1,.9>}
}
cylinder
{
  <1,-.19,-1>
  <1,.21,-1>
  .24
  pigment {rgb <1,1,.9>}
}
}
translate <0,0,1>
}
union
{
difference
{
cylinder
{
  <1,-.2,-1>
  <1,.2,-1>
  .25
  pigment {rgb <1,1,.9>}
}
cylinder
{
  <1,-.19,-1>
  <1,.21,-1>
  .24
  pigment {rgb <1,1,.9>}
}
}
difference
{
torus
{
  .125
  .025
  rotate <0,0,90>
  translate <1,0,-.675>
  pigment {rgb <1,1,.9>}
}
cylinder
{
  <1,-.19,-1>
  <1,.21,-1>
  .24
  pigment {rgb <1,1,.9>}
}
}
translate <0,0,2>
}
difference
{
cone
{
  <0,-.2,-1>.2
  <0,.45,-1>.295
  pigment {rgbf <1,1,1,.875>}
}
cone
{
  <0,-.175,-1>.175
  <0,.451,-1>.27
  pigment {rgbf <1,1,1,.875>}
}
}
difference
{
cone
{
  <0,-.2,-1>.2
  <0,.45,-1>.295
  pigment {rgbf <1,1,1,.875>}
}
cone
{
  <0,-.175,-1>.175
  <0,.451,-1>.27
  pigment {rgbf <1,1,1,.875>}
}
translate <0,0,1>
}
difference
{
cone
{
  <0,-.2,-1>.2
  <0,.45,-1>.295
  pigment {rgbf <1,1,1,.875>}
}
cone
{
  <0,-.175,-1>.175
  <0,.451,-1>.27
  pigment {rgbf <1,1,1,.875>}
}
translate <0,0,2>
}
difference
{
cone
{
  <0,-.2,-1>.2
  <0,.45,-1>.295
  pigment {rgbf <1,1,1,.875>}
}
cone
{
  <0,-.175,-1>.175
  <0,.451,-1>.27
  pigment {rgbf <1,1,1,.875>}
}
translate <-1,0,0>
}
difference
{
cone
{
  <0,-.2,-1>.2
  <0,.45,-1>.295
  pigment {rgbf <1,1,1,.875>}
}
cone
{
  <0,-.175,-1>.175
  <0,.451,-1>.27
  pigment {rgbf <1,1,1,.875>}
}
translate <-1,0,2>
}
union
{
difference
{
cylinder
{
  <1,-.2,-1>
  <1,.2,-1>
  .25
  pigment {rgb <1,1,.9>}
}
cylinder
{
  <1,-.19,-1>
  <1,.21,-1>
  .24
  pigment {rgb <1,1,.9>}
}
}
difference
{
torus
{
  .125
  .025
  rotate <0,0,90>
  translate <1,0,-.675>
  pigment {rgb <1,1,.9>}
}
cylinder
{
  <1,-.19,-1>
  <1,.21,-1>
  .24
  pigment {rgb <1,1,.9>}
}
}
translate <-2,0,1>
}  
translate <-2.99999,0,-22.99999>
}
text {
  ttf             
  "crystal.ttf",  
  "CUPS",      
  .1,              
  0               
  pigment {rgb <0,0,0>}
  rotate <0,180,0>
  translate <-2,3,-24.8>
}
text {
  ttf             
  "crystal.ttf",  
  "$5 ea.",      
  .1,              
  0               
  pigment {rgb <0,0,0>}
  rotate <0,180,0>
  translate <-2,2,-24.8>
}
//
//
// Books
//
//
union
{
box
{
  <0,-.49999,-.75>
  <1,-.3,.75>
  pigment {rgb <1,0,0>}
}
box
{
  <0,-.1,-.75>
  <1,-.3,.75>
  pigment {rgb <1,.5,0>}
}
box
{
  <0,-.1,-.75>
  <1,.1,.75>
  pigment {rgb <1,1,0>}
}
box
{
  <0,.3,-.75>
  <1,.1,.75>
  pigment {rgb <0,1,0>}
}
box
{
  <0,.3,-.75>
  <1,.5,.75>
  pigment {rgb <0,0,1>}
}

box
{
  <0,.7,-.75>
  <1,.5,.75>
  pigment {rgb <1,0,1>}
}
box
{
  <-.1,-.49999,-.75>
  <-1.1,-.3,.75>
  pigment {rgb <1,0,0>}
}
box
{
  <-.1,-.1,-.75>
  <-1.1,-.3,.75>
  pigment {rgb <1,.5,0>}
}
box
{
  <-.1,-.1,-.75>
  <-1.1,.1,.75>
  pigment {rgb <1,1,0>}
}
box
{
  <-.1,.3,-.75>
  <-1.1,.1,.75>
  pigment {rgb <0,1,0>}
}
box
{
  <-.1,.3,-.75>
  <-1.1,.5,.75>
  pigment {rgb <0,0,1>}
}
box
{
  <-.1,.7,-.75>
  <-1.1,.5,.75>
  pigment {rgb <1,0,1>}
}  
translate <3.5,0,-24>
}
text {
  ttf             
  "crystal.ttf",  
  "$2 ea.",      
  .1,              
  0               
  pigment {rgb <0,0,0>}
  rotate <0,180,0>
  translate <4.9,2,-24.8>
}
text {
  ttf             
  "crystal.ttf",  
  "BOOKS",      
  .1,              
  0               
  pigment {rgb <0,0,0>}
  rotate <0,180,0>
  translate <4.9,3,-24.8>
}
//
//
// Orange House
//
//
union
{
union
{
union
{
box
{
  <-1.5,3,5.1>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-5,9.5,5.1>
  <5,3,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <1.5,3,5.1>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
/*
box
{
  <-4.9,9.5,15>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
*/
box
{
  <-4.9,.5,15>
  <-5,2.5,11>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,9>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,15>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,9.5,15>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,9.5,15>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <5,9.5,15>
  <-5,-.5,14.9>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,-.49,14.9>
  <-4.9,-.49999,5.1>
  pigment {rgb <1,.5,0>}
}
difference
{
box
{
  <4.99,9.75,14.99>
  <-4.99,9.5,5.11>
  pigment {rgb <1,.5,0>}
}
box
{
  <-3.1,10,14.9>
  <-.1,9,12>
  pigment {rgb <1,.5,0>}
}
}  
box
{
  <-4.9,-.49999,12>
  <1.9,9.49999,11.9>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <1.9,-.49999,12>
  <1.8,-.29999,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <1.7,-.09999,12>
  <1.8,-.29999,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <1.7,-.09999,12>
  <1.6,.111111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <1.5,.311111,12>
  <1.6,.111111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <1.5,.311111,12>
  <1.4,.511111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <1.3,.711111,12>
  <1.4,.511111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <1.3,.711111,12>
  <1.2,.911111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <1.1,1.111111,12>
  <1.2,.911111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <1,1.111111,12>
  <1.1,1.311111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <1,1.511111,12>
  <.9,1.311111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <.8,1.511111,12>
  <.9,1.711111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <.8,1.911111,12>
  <.7,1.711111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <.6,1.911111,12>
  <.7,2.111111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <.6,2.311111,12>
  <.5,2.111111,14.999>
  pigment {rgb <1,.5,0>}
} 
box
{
  <.4,2.311111,12>
  <.5,2.511111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <.4,2.711111,12>
  <.3,2.511111,14.999>
  pigment {rgb <1,.5,0>}
} 
box
{
  <.2,2.711111,12>
  <.3,2.911111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <.2,3.111111,12>
  <.1,2.911111,14.999>
  pigment {rgb <1,.5,0>}
} 
box
{
  <0,3.111111,12>
  <.1,3.311111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <0,3.511111,12>
  <-.1,3.311111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-.2,3.511111,12>
  <-.1,3.711111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-.2,3.911111,12>
  <-.3,3.711111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-.4,3.911111,12>
  <-.3,4.111111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-.4,4.311111,12>
  <-.5,4.111111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-.6,4.311111,12>
  <-.5,4.511111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-.6,4.711111,12>
  <-.7,4.511111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-.8,4.711111,12>
  <-.7,4.911111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-.8,5.111111,12>
  <-.9,4.911111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-1,5.111111,12>
  <-.9,5.311111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-1,5.511111,12>
  <-1.1,5.311111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-1.2,5.511111,12>
  <-1.1,5.711111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-1.2,5.911111,12>
  <-1.3,5.711111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-1.4,5.911111,12>
  <-1.3,6.111111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-1.4,6.311111,12>
  <-1.5,6.111111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-1.6,6.311111,12>
  <-1.5,6.511111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-1.6,6.711111,12>
  <-1.7,6.511111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-1.8,6.711111,12>
  <-1.7,6.911111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-1.8,7.111111,12>
  <-1.9,6.911111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-2,7.111111,12>
  <-1.9,7.311111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-2,7.511111,12>
  <-2.1,7.311111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-2.2,7.511111,12>
  <-2.1,7.711111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-2.2,7.911111,12>
  <-2.3,7.711111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-2.4,7.911111,12>
  <-2.3,8.111111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-2.4,8.311111,12>
  <-2.5,8.111111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-2.6,8.311111,12>
  <-2.5,8.511111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-2.6,8.711111,12>
  <-2.7,8.511111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-2.8,8.711111,12>
  <-2.7,8.911111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-2.8,9.111111,12>
  <-2.9,8.911111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-3,9.111111,12>
  <-2.9,9.311111,14.999>
  pigment {rgb <1,.5,0>}
}
box
{
  <-3,9.5,12>
  <-3.1,9.311111,14.999>
  pigment {rgb <1,.5,0>}
}
difference
{
box
{
  <5,9.5,15>
  <-5,19.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,50,14.9>
  <-4.9,-50,5.1>
  pigment {rgb <1,.99999,.9>}
}
}
box
{
  <6,19.75,16>
  <-6,19.5,4>
  pigment {rgb <1,.5,0>}
}  
//
//
// Door
//
//
box
{  
  <-1.5,3,5.1>
  <-1,-.49999,5>
  pigment {rgb <1,.5,0>}
}
box
{  
  <1.5,3,5.1>
  <1,-.49999,5>
  pigment {rgb <1,.5,0>}
}
box
{  
  <-1.5,3,5.1>
  <1.5,2.5,5>
  pigment {rgb <1,.5,0>}
}
box
{  
  <-1.5,.5,5.1>
  <1.5,-.49999,5>
  pigment {rgb <1,.5,0>}
}
cylinder
{
  <-.8,0,5.2>
  <-.8,0,4.9>
  .2
  pigment {rgb <1,1,0>}
}
box
{
  <-1,.5,5>
  <1,2.5,5.1>
  pigment {rgbf <.7,.9,1,.775>}
}
//window
box
{
  <-5,.5,11>
  <-4.9,2.5,9>
  pigment {rgbf <.7,.9,1,.775>}
}
rotate <0,90,0>
translate <10,0,-10>
}
// Orange House's Downstairs Light
//                                                                                   Orange House's Downstairs Light:
                                                                                                                     //*
light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0 
  translate <17,9.4,-10>
}
                                                                                                                     //*/

//                                                                                   Orange House's Hall Light:
                                                                                                                     //*
light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0 
  translate <24,9.4,-13>
}
                                                                                                                     //*/
// Orange House's Upstairs Light
//                                                                                   Orange House's Upstairs Light:
                                                                                                                     //*
light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0 
  translate <20,19.4,-10>
}
rotate <0,180,0>
translate <-20,0,0>
}
union
{
//
//
// Plant
//
//
union
{
torus
{
  .75
  .1
  translate<0,1,0>
  pigment {rgb <1,.45,.45>}
}
sphere
{
  <0,.25,0>
  .75
  pigment {rgb <1,.45,.45>}
}
difference
{
cylinder
{
  <0,.25,0>
  <0,1,0>
  .75
  pigment {rgb <1,.45,.45>}
}
cylinder
{
  <0,3,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
}
cylinder
{
  <0,1,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
cylinder
{
  <0,1,0>
  <0,3,0>
  .1
  pigment {rgb <.5,.4,.4>}
}
sphere
{
  <0,3,0>
  1
  pigment {rgb <0,.75,0>}
}
translate <20.5,0,-6.5>
}
//
//
// Bed in Orange house downstairs
//
//
union
{
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <-4,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <-4.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <-4,.75,11>
  <-4,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <-4,.75,14>
  <-4,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <0,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <3.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <0,.75,11>
  <0,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <0,.75,14>
  <0,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}  
box
{
  <0,0,14>
  <-4,-.2,11>
  pigment {rgb <.7,.6,.6>}
}
box
{
  <-.1,-.1,13.9>
  <-3.9,.5,11.1>
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.75,11.75>
  <-3,.75,13.25>
  .5
  pigment {rgb <1,.5,0>}
}
sphere
{
  <-3,.75,11.75>
  .5
  pigment {rgb <1,.5,0>}
}
sphere
{
  <-3,.75,13.25>
  .5
  pigment {rgb <1,.5,0>}
}
cylinder
{
  <-2.45,.5,14>
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}  
cylinder
{
  <-2.45,.5,11>
  <-2.45,-1,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,13>
  .05
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-2.45,.5,13>
  <-2.45,-1,13>
  .05
  pigment {rgb <1,1,1>}
}
difference
{
  box
  {
    <-2.45,.51,14>
    <.01,-1,10.99>
    pigment {rgb <1,.5,0>}
  }
  box
  {
    <-2.45,.5,13.99>
    <0,-1,11>
    pigment {rgb <1,.5,0>}
  }
}
translate <19.575,0,-19.575>
}
//
//
// Bed in Orange house upstairs
//
//
union
{
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <-4,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <-4.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <-4,.75,11>
  <-4,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <-4,.75,14>
  <-4,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <0,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <3.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <0,.75,11>
  <0,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <0,.75,14>
  <0,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}  
box
{
  <0,0,14>
  <-4,-.2,11>
  pigment {rgb <.7,.6,.6>}
}
box
{
  <-.1,-.1,13.9>
  <-3.9,.5,11.1>
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.75,11.75>
  <-3,.75,13.25>
  .5
  pigment {rgb <1,.5,0>}
}
sphere
{
  <-3,.75,11.75>
  .5
  pigment {rgb <1,.5,0>}
}
sphere
{
  <-3,.75,13.25>
  .5
  pigment {rgb <1,.5,0>}
}
cylinder
{
  <-2.45,.5,14>
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}  
cylinder
{
  <-2.45,.5,11>
  <-2.45,-1,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,13>
  .05
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-2.45,.5,13>
  <-2.45,-1,13>
  .05
  pigment {rgb <1,1,1>}
}
difference
{
  box
  {
    <-2.45,.51,14>
    <.01,-1,10.99>
    pigment {rgb <1,.5,0>}
  }
  box
  {
    <-2.45,.5,13.99>
    <0,-1,11>
    pigment {rgb <1,.5,0>}
  }
}
translate <19.575,10,-19.575>
}
//
//
// Other Table
//
//
union
{
box
{
  <-4.9,.5,5.1>
  <-2,.3,8>
  pigment {rgb <.4,.3,.3>}
}
difference
{
box 
{
  <-4.75,.3,5.25>
  <-2.25,.1,7.75>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,5.35>
  <-2.35,0,7.65>
  pigment {rgb <.4,.3,.3>}
} 
}
box 
{
  <-4.65,.3,5.35>
  <-4.45,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,7.45>
  <-4.45,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.35,.3,5.35>
  <-2.55,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.55,.3,7.45>
  <-2.35,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
translate <20,10,-19.575>
}
//
// Glass of Water
//
union
{
difference
{
cone
{
  <-3.75,.50001,10.25>.1
  <-3.75,1,10.25>.15
  pigment {rgbf <1,1,1,.6>}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,1.00001,10.25>.095
  pigment {rgbf <1,1,1,.6>}
}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,.75,10.25>.08
  pigment {rgbf <.5,.8,1,.6>}
}
translate <19.575,10,-23.425>
}
//
// Cup of Coffee
//
union
{
difference
{
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.51,6>
  <-3,1.01,6>
  .24
  pigment {rgb <1,1,1>}
}  
} 
cylinder
{
  <-3,.51,6>
  <-3,.76,6>
  .24
  pigment {rgb <.5,.4,.4>}
}
difference
{
torus
{
  .1
  .05
  pigment {rgb <1,1,1>}
  rotate <90,0,0>
  translate <-2.75,.75,6>
}
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
}
translate <19.575,10,-19.575>
}
//
//
// Other Table
//
//
union
{
box
{
  <-4.9,.5,5.1>
  <-2,.3,8>
  pigment {rgb <.4,.3,.3>}
}
difference
{
box 
{
  <-4.75,.3,5.25>
  <-2.25,.1,7.75>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,5.35>
  <-2.35,0,7.65>
  pigment {rgb <.4,.3,.3>}
} 
}
box 
{
  <-4.65,.3,5.35>
  <-4.45,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,7.45>
  <-4.45,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.35,.3,5.35>
  <-2.55,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.55,.3,7.45>
  <-2.35,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
translate <20,0,-19.575>
}
//
// Glass of Water
//
union
{
difference
{
cone
{
  <-3.75,.50001,10.25>.1
  <-3.75,1,10.25>.15
  pigment {rgbf <1,1,1,.6>}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,1.00001,10.25>.095
  pigment {rgbf <1,1,1,.6>}
}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,.75,10.25>.08
  pigment {rgbf <.5,.8,1,.6>}
}
translate <19.575,0,-23.425>
}
//
// Cup of Coffee
//
union
{
difference
{
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.51,6>
  <-3,1.01,6>
  .24
  pigment {rgb <1,1,1>}
}  
} 
cylinder
{
  <-3,.51,6>
  <-3,.76,6>
  .24
  pigment {rgb <.5,.4,.4>}
}
difference
{
torus
{
  .1
  .05
  pigment {rgb <1,1,1>}
  rotate <90,0,0>
  translate <-2.75,.75,6>
}
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
}
translate <19.575,0,-19.575>
}
//
//
// Plant
//
//
union
{
torus
{
  .75
  .1
  translate<0,1,0>
  pigment {rgb <1,.45,.45>}
}
sphere
{
  <0,.25,0>
  .75
  pigment {rgb <1,.45,.45>}
}
difference
{
cylinder
{
  <0,.25,0>
  <0,1,0>
  .75
  pigment {rgb <1,.45,.45>}
}
cylinder
{
  <0,3,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
}
cylinder
{
  <0,1,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
cylinder
{
  <0,1,0>
  <0,3,0>
  .1
  pigment {rgb <.5,.4,.4>}
}
sphere
{
  <0,3,0>
  1
  pigment {rgb <0,.75,0>}
}
translate <22.75,10,-13.5>
}
//
//
// Bookshelf with Books
//
//
union
{
difference
{
box
{
  <5,3.8,12>
  <3,-.49,8>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,3.6,11.8>
  <0,2.6,8.2>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,2.4,11.8>
  <0,1.4,8.2>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,.2,11.8>
  <0,1.2,8.2>
  pigment {rgb <.45,.35,.35>}
}
}
box
{
  
  <4.5,.2,11.7>
  <3,1.2,11.4>
  pigment {rgb <0,0,1>}
}
box
{
  
  <.75,-.5,.15>
  <-.75,.5,-.15>
  pigment {rgb <1,0,0>}
  rotate <22.5,0,0>
  translate <3.75,.7,11.15>
}
box
{
  <4.5,1.4,10.5>
  <3,1.7,9.5>
  pigment {rgb <0,1,0>}
}
translate <16.75,0,-19.575>
}
rotate <0,180,0>
translate <-20,0,0>
}
translate <40,0,-10>
rotate <0,90,0>
rotate <0,-90,0>
translate <-20,0,-20>
}
//
//
// Pikachu #7
//
//
object
{
  PIKACHU 
  rotate <0,-90,0>
  translate <2,0,-16>
}
//
//
// Pikachu #8
//
//
object
{
  PIKACHU
  rotate <0,90,0>
  translate <-30.2,0,-54>
}
torus
{
  .35
  .2
  pigment {rgbf <1,.8,.3,.1>}
  translate <-31,-.5,-54>
}
//
//
// Purple House
//
//
union
{
union
{
box
{
  <-1.5,3,5.1>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-5,9.5,5.1>
  <5,3,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <1.5,3,5.1>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
//box
//{
//  <-4.9,9.5,15>
//  <-5,-.5,5>
//  pigment {rgb <1,.99999,.9>}
//}
box
{
  <-4.9,.5,15>
  <-5,2.5,11>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,9>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,15>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,9.5,15>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,9.5,15>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <5,9.5,15>
  <-5,-.5,14.9>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,-.49,14.9>
  <-4.9,-.49999,5.1>
  pigment {rgb <1,0,1>}
}
box
{
  <6,9.75,16>
  <-6,9.5,4>
  pigment {rgb <1,0,1>}
} 
//
//
// Door
//
//
box
{  
  <-1.5,3,5.1>
  <-1,-.49999,5>
  pigment {rgb <1,0,1>}
}
box
{  
  <1.5,3,5.1>
  <1,-.49999,5>
  pigment {rgb <1,0,1>}
}
box
{  
  <-1.5,3,5.1>
  <1.5,2.5,5>
  pigment {rgb <1,0,1>}
}
box
{  
  <-1.5,.5,5.1>
  <1.5,-.49999,5>
  pigment {rgb <1,0,1>}
}
cylinder
{
  <-.8,0,5.2>
  <-.8,0,4.9>
  .2
  pigment {rgb <1,1,0>}
}
box
{
  <-1,.5,5>
  <1,2.5,5.1>
  pigment {rgbf <.7,.9,1,.775>}
}
//window
box
{
  <-5,.5,11>
  <-4.9,2.5,9>
  pigment {rgbf <.7,.9,1,.775>}
}
rotate <0,90,0>
translate <10,0,-30>
}
// Purple House's Light
//                                                                                   Purple House's Light:
                                                                                                                     //*
light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0 
  translate <20,9.4,-30>
}
                                                                                                                     //*/
                                                                                                                     
//                                                                                   You know the drill. Down.                                  
//
//
// Lamp/Table
//
//
union
{
//                                                                                   Purple House's Lamp:
                                                                                                         /*

light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0  
  translate <0,1.75,0>
}
                                                                                                         */                                                                                                         
  
//                                                                                   Go a long way down for the next light.
box
{
  <1.5,0,1.5>
  <-1.5,-.2,-1.5>
  pigment {rgb <.9,.6,.6>}
}
difference
{
box
{
  <.95,-.2,.95>
  <-.95,-.5,-.95>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <.9,-.2,.9>
  <-.9,-.5,-.9>
}
}
box
{
  <.9,-.2,.9>
  <.6,-1.2,.6>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <.9,-.2,-.9>
  <.6,-1.2,-.6>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <-.9,-.2,.9>
  <-.6,-1.2,.6>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <-.9,-.2,-.9>
  <-.6,-1.2,-.6>
  pigment {rgb <.9,.6,.6>}
}
difference
{
sphere
{
  <0,0,0>
  .5
  pigment {rgb <1,1,0>}
}
box
{
  <1,0,1>                                      
  <-1,-1,-1>                                 
}                                           
}
cylinder
{
  <0,0,0>
  <0,1.5,0>
  .2
  pigment {rgb <1,1,0>}
}
difference
{
cone
{
  <0,1,0>.8
  <0,2.25,0>.6
  pigment {rgbf <1,1,1,.05>}
}
cone
{
  <0,.75,0>.7
  <0,2.5,0>.5
  pigment {rgbf <1,1,1,1>}
}    
}
translate <3.5,.7,13.5>
translate <19.575,0,-40.25>
}
//
//
// Bookshelf with Books
//
//
union
{
difference
{
box
{
  <5,3.8,12>
  <3,-.49,8>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,3.6,11.8>
  <0,2.6,8.2>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,2.4,11.8>
  <0,1.4,8.2>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,.2,11.8>
  <0,1.2,8.2>
  pigment {rgb <.45,.35,.35>}
}
}
box
{
  
  <4.5,.2,11.7>
  <3,1.2,11.4>
  pigment {rgb <0,0,1>}
}
box
{
  
  <.75,-.5,.15>
  <-.75,.5,-.15>
  pigment {rgb <1,0,0>}
  rotate <22.5,0,0>
  translate <3.75,.7,11.15>
}
box
{
  <4.5,1.4,10.5>
  <3,1.7,9.5>
  pigment {rgb <0,1,0>}
}
translate <19.575,0,-40.5>
}
//
//
// Plant
//
//
union
{
torus
{
  .75
  .1
  translate<0,1,0>
  pigment {rgb <1,.45,.45>}
}
sphere
{
  <0,.25,0>
  .75
  pigment {rgb <1,.45,.45>}
}
difference
{
cylinder
{
  <0,.25,0>
  <0,1,0>
  .75
  pigment {rgb <1,.45,.45>}
}
cylinder
{
  <0,3,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
}
cylinder
{
  <0,1,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
cylinder
{
  <0,1,0>
  <0,3,0>
  .1
  pigment {rgb <.5,.4,.4>}
}
sphere
{
  <0,3,0>
  1
  pigment {rgb <0,.75,0>}
}
translate <23,0,-33.75>
}
//
//
// Bed in purple house
//
//
union
{
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <-4,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <-4.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <-4,.75,11>
  <-4,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <-4,.75,14>
  <-4,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <0,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <3.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <0,.75,11>
  <0,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <0,.75,14>
  <0,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}  
box
{
  <0,0,14>
  <-4,-.2,11>
  pigment {rgb <.7,.6,.6>}
}
box
{
  <-.1,-.1,13.9>
  <-3.9,.5,11.1>
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.75,11.75>
  <-3,.75,13.25>
  .5
  pigment {rgb <1,0,1>}
}
sphere
{
  <-3,.75,11.75>
  .5
  pigment {rgb <1,0,1>}
}
sphere
{
  <-3,.75,13.25>
  .5
  pigment {rgb <1,0,1>}
}
cylinder
{
  <-2.45,.5,14>
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}  
cylinder
{
  <-2.45,.5,11>
  <-2.45,-1,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,13>
  .05
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-2.45,.5,13>
  <-2.45,-1,13>
  .05
  pigment {rgb <1,1,1>}
}
difference
{
  box
  {
    <-2.45,.51,14>
    <.01,-1,10.99>
    pigment {rgb <1,0,1>}
  }
  box
  {
    <-2.45,.5,13.99>
    <0,-1,11>
    pigment {rgb <1,0,1>}
  }
}
translate <19.575,0,-39.575>
}
//
//
// Other Table
//
//
union
{
union
{
box
{
  <-4.9,.5,5.1>
  <-2,.3,8>
  pigment {rgb <.4,.3,.3>}
}
difference
{
box 
{
  <-4.75,.3,5.25>
  <-2.25,.1,7.75>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,5.35>
  <-2.35,0,7.65>
  pigment {rgb <.4,.3,.3>}
} 
}
box 
{
  <-4.65,.3,5.35>
  <-4.45,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,7.45>
  <-4.45,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.35,.3,5.35>
  <-2.55,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.55,.3,7.45>
  <-2.35,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
translate <20,0,-19.575>
}
//
// Glass of Water
//
union
{
difference
{
cone
{
  <-3.75,.50001,10.25>.1
  <-3.75,1,10.25>.15
  pigment {rgbf <1,1,1,.6>}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,1.00001,10.25>.095
  pigment {rgbf <1,1,1,.6>}
}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,.75,10.25>.08
  pigment {rgbf <.5,.8,1,.6>}
}
translate <19.575,0,-23.425>
}
//
// Cup of Coffee
//
union
{
difference
{
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.51,6>
  <-3,1.01,6>
  .24
  pigment {rgb <1,1,1>}
}  
} 
cylinder
{
  <-3,.51,6>
  <-3,.76,6>
  .24
  pigment {rgb <.5,.4,.4>}
}
difference
{
torus
{
  .1
  .05
  pigment {rgb <1,1,1>}
  rotate <90,0,0>
  translate <-2.75,.75,6>
}
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
}
translate <19.575,0,-19.575>
}
translate <.25,0,-20>
}
translate <-10,0,40> 
rotate <0,-90,0>
translate <10,0,-10>
rotate <0,-90,0>
translate <-15,0,-40>
}
//
//
// Cyan House
//
//
union
{
union
{
box
{
  <-1.5,3,5.1>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-5,9.5,5.1>
  <5,3,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <1.5,3,5.1>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
//box
//{
//  <-4.9,9.5,15>
//  <-5,-.5,5>
//  pigment {rgb <1,.99999,.9>}
//}
box
{
  <-4.9,.5,15>
  <-5,2.5,11>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,9>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,15>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,9.5,15>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,9.5,15>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <5,9.5,15>
  <-5,-.5,14.9>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,-.49,14.9>
  <-4.9,-.49999,5.1>
  pigment {rgb <0,1,1>}
}
box
{
  <6,9.75,16>
  <-6,9.5,4>
  pigment {rgb <0,1,1>}
} 
//
//
// Door
//
//
box
{  
  <-1.5,3,5.1>
  <-1,-.49999,5>
  pigment {rgb <0,1,1>}
}
box
{  
  <1.5,3,5.1>
  <1,-.49999,5>
  pigment {rgb <0,1,1>}
}
box
{  
  <-1.5,3,5.1>
  <1.5,2.5,5>
  pigment {rgb <0,1,1>}
}
box
{  
  <-1.5,.5,5.1>
  <1.5,-.49999,5>
  pigment {rgb <0,1,1>}
}
cylinder
{
  <-.8,0,5.2>
  <-.8,0,4.9>
  .2
  pigment {rgb <1,1,0>}
}
box
{
  <-1,.5,5>
  <1,2.5,5.1>
  pigment {rgbf <.7,.9,1,.775>}
}
//window
box
{
  <-5,.5,11>
  <-4.9,2.5,9>
  pigment {rgbf <.7,.9,1,.775>}
}
rotate <0,90,0>
translate <10,0,-30>
}
// Cyan House's Light
//                                                                                   Cyan House's Light:
                                                                                                                     //*
light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0 
  translate <20,9.4,-30>
}
                                                                                                                     //*/
                                                                                                                     
//                                                                                   You know the drill. Down.                                  
//
//
// Lamp/Table
//
//
union
{
//                                                                                   Cyan House's Lamp:
                                                                                                         /*

light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0  
  translate <0,1.75,0>
}
                                                                                                         */                                                                                                         
  
//                                                                                   Go a long way down for the next light.
box
{
  <1.5,0,1.5>
  <-1.5,-.2,-1.5>
  pigment {rgb <.9,.6,.6>}
}
difference
{
box
{
  <.95,-.2,.95>
  <-.95,-.5,-.95>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <.9,-.2,.9>
  <-.9,-.5,-.9>
}
}
box
{
  <.9,-.2,.9>
  <.6,-1.2,.6>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <.9,-.2,-.9>
  <.6,-1.2,-.6>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <-.9,-.2,.9>
  <-.6,-1.2,.6>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <-.9,-.2,-.9>
  <-.6,-1.2,-.6>
  pigment {rgb <.9,.6,.6>}
}
difference
{
sphere
{
  <0,0,0>
  .5
  pigment {rgb <1,1,0>}
}
box
{
  <1,0,1>                                      
  <-1,-1,-1>                                 
}                                           
}
cylinder
{
  <0,0,0>
  <0,1.5,0>
  .2
  pigment {rgb <1,1,0>}
}
difference
{
cone
{
  <0,1,0>.8
  <0,2.25,0>.6
  pigment {rgbf <1,1,1,.05>}
}
cone
{
  <0,.75,0>.7
  <0,2.5,0>.5
  pigment {rgbf <1,1,1,1>}
}    
}
translate <3.5,.7,13.5>
translate <19.575,0,-40.25>
}
//
//
// Bookshelf with Books
//
//
union
{
difference
{
box
{
  <5,3.8,12>
  <3,-.49,8>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,3.6,11.8>
  <0,2.6,8.2>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,2.4,11.8>
  <0,1.4,8.2>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,.2,11.8>
  <0,1.2,8.2>
  pigment {rgb <.45,.35,.35>}
}
}
box
{
  
  <4.5,.2,11.7>
  <3,1.2,11.4>
  pigment {rgb <0,0,1>}
}
box
{
  
  <.75,-.5,.15>
  <-.75,.5,-.15>
  pigment {rgb <1,0,0>}
  rotate <22.5,0,0>
  translate <3.75,.7,11.15>
}
box
{
  <4.5,1.4,10.5>
  <3,1.7,9.5>
  pigment {rgb <0,1,0>}
}
translate <19.575,0,-40.5>
}
//
//
// Plant
//
//
union
{
torus
{
  .75
  .1
  translate<0,1,0>
  pigment {rgb <1,.45,.45>}
}
sphere
{
  <0,.25,0>
  .75
  pigment {rgb <1,.45,.45>}
}
difference
{
cylinder
{
  <0,.25,0>
  <0,1,0>
  .75
  pigment {rgb <1,.45,.45>}
}
cylinder
{
  <0,3,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
}
cylinder
{
  <0,1,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
cylinder
{
  <0,1,0>
  <0,3,0>
  .1
  pigment {rgb <.5,.4,.4>}
}
sphere
{
  <0,3,0>
  1
  pigment {rgb <0,.75,0>}
}
translate <23,0,-33.75>
}
//
//
// Bed in cyan house
//
//
union
{
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <-4,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <-4.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <-4,.75,11>
  <-4,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <-4,.75,14>
  <-4,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <0,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <3.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <0,.75,11>
  <0,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <0,.75,14>
  <0,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}  
box
{
  <0,0,14>
  <-4,-.2,11>
  pigment {rgb <.7,.6,.6>}
}
box
{
  <-.1,-.1,13.9>
  <-3.9,.5,11.1>
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.75,11.75>
  <-3,.75,13.25>
  .5
  pigment {rgb <0,1,1>}
}
sphere
{
  <-3,.75,11.75>
  .5
  pigment {rgb <0,1,1>}
}
sphere
{
  <-3,.75,13.25>
  .5
  pigment {rgb <0,1,1>}
}
cylinder
{
  <-2.45,.5,14>
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}  
cylinder
{
  <-2.45,.5,11>
  <-2.45,-1,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,13>
  .05
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-2.45,.5,13>
  <-2.45,-1,13>
  .05
  pigment {rgb <1,1,1>}
}
difference
{
  box
  {
    <-2.45,.51,14>
    <.01,-1,10.99>
    pigment {rgb <0,1,1>}
  }
  box
  {
    <-2.45,.5,13.99>
    <0,-1,11>
    pigment {rgb <0,1,1>}
  }
}
translate <19.575,0,-39.575>
}
//
//
// Other Table
//
//
union
{
union
{
box
{
  <-4.9,.5,5.1>
  <-2,.3,8>
  pigment {rgb <.4,.3,.3>}
}
difference
{
box 
{
  <-4.75,.3,5.25>
  <-2.25,.1,7.75>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,5.35>
  <-2.35,0,7.65>
  pigment {rgb <.4,.3,.3>}
} 
}
box 
{
  <-4.65,.3,5.35>
  <-4.45,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,7.45>
  <-4.45,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.35,.3,5.35>
  <-2.55,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.55,.3,7.45>
  <-2.35,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
translate <20,0,-19.575>
}
//
// Glass of Water
//
union
{
difference
{
cone
{
  <-3.75,.50001,10.25>.1
  <-3.75,1,10.25>.15
  pigment {rgbf <1,1,1,.6>}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,1.00001,10.25>.095
  pigment {rgbf <1,1,1,.6>}
}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,.75,10.25>.08
  pigment {rgbf <.5,.8,1,.6>}
}
translate <19.575,0,-23.425>
}
//
// Cup of Coffee
//
union
{
difference
{
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.51,6>
  <-3,1.01,6>
  .24
  pigment {rgb <1,1,1>}
}  
} 
cylinder
{
  <-3,.51,6>
  <-3,.76,6>
  .24
  pigment {rgb <.5,.4,.4>}
}
difference
{
torus
{
  .1
  .05
  pigment {rgb <1,1,1>}
  rotate <90,0,0>
  translate <-2.75,.75,6>
}
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
}
translate <19.575,0,-19.575>
}
translate <.25,0,-20>
}
translate <-10,0,40> 
rotate <0,-90,0>
translate <10,0,-10>
rotate <0,-90,0>
translate <-15,0,-60>
}
//
//
// Brown House
//
//
union
{
union
{
box
{
  <-1.5,3,5.1>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-5,9.5,5.1>
  <5,3,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <1.5,3,5.1>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
//box
//{
//  <-4.9,9.5,15>
//  <-5,-.5,5>
//  pigment {rgb <1,.99999,.9>}
//}
box
{
  <-4.9,.5,15>
  <-5,2.5,11>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,9>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,15>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,9.5,15>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,9.5,15>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <5,9.5,15>
  <-5,-.5,14.9>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,-.49,14.9>
  <-4.9,-.49999,5.1>
  pigment {rgb <.3,.2,.2>}
}
box
{
  <6,9.75,16>
  <-6,9.5,4>
  pigment {rgb <.3,.2,.2>}
} 
//
//
// Door
//
//
box
{  
  <-1.5,3,5.1>
  <-1,-.49999,5>
  pigment {rgb <.3,.2,.2>}
}
box
{  
  <1.5,3,5.1>
  <1,-.49999,5>
  pigment {rgb <.3,.2,.2>}
}
box
{  
  <-1.5,3,5.1>
  <1.5,2.5,5>
  pigment {rgb <.3,.2,.2>}
}
box
{  
  <-1.5,.5,5.1>
  <1.5,-.49999,5>
  pigment {rgb <.3,.2,.2>}
}
cylinder
{
  <-.8,0,5.2>
  <-.8,0,4.9>
  .2
  pigment {rgb <1,1,0>}
}
box
{
  <-1,.5,5>
  <1,2.5,5.1>
  pigment {rgbf <.7,.9,1,.775>}
}
//window
box
{
  <-5,.5,11>
  <-4.9,2.5,9>
  pigment {rgbf <.7,.9,1,.775>}
}
rotate <0,90,0>
translate <10,0,-30>
}
// Brown House's Light
//                                                                                   Brown House's Light:
                                                                                                                     //*
light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0 
  translate <20,9.4,-30>
}
                                                                                                                     //*/
                                                                                                                     
//                                                                                   You know the drill. Down.                                  
//
//
// Lamp/Table
//
//
union
{
//                                                                                   Brown House's Lamp:
                                                                                                         /*

light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0  
  translate <0,1.75,0>
}
                                                                                                         */                                                                                                         
  
//                                                                                   Go a long way down for the next light.
box
{
  <1.5,0,1.5>
  <-1.5,-.2,-1.5>
  pigment {rgb <.9,.6,.6>}
}
difference
{
box
{
  <.95,-.2,.95>
  <-.95,-.5,-.95>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <.9,-.2,.9>
  <-.9,-.5,-.9>
}
}
box
{
  <.9,-.2,.9>
  <.6,-1.2,.6>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <.9,-.2,-.9>
  <.6,-1.2,-.6>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <-.9,-.2,.9>
  <-.6,-1.2,.6>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <-.9,-.2,-.9>
  <-.6,-1.2,-.6>
  pigment {rgb <.9,.6,.6>}
}
difference
{
sphere
{
  <0,0,0>
  .5
  pigment {rgb <1,1,0>}
}
box
{
  <1,0,1>                                      
  <-1,-1,-1>                                 
}                                           
}
cylinder
{
  <0,0,0>
  <0,1.5,0>
  .2
  pigment {rgb <1,1,0>}
}
difference
{
cone
{
  <0,1,0>.8
  <0,2.25,0>.6
  pigment {rgbf <1,1,1,.05>}
}
cone
{
  <0,.75,0>.7
  <0,2.5,0>.5
  pigment {rgbf <1,1,1,1>}
}    
}
translate <3.5,.7,13.5>
translate <19.575,0,-40.25>
}
//
//
// Bookshelf with Books
//
//
union
{
difference
{
box
{
  <5,3.8,12>
  <3,-.49,8>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,3.6,11.8>
  <0,2.6,8.2>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,2.4,11.8>
  <0,1.4,8.2>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,.2,11.8>
  <0,1.2,8.2>
  pigment {rgb <.45,.35,.35>}
}
}
box
{
  
  <4.5,.2,11.7>
  <3,1.2,11.4>
  pigment {rgb <0,0,1>}
}
box
{
  
  <.75,-.5,.15>
  <-.75,.5,-.15>
  pigment {rgb <1,0,0>}
  rotate <22.5,0,0>
  translate <3.75,.7,11.15>
}
box
{
  <4.5,1.4,10.5>
  <3,1.7,9.5>
  pigment {rgb <0,1,0>}
}
translate <19.575,0,-40.5>
}
//
//
// Plant
//
//
union
{
torus
{
  .75
  .1
  translate<0,1,0>
  pigment {rgb <1,.45,.45>}
}
sphere
{
  <0,.25,0>
  .75
  pigment {rgb <1,.45,.45>}
}
difference
{
cylinder
{
  <0,.25,0>
  <0,1,0>
  .75
  pigment {rgb <1,.45,.45>}
}
cylinder
{
  <0,3,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
}
cylinder
{
  <0,1,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
cylinder
{
  <0,1,0>
  <0,3,0>
  .1
  pigment {rgb <.5,.4,.4>}
}
sphere
{
  <0,3,0>
  1
  pigment {rgb <0,.75,0>}
}
translate <23,0,-33.75>
}
//
//
// Bed in brown house
//
//
union
{
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <-4,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <-4.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <-4,.75,11>
  <-4,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <-4,.75,14>
  <-4,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <0,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <3.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <0,.75,11>
  <0,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <0,.75,14>
  <0,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}  
box
{
  <0,0,14>
  <-4,-.2,11>
  pigment {rgb <.7,.6,.6>}
}
box
{
  <-.1,-.1,13.9>
  <-3.9,.5,11.1>
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.75,11.75>
  <-3,.75,13.25>
  .5
  pigment {rgb <.3,.2,.2>}
}
sphere
{
  <-3,.75,11.75>
  .5
  pigment {rgb <.3,.2,.2>}
}
sphere
{
  <-3,.75,13.25>
  .5
  pigment {rgb <.3,.2,.2>}
}
cylinder
{
  <-2.45,.5,14>
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}  
cylinder
{
  <-2.45,.5,11>
  <-2.45,-1,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,13>
  .05
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-2.45,.5,13>
  <-2.45,-1,13>
  .05
  pigment {rgb <1,1,1>}
}
difference
{
  box
  {
    <-2.45,.51,14>
    <.01,-1,10.99>
    pigment {rgb <.3,.2,.2>}
  }
  box
  {
    <-2.45,.5,13.99>
    <0,-1,11>
    pigment {rgb <.3,.2,.2>}
  }
}
translate <19.575,0,-39.575>
}
//
//
// Other Table
//
//
union
{
union
{
box
{
  <-4.9,.5,5.1>
  <-2,.3,8>
  pigment {rgb <.4,.3,.3>}
}
difference
{
box 
{
  <-4.75,.3,5.25>
  <-2.25,.1,7.75>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,5.35>
  <-2.35,0,7.65>
  pigment {rgb <.4,.3,.3>}
} 
}
box 
{
  <-4.65,.3,5.35>
  <-4.45,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,7.45>
  <-4.45,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.35,.3,5.35>
  <-2.55,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.55,.3,7.45>
  <-2.35,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
translate <20,0,-19.575>
}
//
// Glass of Water
//
union
{
difference
{
cone
{
  <-3.75,.50001,10.25>.1
  <-3.75,1,10.25>.15
  pigment {rgbf <1,1,1,.6>}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,1.00001,10.25>.095
  pigment {rgbf <1,1,1,.6>}
}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,.75,10.25>.08
  pigment {rgbf <.5,.8,1,.6>}
}
translate <19.575,0,-23.425>
}
//
// Cup of Coffee
//
union
{
difference
{
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.51,6>
  <-3,1.01,6>
  .24
  pigment {rgb <1,1,1>}
}  
} 
cylinder
{
  <-3,.51,6>
  <-3,.76,6>
  .24
  pigment {rgb <.5,.4,.4>}
}
difference
{
torus
{
  .1
  .05
  pigment {rgb <1,1,1>}
  rotate <90,0,0>
  translate <-2.75,.75,6>
}
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
}
translate <19.575,0,-19.575>
}
translate <.25,0,-20>
}
translate <-10,0,40> 
rotate <0,-90,0>
translate <10,0,-10>
rotate <0,90,0>
translate <15,0,-60>
}
//
//
// Violet-Red House
//
//
union
{
union
{
box
{
  <-1.5,3,5.1>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-5,9.5,5.1>
  <5,3,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <1.5,3,5.1>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
//box
//{
//  <-4.9,9.5,15>
//  <-5,-.5,5>
//  pigment {rgb <1,.99999,.9>}
//}
box
{
  <-4.9,.5,15>
  <-5,2.5,11>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,9>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,.5,15>
  <-5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <-4.9,9.5,15>
  <-5,2.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,9.5,15>
  <5,-.5,5>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <5,9.5,15>
  <-5,-.5,14.9>
  pigment {rgb <1,.99999,.9>}
}
box
{
  <4.9,-.49,14.9>
  <-4.9,-.49999,5.1>
  pigment {rgb <1,0,.75>}
}
box
{
  <6,9.75,16>
  <-6,9.5,4>
  pigment {rgb <1,0,.75>}
} 
//
//
// Door
//
//
box
{  
  <-1.5,3,5.1>
  <-1,-.49999,5>
  pigment {rgb <1,0,.75>}
}
box
{  
  <1.5,3,5.1>
  <1,-.49999,5>
  pigment {rgb <1,0,.75>}
}
box
{  
  <-1.5,3,5.1>
  <1.5,2.5,5>
  pigment {rgb <1,0,.75>}
}
box
{  
  <-1.5,.5,5.1>
  <1.5,-.49999,5>
  pigment {rgb <1,0,.75>}
}
cylinder
{
  <-.8,0,5.2>
  <-.8,0,4.9>
  .2
  pigment {rgb <1,1,0>}
}
box
{
  <-1,.5,5>
  <1,2.5,5.1>
  pigment {rgbf <.7,.9,1,.775>}
}
//window
box
{
  <-5,.5,11>
  <-4.9,2.5,9>
  pigment {rgbf <.7,.9,1,.775>}
}
rotate <0,90,0>
translate <10,0,-30>
}
// Violet-Red House's Light
//                                                                                   Violet-Red House's Light:
                                                                                                                     //*
light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0 
  translate <20,9.4,-30>
}
                                                                                                                     //*/
                                                                                                                     
//                                                                                   You know the drill. Down.                                  
//
//
// Lamp/Table
//
//
union
{
//                                                                                   Violet-Red House's Lamp:
                                                                                                         /*

light_source
{
  0*x
  color red 1.0  green 1.0  blue 1.0  
  translate <0,1.75,0>
}
                                                                                                         */                                                                                                         
  
//                                                                                   Go a long way down for the next light.
box
{
  <1.5,0,1.5>
  <-1.5,-.2,-1.5>
  pigment {rgb <.9,.6,.6>}
}
difference
{
box
{
  <.95,-.2,.95>
  <-.95,-.5,-.95>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <.9,-.2,.9>
  <-.9,-.5,-.9>
}
}
box
{
  <.9,-.2,.9>
  <.6,-1.2,.6>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <.9,-.2,-.9>
  <.6,-1.2,-.6>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <-.9,-.2,.9>
  <-.6,-1.2,.6>
  pigment {rgb <.9,.6,.6>}
}
box
{
  <-.9,-.2,-.9>
  <-.6,-1.2,-.6>
  pigment {rgb <.9,.6,.6>}
}
difference
{
sphere
{
  <0,0,0>
  .5
  pigment {rgb <1,1,0>}
}
box
{
  <1,0,1>                                      
  <-1,-1,-1>                                 
}                                           
}
cylinder
{
  <0,0,0>
  <0,1.5,0>
  .2
  pigment {rgb <1,1,0>}
}
difference
{
cone
{
  <0,1,0>.8
  <0,2.25,0>.6
  pigment {rgbf <1,1,1,.05>}
}
cone
{
  <0,.75,0>.7
  <0,2.5,0>.5
  pigment {rgbf <1,1,1,1>}
}    
}
translate <3.5,.7,13.5>
translate <19.575,0,-40.25>
}
//
//
// Bookshelf with Books
//
//
union
{
difference
{
box
{
  <5,3.8,12>
  <3,-.49,8>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,3.6,11.8>
  <0,2.6,8.2>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,2.4,11.8>
  <0,1.4,8.2>
  pigment {rgb <.45,.35,.35>}
}
box
{
  <4.8,.2,11.8>
  <0,1.2,8.2>
  pigment {rgb <.45,.35,.35>}
}
}
box
{
  
  <4.5,.2,11.7>
  <3,1.2,11.4>
  pigment {rgb <0,0,1>}
}
box
{
  
  <.75,-.5,.15>
  <-.75,.5,-.15>
  pigment {rgb <1,0,0>}
  rotate <22.5,0,0>
  translate <3.75,.7,11.15>
}
box
{
  <4.5,1.4,10.5>
  <3,1.7,9.5>
  pigment {rgb <0,1,0>}
}
translate <19.575,0,-40.5>
}
//
//
// Plant
//
//
union
{
torus
{
  .75
  .1
  translate<0,1,0>
  pigment {rgb <1,.45,.45>}
}
sphere
{
  <0,.25,0>
  .75
  pigment {rgb <1,.45,.45>}
}
difference
{
cylinder
{
  <0,.25,0>
  <0,1,0>
  .75
  pigment {rgb <1,.45,.45>}
}
cylinder
{
  <0,3,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
}
cylinder
{
  <0,1,0>
  <0,.5,0>
  .65
  pigment {rgb <.2,.1,.1>}  
}
cylinder
{
  <0,1,0>
  <0,3,0>
  .1
  pigment {rgb <.5,.4,.4>}
}
sphere
{
  <0,3,0>
  1
  pigment {rgb <0,.75,0>}
}
translate <23,0,-33.75>
}
//
//
// Bed in violet-red house
//
//
union
{
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <-4,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <-4.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <-4,.75,11>
  <-4,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <-4,.75,14>
  <-4,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}
difference
{
torus
{
  1.5
  .1
  pigment {rgb <.7,.6,.6>}
  rotate <0,0,90>
  translate <0,.75,12.5>
}
box
{
  <-3.5,.75,15>
  <3.5,-5,9>
  pigment {rgb <.7,.6,.6>}
}  
}
cylinder
{
  <0,.75,11>
  <0,-.49999,11>
  .1
  pigment {rgb <.7,.6,.6>}
}
cylinder
{
  <0,.75,14>
  <0,-.49999,14>
  .1
  pigment {rgb <.7,.6,.6>}
}  
box
{
  <0,0,14>
  <-4,-.2,11>
  pigment {rgb <.7,.6,.6>}
}
box
{
  <-.1,-.1,13.9>
  <-3.9,.5,11.1>
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.75,11.75>
  <-3,.75,13.25>
  .5
  pigment {rgb <1,0,.75>}
}
sphere
{
  <-3,.75,11.75>
  .5
  pigment {rgb <1,0,.75>}
}
sphere
{
  <-3,.75,13.25>
  .5
  pigment {rgb <1,0,.75>}
}
cylinder
{
  <-2.45,.5,14>
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,11>
  .05
  pigment {rgb <1,1,1>}
}  
cylinder
{
  <-2.45,.5,11>
  <-2.45,-1,11>
  .05
  pigment {rgb <1,1,1>}
}
sphere
{
  <-2.45,.5,13>
  .05
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-2.45,.5,13>
  <-2.45,-1,13>
  .05
  pigment {rgb <1,1,1>}
}
difference
{
  box
  {
    <-2.45,.51,14>
    <.01,-1,10.99>
    pigment {rgb <1,0,.75>}
  }
  box
  {
    <-2.45,.5,13.99>
    <0,-1,11>
    pigment {rgb <1,0,.75>}
  }
}
translate <19.575,0,-39.575>
}
//
//
// Other Table
//
//
union
{
union
{
box
{
  <-4.9,.5,5.1>
  <-2,.3,8>
  pigment {rgb <.4,.3,.3>}
}
difference
{
box 
{
  <-4.75,.3,5.25>
  <-2.25,.1,7.75>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,5.35>
  <-2.35,0,7.65>
  pigment {rgb <.4,.3,.3>}
} 
}
box 
{
  <-4.65,.3,5.35>
  <-4.45,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-4.65,.3,7.45>
  <-4.45,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.35,.3,5.35>
  <-2.55,-.49,5.55>
  pigment {rgb <.4,.3,.3>}
}
box 
{
  <-2.55,.3,7.45>
  <-2.35,-.49,7.65>
  pigment {rgb <.4,.3,.3>}
}
translate <20,0,-19.575>
}
//
// Glass of Water
//
union
{
difference
{
cone
{
  <-3.75,.50001,10.25>.1
  <-3.75,1,10.25>.15
  pigment {rgbf <1,1,1,.6>}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,1.00001,10.25>.095
  pigment {rgbf <1,1,1,.6>}
}
}
cone
{
  <-3.75,.51,10.25>.09
  <-3.75,.75,10.25>.08
  pigment {rgbf <.5,.8,1,.6>}
}
translate <19.575,0,-23.425>
}
//
// Cup of Coffee
//
union
{
difference
{
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
cylinder
{
  <-3,.51,6>
  <-3,1.01,6>
  .24
  pigment {rgb <1,1,1>}
}  
} 
cylinder
{
  <-3,.51,6>
  <-3,.76,6>
  .24
  pigment {rgb <.5,.4,.4>}
}
difference
{
torus
{
  .1
  .05
  pigment {rgb <1,1,1>}
  rotate <90,0,0>
  translate <-2.75,.75,6>
}
cylinder
{
  <-3,.5,6>
  <-3,1,6>
  .25
  pigment {rgb <1,1,1>}
}
}
translate <19.575,0,-19.575>
}
translate <.25,0,-20>
}
translate <-10,0,40> 
rotate <0,-90,0>
translate <20,0,-90>
}
torus
{
  .35
  .2
  pigment {rgbf <.8,.7,.7,.1>}
  translate <-61.5,-.5,-60>
}
//
//
// Pikachu
//
//
union
{
object
{
  PIKACHU
  translate <0,0,0>
}
cylinder
{
  <0,.25,0>
  <0,.251,0>
  .3
  pigment {rgb <.3,.2,.2>}
}
difference
{
sphere
{
  <0,.251,0>
  .2
  pigment {rgb <.3,.2,.2>}
}
box
{
  <10,.251,-10>
  <-10,-10,10>
  pigment {rgb <.3,.2,.2>}
}
}
translate <-80,0,-80>
}
//
//
// Pikachu
//
//
union
{
object
{
  PIKACHU
  rotate <0,180,0>
  translate <0,0,0>
}
cylinder
{
  <0,.25,0>
  <0,.251,0>
  .3
  pigment {rgb <.3,.2,.2>}
}
difference
{
sphere
{
  <0,.251,0>
  .2
  pigment {rgb <.3,.2,.2>}
}
box
{
  <10,.251,-10>
  <-10,-10,10>
  pigment {rgb <.3,.2,.2>}
}
}  
translate <-80,0,-81>
}
torus
{
  .35
  .2
  pigment {rgbf <1,.3,1,.1>}
  translate <-60,-.5,-60>
}  
//
//
// Pikachu
//
//
object
{
  PIKACHU
  rotate <0,225,0>
  translate <-70,0,-65>
}
torus
{
  .35
  .2
  pigment {rgbf <.3,1,1,.1>}
  translate <-69,-.3,-64>
}  

// Number of Beds:
//
// |||||  |||||  ||
//
//
// Number of Pikachus: 
//
// |||||  |||||  ||  
//
//
// Number of Fids:
//
// |||||  |||||  ||
//
//  
