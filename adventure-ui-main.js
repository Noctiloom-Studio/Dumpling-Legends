'use strict';
const battleEngine=createBattleEngine();
const campaign=createCampaign(battleEngine,engine.normalize);
const dungeons=createDungeons(battleEngine,engine.normalize);
const raids=createRaids(engine.normalize);let raidId='oni',raidLevel=1;
let encounter='campaign',dungeonId='forge',dungeonLevel=1;
let chapter=1,selectedStage=1,activeStage=1;
let battle=null,battleTimer=null,battleSpeed=1,battlePaused=false,battleSaved=false;
let manualActor=null,manualAction='attack',manualTarget=null;
const battleScreen=$('battle-screen');
function stopBattleTimer(){if(battleTimer!==null){clearTimeout(battleTimer);battleTimer=null;}}
function battleView(view){for(const id of ['setup','live','result'])$('battle-'+id).hidden=id!==view;}
function openBattle(id=activeStage){if(!campaign.unlocked(profile,id))return;encounter='campaign';activeStage=id;const stage=campaign.get(id);prepareBattle(stage,'Niveau '+stage.chapter+'-'+stage.level,rewardText(stage));}
function prepareBattle(stage,title,reward){battleScreen.dataset.area=encounter==='raid'?({'oni':'forge','turtle':'jade','moon-dragon':'moon'}[raidId]||'moon'):encounter==='dungeon'?dungeonId:['lanterns','mist','celestial'][stage.chapter-1];$('raid-screen').hidden=true;$('campaign-screen').hidden=true;$('dungeon-screen').hidden=true;stopBattleTimer();if(dialog.open)dialog.close();$('title-screen').hidden=true;$('village-screen').hidden=true;$('gacha-screen').hidden=true;battleScreen.hidden=false;battleView('setup');battle=null;$('battle-mode').value=sessionSettings.mode;$('battle-heading').textContent=title;$('battle-stage-name').textContent=stage.name;$('battle-stage-info').textContent=stage.count+' adversaire(s)'+(stage.boss?' · Boss':'');$('battle-stage-reward').textContent=reward;$('battle-back').setAttribute('aria-label',encounter==='raid'?'Retour aux raids':encounter==='dungeon'?'Retour aux donjons':'Retour à la campagne');$('battle-village').textContent=encounter==='raid'?'Raids':encounter==='dungeon'?'Donjons':'Campagne';$('battle-turn').textContent='';$('battle-team-summary').textContent=profile.team.length+' / 5 héros · Puissance '+num(heroSystem.teamPower(profile));$('battle-start').disabled=!profile.team.length;$('battle-setup-status').textContent=profile.team.length?'':'Compose une équipe avant de combattre.';const preview=$('battle-preview');preview.replaceChildren();for(const id of profile.team){const h=byHero(id);const c=document.createElement('div');c.className='battle-unit';c.append(sprite(h),textNode('strong',h.name));preview.append(c);}document.title='Combat — Dumpling Legends';$('battle-heading').focus({preventScroll:true});}
function makeBar(value,max,cls,label){const outer=document.createElement('div');outer.className='battle-meter '+cls;outer.setAttribute('role','meter');outer.setAttribute('aria-label',label);outer.setAttribute('aria-valuemin','0');outer.setAttribute('aria-valuemax',String(max));outer.setAttribute('aria-valuenow',String(value));const inner=document.createElement('span');inner.style.width=(100*value/max)+'%';outer.append(inner);return outer;}
function updateMeter(outer,value,max){outer.setAttribute('aria-valuenow',String(value));outer.setAttribute('aria-valuemax',String(max));outer.firstElementChild.style.width=(100*value/max)+'%';}
function resetManual(){manualActor=null;manualAction='attack';manualTarget=null;}
function selectTarget(key){const u=battle&&battleEngine.awaiting(battle);if(!u||battlePaused||!battleEngine.targets(battle,u,manualAction).some(x=>x.key===key))return;manualTarget=key;renderBattle();}
function chooseAction(action){const u=battle&&battleEngine.awaiting(battle);if(!u||battlePaused||action==='skill'&&u.energy<100)return;manualAction=action;manualTarget=null;renderBattle();}
function confirmManual(){const u=battle&&battleEngine.awaiting(battle);if(!u||battlePaused||!manualTarget)return;if(!battleEngine.act(battle,u.key,manualAction,manualTarget))return;resetManual();renderBattle();if(battle.status!=='running')finishBattle();else scheduleBattle();}
function renderBattleUnit(u,c,actor,valid){if(!c){c=document.createElement('div');c.dataset.unit=u.key;const hp=makeBar(u.hp,u.maxHp,'hp','Points de vie'),energy=makeBar(u.energy,100,'energy','Énergie');const effect=textNode('span','','battle-effect');effect.setAttribute('aria-hidden','true');const portrait=document.createElement('div');portrait.className='battle-portrait';portrait.append(sprite(u.hero));c.dataset.boss=String(!!u.hero.mechanic||/^boss\d+$/.test(u.hero.id));c.append(portrait,textNode('strong',u.hero.name),hp,textNode('small','','battle-hp-value'),energy,textNode('small','','battle-energy-value'),effect);const button=actionButton('Cibler',()=>selectTarget(u.key),'secondary battle-target');button.setAttribute('aria-label','Cibler '+u.hero.name);c.append(button);}
 c.className='battle-unit'+(u.hp===0?' ko':'')+(battle.last?.actor===u.key?' acting':'')+(battle.last?.target===u.key?' affected':'')+(actor?.key===u.key?' current-turn':'')+(valid?' targetable':'')+(manualTarget===u.key&&valid?' selected-target':'');c.dataset.energyReady=String(u.energy>=100);c.dataset.shield=String(u.shield>0);updateMeter(c.querySelector('.hp'),u.hp,u.maxHp);updateMeter(c.querySelector('.energy'),u.energy,100);c.querySelector('.battle-hp-value').textContent=u.hp+'/'+u.maxHp+' PV';c.querySelector('.battle-energy-value').textContent='Énergie '+u.energy+' %'+(u.shield?' · Bouclier '+u.shield:'');const btn=c.querySelector('.battle-target');btn.hidden=battle.auto||!actor||!valid;btn.disabled=!valid||battlePaused;btn.textContent=manualTarget===u.key?'Choisie':'Cibler';btn.setAttribute('aria-pressed',String(manualTarget===u.key&&valid));return c;}
