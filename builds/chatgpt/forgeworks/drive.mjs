import {open,route,headingForward,dist,gateOpen,objective,atStop} from './shift.mjs';

// The car always owns the saved position once you enter it. A short walk
// can be interrupted safely. On reload you resume in the parked car.
export function streets(s) {
  let foot=null,auto=false,speed=0,path=[],goal='',aimTarget=null;
  const actor=()=>foot||s;
  const driving=()=>!!s.step&&!foot;
  const car=()=>s.step?{x:s.x,z:s.z,aim:s.aim}:{x:-62,z:0,aim:0};
  const target=()=>foot?{...car(),title:'Return to your ride',action:'Get in'}:objective(s);
  const near=()=>foot?dist(foot,s)<3:atStop(s);
  function stop(){auto=false;speed=0;path=[];aimTarget=null;}
  function park(){
    if(!s.step)return false;
    if(foot){if(!near())return false;foot=null;}
    else {
      for(const side of [1,-1,0]){
        const f=headingForward(s.aim+side*Math.PI/2);
        if(open(s.x+f.x*2.4,s.z+f.z*2.4,gateOpen(s))){
          foot={x:s.x+f.x*2.4,z:s.z+f.z*2.4,aim:s.aim};break;
        }
      }
      if(!foot)return false;
    }
    stop();return true;
  }
  function follow(){
    if(auto){stop();return;}
    if(near())return;
    auto=true;path=[];
  }
  function move(dt,ix,iy,third){
    const p=actor(),b=target(),gate=gateOpen(s),key=[b.x,b.z,gate].join('/');
    if(key!==goal){path=[];goal=key;}
    if(ix||iy){auto=false;path=[];}
    const max=driving()?15.8:4.8;
    if(auto){
      if(!path.length)path=route(p,b,gate).slice(1);
      while(path.length&&dist(p,path[0])<.018)path.shift();
      if(!path.length){stop();return;}
      const next=path[0],d=dist(p,next);
      const a=Math.atan2(next.z-p.z,next.x-p.x);
      const delta=Math.atan2(Math.sin(a-p.aim),Math.cos(a-p.aim));
      p.aim+=Math.sign(delta)*Math.min(Math.abs(delta),dt*5.4);
      // Steer at intersections before committing to the next straight.
      if(Math.abs(delta)>.12){speed=0;return;}
      p.aim=a;
      speed=Math.min(max,speed+dt*20);
      const step=Math.min(speed*dt,d);
      p.x+=(next.x-p.x)*step/d;p.z+=(next.z-p.z)*step/d;
      if(step>=d){p.x=next.x;p.z=next.z;path.shift();}
      if(near())stop();
      return;
    }
    if(third){
      p.aim+=ix*2.9*dt;
      aimTarget=p.aim;
    }else if(ix||iy){
      aimTarget=Math.atan2(-iy,ix);
      const error=aimTarget-p.aim;
      p.aim+=Math.atan2(Math.sin(error),Math.cos(error))*Math.min(1,dt*13);
    }
    const want=max*(third?iy:Math.min(1,Math.hypot(ix,iy)));
    speed+=(want-speed)*Math.min(1,dt*(want?7:15));
    if(Math.abs(speed)<.03){speed=0;return;}
    const f=headingForward(third?p.aim:aimTarget??p.aim);
    const x=p.x+speed*dt*f.x,z=p.z+speed*dt*f.z;
    if(open(x,p.z,gate))p.x=x;
    if(open(p.x,z,gate))p.z=z;
  }
  const trail=()=>auto&&path.length?[{x:actor().x,z:actor().z},...path]:route(actor(),target(),gateOpen(s));
  return {actor,car,driving,near,move,follow,stop,trail,park,target,
    get auto(){return auto;},get walking(){return !!foot;},get speed(){return Math.abs(speed);}};
}

// Walk the paving strip parallel to each shopfront. Pedestrians step away
// when a car passes close to the curb.
export function pedestrians(t,p){
  return Array.from({length:40},(_,i)=>{
    const side=i%2?1:-1,row=48*(i%3-1);
    const u=(i*13.7+t*(1.3+i%4*.28))%292;
    const x=73-Math.abs(u-146);
    const away=Math.max(0,1-Math.hypot(x-p.x,row+side*7.2-p.z)/7);
    return {x,z:row+side*(7.35+away*.96+.26*Math.sin(i+.38*t)),aim:u>146?Math.PI:0};
  });
}
