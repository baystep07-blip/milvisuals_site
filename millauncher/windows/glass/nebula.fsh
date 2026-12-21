#version 330
in vec3 ray;
in vec4 tint;
out vec4 fragColor;

float hash(vec2 p){
    vec3 v = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
    v += dot(v, v.yzx + 33.33);
    return fract((v.x + v.y) * v.z);
}
float mist(vec2 p){
    vec2 grid = floor(p);
    vec2 w = smoothstep(vec2(0.),vec2(1.),fract(p));
    return mix(mix(hash(grid),hash(grid+vec2(1,0)),w.x),
               mix(hash(grid+vec2(0,1)),hash(grid+vec2(1,1)),w.x),w.y);
}
void main(){
    vec3 d = normalize(ray);
    vec2 uv = d.xz * 6.0 + d.y * vec2(1.2,3.4);
    float cloud = mist(uv)*.57 + mist(uv*2.8)*.29 + mist(uv*8.0)*.14;
    float band = 1.0 - smoothstep(.0,.42,abs(d.x*.68+d.z*.52+cloud*.43-.25));
    float alpha = band*smoothstep(.16,.88,cloud)*smoothstep(.22,.55,d.y);
    fragColor = vec4(tint.rgb*(.56+cloud),tint.a*alpha);
}