// Le bandeau d’équipe reflète l’état réel du moteur. Seul le héros dont c’est le tour peut sélectionner sa compétence.
function renderBattleRoster(actor){
 const roster=$('battle-roster');
 for(const u of battle.units.filter(u=>u.side==='ally')){
  let tile=roster.querySelector('[data-roster-unit="'+u.key+'"]');
  if(!tile){
   tile=document.createElement('button');tile.type='button';tile.className='combat-roster-hero';tile.dataset.rosterUnit=u.key;
   tile.append(sprite(u.hero),textNode('span',u.hero.name,'combat-roster-name'),makeBar(u.hp,u.maxHp,'hp','Points de vie'),makeBar(u.energy,100,'energy','Énergie'),textNode('span','','combat-roster-energy'));
   tile.addEventListener('click',()=>{const a=battle&&battleEngine.awaiting(battle);if(a&&a.key===u.key&&a.energy>=100&&!battle.auto&&!battlePaused)chooseAction('skill');});
   roster.append(tile);
  }
  const active=actor?.key===u.key,ready=u.hp>0&&u.energy>=100;
  tile.dataset.active=String(active);tile.dataset.ready=String(ready);tile.dataset.ko=String(u.hp===0);
  tile.disabled=!(active&&ready&&!battlePaused&&!battle.auto);
  tile.setAttribute('aria-pressed',String(active&&manualAction==='skill'));
  tile.setAttribute('aria-label',u.hero.name+' · '+u.hp+'/'+u.maxHp+' PV · énergie '+u.energy+' %'+(u.shield?' · bouclier '+u.shield:'')+(tile.disabled?'':' · choisir la compétence'));
  tile.title=tile.getAttribute('aria-label');
  updateMeter(tile.querySelector('.hp'),u.hp,u.maxHp);updateMeter(tile.querySelector('.energy'),u.energy,100);
  tile.querySelector('.combat-roster-energy').textContent=u.hp===0?'K.O.':ready?'PRÊT':u.energy+' %';
 }
}
function renderBattleStats(){
 const panel=$('battle-stats');if(!panel.closest('details').open||!battle)return;
 panel.replaceChildren(...battle.units.map(u=>textNode('p',(u.side==='ally'?'Allié · ':'Adversaire · ')+u.hero.name+' · '+u.hp+'/'+u.maxHp+' PV · '+u.energy+' % énergie'+(u.shield?' · bouclier '+u.shield:''))));
}
function renderBattle(){if(!battle)return;const boss=battle.units.find(u=>u.hero.mechanic);$('raid-phase').hidden=!boss;$('raid-phase').textContent=boss?(boss.enraged?'Phase 2 · Enragé · ATQ +25 %':'Phase 1 · '+boss.hero.description):'';$('battle-enemies').classList.toggle('raid-enemies',!!boss);const actor=battleEngine.awaiting(battle);if(actor?.key!==manualActor){resetManual();manualActor=actor?.key||null;}if(actor&&manualAction==='skill'&&actor.energy<100){manualAction='attack';manualTarget=null;}const options=actor?battleEngine.targets(battle,actor,manualAction):[];if(!options.some(x=>x.key===manualTarget))manualTarget=null;const valid=new Set(options.map(x=>x.key));
 $('battle-turn').textContent='Tour '+(battle.turn+(actor?1:0));$('battle-auto').textContent=battle.auto?'Full auto':'Manuel';$('battle-auto').setAttribute('aria-pressed',String(battle.auto));$('battle-speed').textContent='Vitesse ×'+battleSpeed;$('battle-pause').textContent=battlePaused?'Reprendre':'Pause';$('battle-pause').setAttribute('aria-pressed',String(battlePaused));for(const [id,side] of [['battle-enemies','enemy'],['battle-allies','ally']]){const n=$(id);for(const u of battle.units.filter(u=>u.side===side)){const existing=n.querySelector('[data-unit="'+u.key+'"]');const card=renderBattleUnit(u,existing,actor,valid.has(u.key));if(!existing)n.append(card);}}
 renderBattleRoster(actor);renderBattleStats();
 $('manual-controls').hidden=battle.auto||battle.status!=='running';$('manual-actor').textContent=actor?'À '+actor.hero.name+' de jouer ('+actor.energy+' % énergie)':'Tour adverse…';$('manual-attack').disabled=!actor||battlePaused;$('manual-skill').disabled=!actor||actor.energy<100||battlePaused;$('manual-attack').setAttribute('aria-pressed',String(manualAction==='attack'));$('manual-skill').setAttribute('aria-pressed',String(manualAction==='skill'));$('manual-target-hint').textContent=actor?(manualTarget?'Cible : '+options.find(x=>x.key===manualTarget).hero.name:'Choisis '+(manualAction==='skill'&&['Gardien','Soigneur'].includes(actor.hero.role)?'un allié.':'un adversaire.')):'Les adversaires jouent automatiquement.';$('manual-confirm').disabled=!actor||!manualTarget||battlePaused;
 renderBattleImpact();if(battle.log.length)$('battle-event').textContent=battle.log[0];if($('battle-log').closest('details').open)$('battle-log').replaceChildren(...battle.log.map(s=>textNode('li',s)));}
