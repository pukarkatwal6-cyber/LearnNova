export const determinant2=([a,b,c,d])=>a*d-b*c;
export const determinant3=([a,b,c,d,e,f,g,h,i])=>a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g);
export const polar=(r,theta)=>({x:r*Math.cos(theta*Math.PI/180),y:r*Math.sin(theta*Math.PI/180)});
export const vector=(x,y)=>({magnitude:Math.hypot(x,y),angle:((Math.atan2(y,x)*180/Math.PI)+360)%360});
export const fresh=()=>({completed:{},practiced:{},mistakes:{},reviews:{},tasks:[],theme:'light',lang:'en',last:'foundation-1',name:'Guest',custom:[]});
export function record(p,key,id){return {...p,[key]:{...p[key],[id]:Date.now()}}}
export const xp=p=>Object.keys(p.completed).length*20+Object.keys(p.practiced).length*15+Object.keys(p.reviews).length*5;
export const fmt=n=>Math.abs(n)<1e-10?'0':Number(n.toFixed(2)).toString();
