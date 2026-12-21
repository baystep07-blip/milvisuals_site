#version 330
in vec3 direction;
in vec4 parameters;
out vec4 fragColor;
float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
    vec2 a=floor(p), f=smoothstep(vec2(0),vec2(1),fract(p));
    return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
float cloud(vec2 p){
    float value=0., weight=.54;
    for(int i=0;i<5;i++){
        value+=noise(p)*weight;
        p=mat2(1.6,1.3,-1.3,1.6)*p+4.2;
        weight*=.48;
    }
    return value;
}
void main(){
    vec3 d=normalize(direction);
    if(d.y<-.03)discard;
    vec2 uv=d.xz/(1.+d.y);
    int mode=int(parameters.r*255.+.5);
    float t=parameters.g*6.283185;
    vec2 drift=vec2(cos(t),sin(t));
    float f=cloud(uv*6.+drift*.26);
    vec2 grid=uv*310.;
    float star=hash(floor(grid));
    float dots=smoothstep(.984,1.,star)*exp(-34.*dot(fract(grid)-.5,fract(grid)-.5));
    vec3 col=vec3(.008,.012,.053)+vec3(.10,.13,.23)*pow(1.-max(0.,d.y),4.);
    if(mode==0){
        float band=exp(-8.*abs(uv.x+.48*uv.y+.45*(f-.5)));
        col+=vec3(.29,.16,.72)*band*f*2.+vec3(.92,.23,.51)*pow(f,4.);
        col+=vec3(.75,.86,1.)*pow(band,4.)*f;
    }else if(mode==1){
        float h=d.y-.52-.19*sin(5.*d.x+2.*d.z+drift.x)-.16*f;
        float folds=noise(vec2(d.x*87.+d.z*59.,drift.y+4.*d.y));
        col+=mix(vec3(.06,1.,.73),vec3(.54,.15,.95),smoothstep(-.06,.28,h))
            *smoothstep(-.07,.02,h)*exp(-5.*max(h,0.))*(.5+folds);
    }else if(mode==2){
        float r=length(uv-vec2(.06,.12))-.205;
        col+=vec3(1.,.48,.20)*exp(-16.*abs(r))*(.4+f)+vec3(1.)*exp(-380.*abs(r));
        col*=smoothstep(-.014,.001,r);
        dots*=step(0.,r);
    }else{
        col=mix(vec3(1.,.43,.22),vec3(.09,.16,.53),smoothstep(0.,.75,d.y+.26*(f-.5)));
        col+=vec3(1.,.59,.51)*smoothstep(.43,.75,f)*.55;
        dots*=.22;
    }
    fragColor=vec4(col+dots,smoothstep(-.03,.17,d.y)*parameters.a);
}