// Un retour visuel par tour résolu, sans relancer les animations lors d’un choix de cible.
let visualBattle=null,visualTurn=-1,visualEnraged=false;
function renderBattleImpact(){
 const live=$('battle-live'),arena=live.querySelector('.battle-arena'),phase=$('raid-phase');
 live.style.setProperty('--battle-fx-time',battleFxDuration(battleSpeed)+'ms');
 if(visualBattle===battle&&visualTurn===battle.turn)return;
 if(visualBattle!==battle)visualEnraged=false;
 visualBattle=battle;visualTurn=battle.turn;
 const enraged=battle.units.some(u=>u.hero.mechanic&&u.enraged);
 phase.dataset.enraged=String(enraged);
 delete phase.dataset.phaseShift;delete arena.dataset.raidFx;
 for(const card of live.querySelectorAll('.battle-unit')){
  delete card.dataset.impact;delete card.dataset.fx;delete card.dataset.cast;delete card.dataset.raidFx;
  const effect=card.querySelector('.battle-effect');effect.classList.remove('is-visible');effect.textContent='';
 }
 const last=battle.last;
 const actor=last&&battle.units.find(u=>u.key===last.actor);
 const fx=battleFxFor(last,actor?.hero);
 const target=last&&live.querySelector('[data-unit="'+last.target+'"]');
 // Une seule reprise de mise en page pour relancer les animations locales.
 void arena.offsetWidth;
 if(enraged&&!visualEnraged)phase.dataset.phaseShift='true';
 visualEnraged=enraged;
 if(!fx||!target)return;
 const effect=target.querySelector('.battle-effect');
 effect.dataset.kind=last.kind;effect.textContent=last.kind==='heal'?'+'+last.amount+' PV':last.kind==='shield'?'+'+last.amount+' bouclier':last.amount===0?'Bloqué':'−'+last.amount;
 target.dataset.impact=fx.kind;target.dataset.fx=fx.element;
 if(fx.mechanic){arena.dataset.raidFx=fx.mechanic;target.dataset.raidFx=fx.mechanic;}
 const source=live.querySelector('[data-unit="'+last.actor+'"]');
 if(source&&source!==target)source.dataset.cast=fx.cast;
 effect.classList.add('is-visible');
}
function scheduleBattle(){stopBattleTimer();if(battlePaused||document.hidden||!battle||battle.status!=='running'||battleScreen.hidden||battleEngine.awaiting(battle))return;battleTimer=setTimeout(()=>{battleTimer=null;if(battlePaused||!battle||battleScreen.hidden||battle.status!=='running'||battleEngine.awaiting(battle))return;battleEngine.step(battle);renderBattle();if(battle.status==='running')scheduleBattle();else finishBattle();},480/battleSpeed);}
function startBattle(){if(!profile.team.length)return;stopBattleTimer();battle=battleEngine.start(profile.team.map(id=>({hero:byHero(id),stats:heroSystem.stats(id,profile)})),(encounter==='raid'?raids.enemies(raidId,raidLevel):encounter==='dungeon'?dungeons.enemies(dungeonId,dungeonLevel):campaign.enemies(activeStage)));battle.auto=$('battle-mode').value==='auto';resetManual();$('battle-enemies').replaceChildren();$('battle-allies').replaceChildren();$('battle-roster').replaceChildren();$('battle-stats').replaceChildren();battleSpeed=sessionSettings.speed;battlePaused=false;battleSaved=false;$('battle-event').textContent='Le combat commence.';$('battle-heading').textContent=encounter==='raid'?raids.get(raidId,raidLevel).name:encounter==='dungeon'?dungeons.get(dungeonId,dungeonLevel).name:campaign.get(activeStage).name;battleView('live');renderBattle();scheduleBattle();}
// Présentation uniquement : les gains ne sont affichés qu'après validation du résultat.
function renderBattleRewards(r){
 const panel=$('battle-rewards'),summary=$('battle-result-text'),loot=$('battle-loot');
 panel.hidden=true;summary.classList.remove('reward-summary');loot.replaceChildren();
 $('battle-rating').textContent='';$('battle-reward-caption').textContent='';
 if(!r)return;
 $('battle-rating').textContent='★'.repeat(r.stars)+'☆'.repeat(3-r.stars);
 $('battle-reward-caption').textContent=r.first?'Première victoire !':'Récompense de répétition';
 function tile(kind,label,value,icon){
  const card=document.createElement('div');card.className='battle-loot-card';card.dataset.reward=kind;
  const symbol=icon||textNode('span',kind==='coins'?'●':'◆','battle-loot-symbol');
  card.append(symbol,textNode('strong',value),textNode('small',label));loot.append(card);
 }
 if(r.coins)tile('coins','Pièces','+'+num(r.coins));
 if(r.gems)tile('gems','Cristaux','+'+num(r.gems));
 if(r.itemId){const item=equipment.get(r.itemId);tile('item','Équipement · ×1',item.name,createEquipmentIcon(item));}
 summary.classList.add('reward-summary');panel.hidden=false;
}
function saveBattleResult(){if(!battle||battle.status==='running'||battleSaved)return;const r=encounter==='raid'?raids.settle(profile,raidId,raidLevel,battle):encounter==='dungeon'?dungeons.settle(profile,dungeonId,dungeonLevel,battle):campaign.settle(profile,activeStage,battle);if(r.ok&&battle.status==='victory'){missionRecord(r.next,'wins');if(encounter==='dungeon')missionRecord(r.next,'dungeon');if(encounter==='raid')missionRecord(r.next,'raid');}if(!r.ok||!persistNext(r.next)){renderBattleRewards(null);$('battle-result-text').textContent='Sauvegarde indisponible. Réessaie pour enregistrer le résultat.';$('battle-retry-save').hidden=false;$('battle-replay').disabled=true;$('battle-village').disabled=true;$('battle-next').hidden=true;return;}battleSaved=true;updateGacha();$('battle-retry-save').hidden=true;$('battle-replay').disabled=false;$('battle-village').disabled=false;$('battle-next').hidden=battle.status!=='victory'||(encounter==='raid'?raidLevel>=3:encounter==='dungeon'?dungeonLevel>=5:activeStage>=30);$('battle-next').textContent=encounter!=='campaign'?'Difficulté suivante':'Niveau suivant';$('battle-result-text').textContent=battle.status==='victory'?'★'.repeat(r.stars)+'☆'.repeat(3-r.stars)+' · '+num(r.coins)+' pièces'+(r.gems?' · '+r.gems+' cristaux':'')+(r.first?' · Première victoire !':' · Récompense de répétition.')+(r.itemId?' · Objet : '+equipment.get(r.itemId).name:''):'Aucune récompense. Tes héros sont de nouveau en pleine santé.';renderBattleRewards(battle.status==='victory'?r:null);}
function finishBattle(){stopBattleTimer();renderBattleRewards(null);$('battle-result').dataset.outcome=battle.status;$('battle-result').querySelector('.result-emblem').textContent=battle.status==='victory'?'✦':'◇';battleView('result');$('battle-result-title').textContent=battle.status==='victory'?'Victoire !':'Défaite';$('battle-heading').textContent='Résultat du combat';saveBattleResult();}
function leaveBattle(){if(battle&&battle.status==='running'&&!window.confirm('Abandonner ce combat sans récompense ?'))return;if(battle&&battle.status!=='running'&&!battleSaved&&!window.confirm('Quitter sans enregistrer le résultat ?'))return;stopBattleTimer();battle=null;battleScreen.hidden=true;if(encounter==='raid')openRaids(raidId,raidLevel);else if(encounter==='dungeon')openDungeons(dungeonId,dungeonLevel);else openCampaign(activeStage);}
const previousOpenDialog=openDialog;openDialog=function(kind,label){if(kind==='campaign')return openCampaign();if(kind==='dungeons')return openDungeons();if(kind==='raid')return openRaids();return previousOpenDialog(kind,label);};
$('battle-start').addEventListener('click',startBattle);$('battle-back').addEventListener('click',leaveBattle);$('battle-village').addEventListener('click',leaveBattle);$('battle-replay').addEventListener('click',()=>encounter==='raid'?openRaidBattle(raidId,raidLevel):encounter==='dungeon'?openDungeonBattle(dungeonId,dungeonLevel):openBattle(activeStage));$('battle-retry-save').addEventListener('click',saveBattleResult);$('battle-edit-team').addEventListener('click',()=>{battleScreen.hidden=true;openTeam();});$('battle-auto').addEventListener('click',()=>{if(!battle)return;battle.auto=!battle.auto;resetManual();renderBattle();scheduleBattle();});$('battle-speed').addEventListener('click',()=>{battleSpeed=battleSpeed===1?2:battleSpeed===2?4:1;renderBattle();scheduleBattle();});$('battle-pause').addEventListener('click',()=>{battlePaused=!battlePaused;renderBattle();scheduleBattle();});
$('team-return').parentElement.after(actionButton('Campagne',()=>openCampaign(),'primary'));

