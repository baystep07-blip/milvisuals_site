#version 330
#moj_import <minecraft:dynamictransforms.glsl>
#moj_import <minecraft:projection.glsl>
in vec3 Position;
in vec4 Color;
out vec3 ray;
out vec4 tint;
void main(){
    ray = Position;
    tint = Color;
    gl_Position = ProjMat * (ModelViewMat * vec4(ray, 1.0));
}
