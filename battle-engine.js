'use strict';
function createBattleEngine(){
 const advantages={Feu:'Nature',Nature:'Eau',Eau:'Feu',Foudre:'Eau',Glace:'Vent',Vent:'Terre',Terre:'Foudre',Lune:'Ombre',Ombre:'Lune'};
 function affinity(a,b){if(advantages[a]===b)return 1.25;if(advantages[b]===a)return .8;return 1;}
 const enemies=[
 ['bandit','Bandit','Gardien','Terre',630,65,48,65,'#d7aa83','#8d5944','shield'],
 ['wisp','Esprit errant','Mage','Feu',400,82,24,82,'#e9b9b1','#ba555e','hat'],
 ['scout','Éclaireur','Archer','Vent',430,75,30,96,'#b7d59b','#70934e','bow'],
 ['shade','Ombre fugitive','Assassin','Ombre',370,80,25,100,'#bdb1d5','#584268','mask'],
 ['herbalist','Herboriste','Soigneur','Nature',420,52,28,73,'#d3e2aa','#739c71','leaf']
 ].map(([id,name,role,element,hp,atk,def,spd,color,accent,gear])=>({id,name,role,element,hp,atk,def,spd,color,accent,gear}));
 function unit(h,s,side,i){let {hp,atk,def,spd}=s;switch(h.role){case 'Gardien':def=Math.round(def*1.15);break;case 'Assassin':spd=Math.round(spd*1.1);break;case 'Archer':atk=Math.round(atk*1.1);break;case 'Mage':atk=Math.round(atk*1.12);break;case 'Combattant':hp=Math.round(hp*1.12);break;}return {key:side+i,hero:h,side,slot:i,maxHp:hp,hp,atk,def,spd,energy:0,shield:0,readyAt:1000/spd,queued:false};}
 function start(team,opponents=enemies){if(!team.length||team.length>5||!opponents.length||opponents.length>5)throw Error('Équipes invalides');return {units:[...team.map((x,i)=>unit(x.hero,x.stats,'ally',i)),...opponents.map((h,i)=>unit(h,h,'enemy',i))],turn:0,time:0,status:'running',auto:true,log:[],last:null};}
 const alive=(b,side)=>b.units.filter(u=>u.side===side&&u.hp>0);
 const weakest=us=>[...us].sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp||a.slot-b.slot)[0];
 function note(b,u,t,kind,amount){b.last={actor:u.key,target:t.key,kind,amount};const words={hit:'frappe',skill:'utilise sa compétence sur',heal:'soigne',shield:'protège'};b.log.unshift(u.hero.name+' '+words[kind]+' '+t.hero.name+' : '+amount+(kind==='heal'?' PV':kind==='shield'?' bouclier':' dégâts'));b.log=b.log.slice(0,30);}
 function damage(b,u,t,mult,kind){const amount=Math.max(1,Math.round(u.atk*1.8*mult*100/(100+t.def)*affinity(u.hero.element,t.hero.element)));const blocked=Math.min(t.shield,amount);t.shield-=blocked;const loss=Math.min(t.hp,amount-blocked);t.hp-=loss;t.energy=Math.min(100,t.energy+10);note(b,u,t,kind,loss);if(t.hp===0){t.queued=false;t.shield=0;b.log.unshift(t.hero.name+' est K.-O.');}}
 function useSkill(b,u,chosen){const allies=alive(b,u.side),foes=alive(b,u.side==='ally'?'enemy':'ally'),t=foes[0];if(!t||u.hp<=0||u.energy<100)return false;u.energy=0;u.queued=false;if(u.hero.mechanic){if(u.hero.mechanic==='flame'){for(const v of foes)damage(b,u,v,1.35,'skill');b.log.unshift(u.hero.name+' : Tempête de cendres !');}else if(u.hero.mechanic==='shell'){const shield=Math.round(u.maxHp*.15);u.shield=Math.max(u.shield,shield);note(b,u,u,'shield',shield);b.log.unshift(u.hero.name+' : Carapace ancestrale !');}else if(u.hero.mechanic==='drain'){const v=weakest(foes),old=v.hp;damage(b,u,v,2.1,'skill');const heal=Math.min(u.maxHp-u.hp,Math.round((old-v.hp)*.6));u.hp+=heal;b.log.unshift(u.hero.name+' : Éclipse ! +'+heal+' PV');}return true;}switch(u.hero.role){case 'Gardien':{const v=chosen||weakest(allies);const shield=Math.round(u.maxHp*.25);v.shield=Math.max(v.shield,shield);note(b,u,v,'shield',shield);break;}case 'Soigneur':{const v=chosen||weakest(allies);const heal=Math.min(v.maxHp-v.hp,Math.round(u.atk*3*1.2+v.maxHp*.12));v.hp+=heal;note(b,u,v,'heal',heal);break;}case 'Assassin':damage(b,u,chosen||weakest(foes),2.5,'skill');break;case 'Mage':damage(b,u,chosen||t,2.2,'skill');break;case 'Archer':damage(b,u,chosen||t,2.1,'skill');break;default:damage(b,u,chosen||t,2,'skill');}return true;}
 function resolve(b){for(const u of b.units){if(u.hero.mechanic&&u.hp>0&&!u.enraged&&u.hp<=u.maxHp*.5){u.enraged=true;u.atk=Math.round(u.atk*1.25);u.energy=Math.min(100,u.energy+30);b.log.unshift(u.hero.name+' entre en phase 2 : attaque +25 % !');}}if(!alive(b,'enemy').length)b.status='victory';else if(!alive(b,'ally').length||b.turn>=240)b.status='defeat';return b.status;}
 function nextActor(b){if(b.status!=='running')return null;return b.units.filter(u=>u.hp>0).sort((a,c)=>a.readyAt-c.readyAt||b.units.indexOf(a)-b.units.indexOf(c))[0]||null;}
 function awaiting(b){const u=nextActor(b);return !b.auto&&u?.side==='ally'?u:null;}
 function targets(b,actor,action){if(!actor||!['attack','skill'].includes(action)||actor.hp<=0||action==='skill'&&actor.energy<100)return [];const support=action==='skill'&&['Gardien','Soigneur'].includes(actor.hero.role);return alive(b,support?actor.side:actor.side==='ally'?'enemy':'ally');}
 function consumeTurn(b,u,action,t){b.time=u.readyAt;u.readyAt+=1000/u.spd;b.turn++;if(action==='skill')useSkill(b,u,t);else{damage(b,u,t,1,'hit');u.energy=Math.min(100,u.energy+35);}return resolve(b);}
 function act(b,key,action,targetKey){const u=awaiting(b);if(!u||u.key!==key)return false;const t=targets(b,u,action).find(x=>x.key===targetKey);if(!t)return false;consumeTurn(b,u,action,t);return true;}
 function step(b){if(b.status!=='running')return b.status;const u=nextActor(b);if(!u)return resolve(b);if(!b.auto&&u.side==='ally')return 'waiting';const t=alive(b,u.side==='ally'?'enemy':'ally')[0];if(!t)return resolve(b);return consumeTurn(b,u,u.energy>=100?'skill':'attack',u.energy>=100?undefined:t);}
 function reward(b){return b.status==='victory'?{coins:150,gems:10}:null;}
 return {enemies,affinity,start,step,nextActor,awaiting,targets,act,reward};
}