$('manual-attack').addEventListener('click',()=>chooseAction('attack'));$('manual-skill').addEventListener('click',()=>chooseAction('skill'));$('manual-confirm').addEventListener('click',confirmManual);

function rewardText(stage){const first=!profile.campaign.clears[stage.id];return 'Victoire : '+num(stage.repeat.coins+(first?stage.first.coins:0))+' pièces'+(first?' et '+stage.first.gems+' cristaux (première victoire)':' (répétition)')+'. Un équipement garanti en cas de victoire. Aucun coût de départ.';}
function openCampaign(id){stopBattleTimer();if(dialog.open)dialog.close();battle=null;for(const screen of ['title-screen','village-screen','gacha-screen','battle-screen','dungeon-screen','raid-screen'])$(screen).hidden=true;$('campaign-screen').hidden=false;const latest=Math.min(30,Object.keys(profile.campaign.clears).length+1);selectedStage=campaign.unlocked(profile,id)?id:latest;chapter=campaign.get(selectedStage).chapter;renderCampaign();document.title='Campagne — Dumpling Legends';$('campaign-heading').focus({preventScroll:true});}
function renderCampaign(){$('campaign-screen').dataset.area=['lanterns','mist','celestial'][chapter-1];const clears=profile.campaign.clears;$('campaign-total').textContent=Object.values(clears).reduce((a,b)=>a+b,0)+' / 90 ★';const tabs=$('campaign-chapters');tabs.replaceChildren();for(let c=1;c<=3;c++){const unlocked=campaign.unlocked(profile,(c-1)*10+1);const b=actionButton('Chapitre '+c+(unlocked?'':' · Fermé'),()=>{chapter=c;selectedStage=campaign.stages.filter(s=>s.chapter===c&&campaign.unlocked(profile,s.id)).at(-1)?.id||(c-1)*10+1;renderCampaign();},'secondary',!unlocked);b.setAttribute('aria-pressed',String(c===chapter));tabs.append(b);}$('campaign-chapter-name').textContent=campaign.chapters[chapter-1].name;const grid=$('campaign-levels');grid.replaceChildren();for(const stage of campaign.stages.filter(s=>s.chapter===chapter)){const unlocked=campaign.unlocked(profile,stage.id),rating=clears[stage.id]||0;const b=actionButton('',()=>{selectedStage=stage.id;renderCampaign();},'campaign-stage'+(stage.boss?' boss':''),!unlocked);b.setAttribute('aria-pressed',String(stage.id===selectedStage));b.dataset.cleared=String(rating>0);b.setAttribute('aria-label','Niveau '+stage.chapter+'-'+stage.level+' '+stage.name+(unlocked?'':' verrouillé'));b.append(textNode('strong',stage.chapter+'-'+stage.level),textNode('small',stage.boss?'Boss':unlocked?'Niveau':'Fermé'),textNode('span','★'.repeat(rating)+'☆'.repeat(3-rating),'stage-stars'));grid.append(b);}const stage=campaign.get(selectedStage);$('campaign-stage-name').textContent=stage.chapter+'-'+stage.level+' — '+stage.name;$('campaign-stage-info').textContent=stage.count+' adversaire(s)'+(stage.boss?' · Boss de chapitre':'')+' · '+(clears[stage.id]?'Déjà terminé':'Première victoire à obtenir');$('campaign-stage-reward').textContent=rewardText(stage);$('campaign-enter').disabled=!campaign.unlocked(profile,stage.id);}
$('campaign-enter').addEventListener('click',()=>openBattle(selectedStage));$('campaign-back').addEventListener('click',()=>{$('campaign-screen').hidden=true;showScreen('village');});$('battle-next').addEventListener('click',()=>{if(!battleSaved)return;if(encounter==='raid'){if(raidLevel<3&&raids.unlocked(profile,raidId,raidLevel+1))openRaidBattle(raidId,raidLevel+1);}else if(encounter==='dungeon'){if(dungeonLevel<5&&dungeons.unlocked(profile,dungeonId,dungeonLevel+1))openDungeonBattle(dungeonId,dungeonLevel+1);}else if(activeStage<30&&campaign.unlocked(profile,activeStage+1))openBattle(activeStage+1);});

