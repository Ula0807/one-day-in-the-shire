import * as T from 'three'
import {sculpt} from './models.js'
import {height} from './terrain.js'
import {distance} from './play.js'

const brass=0xf5bd54,cream=0xffebc8,umber=0x49271e,ink=0x241815
const wardrobe={
 ada:[0x673858,0xb7bac2,0xf2be93,0x379288,.97],
 olh:[0x384975,0x41281b,0xb46a44,0xaa6440,1.08],
 ruta:[0x365534,0xa34219,0xf3b080,0xf4bc53,1],
 tihon:[0xa22929,0x552715,0xe29d6a,0x204a57,1.04],
 plyusha:[0x7d4835,0x331e22,0xbb744d,0xf4e4bc,.94]
}
const sides=[-1,1]
const small=new T.SphereGeometry(1,7,5)
function person(root,id){
 const [coat,hair,skin,trim,size]=wardrobe[id]
 const stout=id==='plyusha'||id==='olh'
 root.scale.set(stout?1.14:.99,size,1)
 const b=sculpt(root),h=sculpt(root,0,1.18,0),legs=[],arms=[]
 b(coat,0,.68,0,.263,.37,.21)
 b.cylinder(coat,0,.49,0,.278,.14,.212,0,0)
 b.cylinder(umber,0,.62,0,.269,.044,.221,0,0)
 b.block(brass,0,.625,.228,.045,.033,.01,0,0)
 b(trim,0,.922,0,.315,.094,.218)
 b(trim,.057,.857,.172,.074,.134,.05,-.21,.38)
 if(stout){
  b.cylinder(trim,0,.52,.064,.24,.209,.211,0,0)
  b.block(trim,0,.761,.21,.122,.11,.015,0,0)
 }
 if(id==='ada'){
  b.cylinder(coat,0,.389,0,.34,.23,.27,0,0)
  b.cylinder(trim,0,.18,0,.345,.024,.274,0,0)
  b.block(0x72361a,-.238,.57,.204,.132,.179,.038,0,.27)
  b.block(brass,-.238,.57,.242,.062,.07,.009,0,.27)
 }
 h(skin,0,0,0,.238,.253,.227)
 h(hair,0,.088,-.054,.264,.253,.237)
 h(skin,0,-.021,.223,.045,.043,.044)
 h(0x973e30,0,-.093,.204,.057,.011,.014)
 for(const s of sides){
  const arm=sculpt(root,s*.242,.882,0),leg=sculpt(root,s*.122,.453,0)
  arm(cream,s*.046,-.139,0,.091,.198,.096,0,s*.19)
  arm(trim,s*.069,-.261,0,.082,.046,.09)
  arm(skin,s*.074,-.355,.02,.073,.091,.075)
  leg(umber,0,-.115,0,.117,.204,.114)
  leg(skin,0,-.27,0,.073,.143,.073)
  leg(skin,0,-.387,.06,.098,.067,.153)
  legs.push(leg.done());arms.push(arm.done())
  h(skin,.239*s,.012,0,.064,.085,.044,0,-s*.6)
  h(ink,s*.087,.012,.213,.019,.027,.014)
  h(hair,.085*s,.069,.205,.048,.011,.015,0,.08*s)
  h(0xd8805e,.144*s,-.045,.168,.044,.019,.021)
  if(id==='ada'){
   h(brass,s*.092,0,.227,.083,.073,.012)
   h(skin,s*.092,0,.233,.069,.059,.011)
   h(ink,s*.092,.006,.244,.017,.024,.011)
  }
  if(id==='ruta')for(let j=0;j<5;j++)h(hair,s*(.236+.014*(j%2)),-.045-j*.077,-.036,.068,.084,.067)
 }
 for(let i=0;i<11;i++){
   const t=i*.571
   h(hair,.191*Math.sin(t),.1+.088*Math.cos(t),.17*Math.cos(t)-.02,.089,.093,.092)
 }
 if(id==='ada')h(hair,0,.308,-.159,.163,.148,.166)
 if(id==='olh'){
   h(hair,0,-.17,.102,.219,.182,.161)
   for(const s of sides)h(umber,.071*s,-.084,.225,.093,.033,.044,0,-.27*s)
 }
 if(id==='tihon'||id==='ruta'){
   const hat=id==='ruta'?0xeab760:coat
   h(hat,0,.231,0,id==='ruta'?.427:.332,.047,.36)
   h.cylinder(hat,0,.315,-.017,.252,.106,.236,0,0)
   h.cylinder(id==='ruta'?coat:trim,0,.283,-.017,.257,.038,.244,0,0)
   if(id==='tihon')h(cream,.23,.46,-.076,.05,.22,.031,-.28,-.48)
   else h(0xd14924,-.115,.296,.224,.059)
 }
 if(id==='plyusha'){
   h.cylinder(cream,0,.256,0,.264,.069,.241,0,0)
   for(let j=0;j<5;j++)h(cream,.156*Math.sin(j*1.257),.387,.154*Math.cos(j*1.257),.171,.157,.166)
 }
 return {head:h.done(),body:b.done(),legs,arms}
}
function animal(root,id,kind){
 const hen=kind==='hen',pony=kind==='pony',legs=[]
 const b=sculpt(root,0,0,0,small),h=sculpt(root,0,hen?.36:pony?.83:.55,hen?.112:pony?.34:.24,small)
 const coat=pony?0x9c4c26:hen?(id==='pepper'?0x3c393b:id==='corn'?cream:0xab4823):id==='cloud'?0xe3cdae:0xfff0d4
 const face=pony?coat:hen?coat:id==='cloud'?umber:0x705048
 const hip=hen?.197:pony?.58:.34
 for(const s of sides){
   const leg=sculpt(root,0,hip,0,small)
   if(hen){
     leg(brass,s*.05,-.092,0,.016,.105,.017)
     leg(brass,s*.05,-.179,.029,.03,.017,.063)
   }else for(const v of sides){
     const x=v*s*(pony?.171:.127),z=v*(pony?.379:.226),r=pony?.079:.046
     leg(face,x,-hip*.424,z,r,hip*.53,r)
     leg(ink,x,-hip*.898,z+.016,r*1.1,hip*.127,r*1.29)
     if(pony)b(coat,x,.703,z,.155,.265,.194)
   }
   legs.push(leg.done())
 }
 if(hen){
  b(coat,0,.255,0,.165,.161,.219)
  for(const s of sides){
    b(coat,s*.126,.267,-.042,.057,.105,.181,.22)
    b(umber,s*.04,.363,-.216,.066,.136,.07,-.67)
    h(ink,.079*s,.128,.09,.015)
  }
  h(coat,0,.067,.041,.096,.156,.101,-.35)
  h(brass,0,.108,.166,.043,.031,.067)
  for(let i=0;i<3;i++)h(0xcd2916,0,.219,.03+i*.042,.025,.054,.03)
  h(0xbb2920,0,.035,.149,.031,.051,.025)
 }else if(pony){
  b(coat,0,.778,0,.325,.335,.651)
  b(umber,0,.614,-.658,.105,.401,.12,.246)
  h(coat,0,.273,.142,.206,.456,.23,.456)
  for(let i=0;i<7;i++)h(umber,-.073,.099+.085*i,-.058+.045*i,.173,.155,.1,.51)
  h(coat,0,.526,.394,.211,.218,.323,.41)
  h(0xe4b787,0,.376,.662,.177,.142,.165)
  h(cream,0,.573,.578,.056,.073,.19,.64)
  for(const s of sides){
    h(ink,s*.093,.415,.785,.033,.022,.021)
    h(coat,s*.119,.766,.302,.062,.135,.071,-.22,-s*.179)
    h(ink,s*.185,.548,.49,.032,.039,.028)
    h(cream,s*.205,.564,.504,.009)
  }
  h(umber,.038,.695,.451,.119,.078,.164,.51)
 }else{
   b(coat,0,.487,0,.321,.313,.475)
   for(let i=0;i<24;i++){
    const t=i*2.4,r=Math.sqrt(1-(i/24)**2)
    b(coat,.263*Math.cos(t)*r,.428+i*.012,.39*Math.sin(t)*r,.133,.137,.139)
   }
   b(coat,0,.45,-.453,.098,.13,.087)
   h(face,0,.126,.22,.159,.196,.181,-.42)
   h(face,0,.028,.328,.122,.097,.106)
   for(const s of sides){
     h(face,s*.187,.229,.16,.12,.049,.062,0,-s*.31)
     h(ink,s*.103,.162,.35,.024)
     h(coat,s*.069,.312,.207,.119,.089,.124)
   }
 }
 return {body:b.done(),head:h.done(),legs}
}
const shade=new T.MeshBasicMaterial({color:0x392012,transparent:true,opacity:.27,depthWrite:false})
const disk=new T.CircleGeometry(1,14)
export function figure(scene,actor){
 const {id,kind}=actor
 const root=new T.Group()
 root.name=id;scene.add(root)
 const {body,head,legs,arms}=kind==='person'?person(root,id):animal(root,id,kind)
 const hen=kind==='hen',pony=kind==='pony'
 const shadow=new T.Mesh(disk,shade)
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.024
 shadow.scale.setScalar(hen?.17:.31)
 if(!arms&&!hen)shadow.scale.y=pony?.62:.44
 root.add(shadow)
 const headY=head.position.y
 let last=-1
 return function pose(p,t,force=false){
   const a=actor,d=distance(p,a)
   root.visible=d<(hen?14:23)
   if(!root.visible||(!force&&d>10&&t-last<.12))return
   last=t
   root.position.set(a.x,height(a.x,a.z),a.z)
   root.rotation.y=a.yaw
   const walk=a.walking?Math.sin(a.phase):0,breath=t*2+a.phase
   const bounce=Math.abs(walk)*.029+.007*Math.sin(breath)
   body.position.y=bounce
   head.position.y=headY+bounce
   head.rotation.y=a.walking?0:Math.sin(breath*.56)*.32
   head.rotation.x=.066*Math.sin(breath)
   legs[0].rotation.x=walk*.45;legs[1].rotation.x=-walk*.45
   if(arms){
    arms[0].rotation.x=id==='ada'?-.45:-walk*.4
    arms[1].rotation.x=walk*.4-(a.walking?0:Math.max(0,Math.sin(t*1.6+a.phase))**5*1.23)
   }else if(a.joy){
    head.rotation.x=.37*Math.sin(a.joy*9)
    head.rotation.z=.24*Math.sin(a.joy*6)
   }else{
    head.rotation.z=0
    if(!a.walking&&(!pony||d>2.08)){
      const graze=hen?Math.max(0,Math.sin(7*t)):(.5+.5*Math.sin(breath*.59))
      head.rotation.x+=graze*(hen?2.45:pony?1.42:1.75)
    }
   }
 }
}