function dungeonRewardText(id,level){const r=dungeons.reward(profile,id,level);return 'Victoire : '+num(r.coins)+' pièces'+(r.gems?' · '+r.gems+' cristaux (première victoire)':'')+(r.itemId?' · '+equipment.get(r.itemId).name:'')+'. Accès gratuit.';}
function openDungeonBattle(id,level){if(!dungeons.unlocked(profile,id,level))return;encounter='dungeon';dungeonId=id;dungeonLevel=level;const stage=dungeons.get(id,level);prepareBattle(stage,stage.difficulty,dungeonRewardText(id,level));}
function openDungeons(id=dungeonId,level){stopBattleTimer();if(dialog.open)dialog.close();battle=null;for(const screen of ['title-screen','village-screen','gacha-screen','campaign-screen','battle-screen','raid-screen'])$(screen).hidden=true;$('dungeon-screen').hidden=false;dungeonId=dungeons.definitions.some(d=>d.id===id)?id:'forge';dungeonLevel=dungeons.unlocked(profile,dungeonId,level)?level:Math.min(5,Object.keys(profile.dungeons.clears[dungeonId]).length+1);renderDungeons();document.title='Donjons — Dumpling Legends';$('dungeon-heading').focus({preventScroll:true});}
function renderDungeons(){$('dungeon-screen').dataset.area=dungeonId;const clears=profile.dungeons.clears;$('dungeon-total').textContent=Object.values(clears).reduce((sum,list)=>sum+Object.keys(list).length,0)+' / 20';const list=$('dungeon-list');list.replaceChildren();for(const d of dungeons.definitions){const b=actionButton('',()=>{dungeonId=d.id;dungeonLevel=Math.min(5,Object.keys(clears[d.id]).length+1);renderDungeons();},'secondary dungeon-card');b.setAttribute('aria-pressed',String(d.id===dungeonId));b.dataset.area=d.id;if(d.slot)b.append(itemIcon(d.slot));b.append(textNode('strong',d.name),textNode('small',d.label+' · '+Object.keys(clears[d.id]).length+'/5'));list.append(b);}$('dungeon-name').textContent=dungeons.get(dungeonId,dungeonLevel).name;const grid=$('dungeon-levels');grid.replaceChildren();for(let level=1;level<=5;level++){const d=dungeons.get(dungeonId,level),unlocked=dungeons.unlocked(profile,dungeonId,level),stars=clears[dungeonId][level]||0;const b=actionButton('',()=>{dungeonLevel=level;renderDungeons();},'campaign-stage'+(d.boss?' boss':''),!unlocked);b.setAttribute('aria-pressed',String(level===dungeonLevel));b.dataset.cleared=String(stars>0);b.setAttribute('aria-label',d.difficulty+(unlocked?'':' verrouillée'));b.append(textNode('strong',String(level)),textNode('small',unlocked?d.difficulty:'Fermé'),textNode('span','★'.repeat(stars)+'☆'.repeat(3-stars),'stage-stars'));grid.append(b);}const d=dungeons.get(dungeonId,dungeonLevel);$('dungeon-stage-name').textContent=d.difficulty;$('dungeon-stage-info').textContent=d.count+' adversaire(s)'+(d.boss?' · Boss':'')+' · '+(d.slot?'Butin '+d.rarity:'Pièces d’or');$('dungeon-stage-reward').textContent=dungeonRewardText(dungeonId,dungeonLevel);$('dungeon-enter').disabled=!dungeons.unlocked(profile,dungeonId,dungeonLevel);}
$('dungeon-enter').addEventListener('click',()=>openDungeonBattle(dungeonId,dungeonLevel));$('dungeon-back').addEventListener('click',()=>{$('dungeon-screen').hidden=true;showScreen('village');});$('team-return').parentElement.after(actionButton('Donjons',()=>openDungeons(),'secondary'));

function raidRewardText(id,level){const r=raids.reward(profile,id,level);return 'Victoire : '+num(r.coins)+' pièces'+(r.gems?' · '+r.gems+' cristaux (première victoire)':'')+(r.itemId?' · '+equipment.get(r.itemId).name:'')+'. Aucun coût de départ.';}
function openRaidBattle(id,level){if(!raids.unlocked(profile,id,level))return;encounter='raid';raidId=id;raidLevel=level;const stage=raids.get(id,level);prepareBattle(stage,stage.difficulty,raidRewardText(id,level));$('battle-stage-info').textContent=stage.description+' Phase 2 à 50 % de PV.';}
function openRaids(id=raidId,level){stopBattleTimer();if(dialog.open)dialog.close();battle=null;for(const screen of ['title-screen','village-screen','gacha-screen','campaign-screen','dungeon-screen','battle-screen'])$(screen).hidden=true;$('raid-screen').hidden=false;raidId=raids.definitions.some(d=>d.id===id)?id:'oni';raidLevel=raids.unlocked(profile,raidId,level)?level:Math.min(3,Object.keys(profile.raids.clears[raidId]).length+1);renderRaids();document.title='Raids — Dumpling Legends';$('raid-heading').focus({preventScroll:true});}
function renderRaids(){const clears=profile.raids.clears;$('raid-total').textContent=Object.values(clears).reduce((sum,list)=>sum+Object.keys(list).length,0)+' / 9';const list=$('raid-list');list.replaceChildren();for(const d of raids.definitions){const b=actionButton('',()=>{raidId=d.id;raidLevel=Math.min(3,Object.keys(clears[d.id]).length+1);renderRaids();},'secondary raid-card');b.setAttribute('aria-pressed',String(d.id===raidId));b.dataset.area=d.id;b.append(sprite(d),textNode('strong',d.name),textNode('small',d.element+' · '+Object.keys(clears[d.id]).length+'/3'));list.append(b);}$('raid-name').textContent=raids.get(raidId,raidLevel).name;const grid=$('raid-levels');grid.replaceChildren();for(let level=1;level<=3;level++){const d=raids.get(raidId,level),unlocked=raids.unlocked(profile,raidId,level),stars=clears[raidId][level]||0;const b=actionButton('',()=>{raidLevel=level;renderRaids();},'campaign-stage boss',!unlocked);b.setAttribute('aria-pressed',String(level===raidLevel));b.dataset.cleared=String(stars>0);b.append(textNode('strong',d.difficulty),textNode('small',unlocked?'Boss':'Fermé'),textNode('span','★'.repeat(stars)+'☆'.repeat(3-stars),'stage-stars'));grid.append(b);}const d=raids.get(raidId,raidLevel);$('raid-stage-name').textContent=d.difficulty;$('raid-mechanic').textContent=d.description;$('raid-reward').textContent=raidRewardText(raidId,raidLevel);$('raid-enter').disabled=!raids.unlocked(profile,raidId,raidLevel);}
$('raid-enter').addEventListener('click',()=>openRaidBattle(raidId,raidLevel));$('raid-back').addEventListener('click',()=>{$('raid-screen').hidden=true;showScreen('village');});$('team-return').parentElement.after(actionButton('Raids',()=>openRaids(),'secondary'));

document.addEventListener('visibilitychange',()=>{if(document.hidden&&battle?.status==='running'&&!battleScreen.hidden){battlePaused=true;stopBattleTimer();renderBattle();}});
$('battle-log').closest('details').addEventListener('toggle',()=>{if(battle&&$('battle-log').closest('details').open){renderBattleStats();$('battle-log').replaceChildren(...battle.log.map(s=>textNode('li',s)));}});


// Navigation principale : les transitions réutilisent les écrans et protections existants.
function allowGlobalDeparture(){
 if(battleScreen.hidden)return true;
 if(battle?.status==='running'&&!window.confirm('Abandonner ce combat sans récompense ?'))return false;
 if(battle&&battle.status!=='running'&&!battleSaved&&!window.confirm('Quitter sans enregistrer le résultat ?'))return false;
 stopBattleTimer();battle=null;resetManual();battleScreen.hidden=true;return true;
}
function navigateGlobalHome(which){
 if(!allowGlobalDeparture())return;
 if(dialog.open)dialog.close();
 showScreen(which);
}
const beforeGlobalNavigation=openDialog;
openDialog=function(kind,label){
 if(['heroes','summon','inventory','quests','rewards','campaign','dungeons','raid'].includes(kind)&&!allowGlobalDeparture())return;
 // Une fenêtre modale ne doit pas laisser un combat avancer derrière elle.
 if(['menu','settings','account','news'].includes(kind)&&!battleScreen.hidden&&battle?.status==='running'){
  battlePaused=true;stopBattleTimer();renderBattle();
 }
 return beforeGlobalNavigation(kind,label);
};
function syncGlobalNavigation(){
 const nav=$('global-nav');
 nav.hidden=!$('title-screen').hidden;
 let current='home';
 if(!$('gacha-screen').hidden){
  if(!$('summon-view').hidden||!$('result-view').hidden)current='summon';
  else if(!$('inventory-view').hidden||!$('forge-view').hidden)current='inventory';
  else if(!$('missions-view').hidden)current='menu';
  else current='heroes';
 }
 for(const button of nav.querySelectorAll('button')){
  const key=button.dataset.dialog||'home';
  if(key===current)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
 }
}
const navObserver=new MutationObserver(syncGlobalNavigation);
for(const node of document.querySelectorAll('#game > .screen,#gacha-screen > .gacha-view'))navObserver.observe(node,{attributes:true,attributeFilter:['hidden']});
syncGlobalNavigation();
