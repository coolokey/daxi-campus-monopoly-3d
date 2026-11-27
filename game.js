import { sites } from './campus.js';
import { cast, createBoard } from './scene.js';

const KEY='daxi-life-3d-board:v1';
const $=id=>document.getElementById(id);
const element=(tag,text,className)=>{
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  if(className) node.className=className;
  return node;
};
const button=(text,action,style)=>{
  const node=element('button',text,style);
  node.type='button';node.addEventListener('click',action);
  return node;
};
const integer=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
const rounds=[4,6,8];
const phases=['roll','move','buy','quiz','feedback','end','finished'];
const coinText=value=>value.toLocaleString('zh-TW')+' 幣';
const team=index=>cast[index].team;
const siteName=index=>sites[index].title+(index&&sites[index].category==='room'?'・'+sites[index].detail:'');
const sellPrice=index=>Math.floor(sites[index].cost*.7);
const messages=[
  '從正門出發，沿立體棋格繞校園一圈。',
  '停在各地點時可以經營場地，也會遇到生活情境。',
];
let game=load(), board=null, offer=null, moving=false;
function load(){
  try{
    const data=JSON.parse(localStorage.getItem(KEY));
    if(!data||data.version!==1||!Array.isArray(data.players)||!integer(data.players.length,2,4))return null;
    if(!rounds.includes(data.rounds)||!integer(data.round,1,data.rounds)||!integer(data.turn,0,data.players.length-1)||!phases.includes(data.phase))return null;
    if(!data.players.every(p=>p&&integer(p.position,0,8)&&integer(p.coins,0,1e7)&&integer(p.badges,0,8)))return null;
    if(!Array.isArray(data.owners)||data.owners.length!==sites.length||data.owners[0]!==null||!data.owners.every(o=>o===null||integer(o,0,data.players.length-1)))return null;
    if(!Array.isArray(data.history)||data.history.length>8||!data.history.every(s=>typeof s==='string'))return null;
    if(!integer(data.remaining,0,6)||!(data.die===null||integer(data.die,1,6)))return null;
    if(['buy','quiz','feedback'].includes(data.phase)&&!data.players[data.turn].position)return null;
    if(data.phase==='feedback'&&!integer(data.answer,0,2))return null;
    return data;
  }catch{return null;}
}
function save(focus=false){
  try{localStorage.setItem(KEY,JSON.stringify(game));}catch{}
  render(focus);
}
function log(text){game.history=[text,...game.history].slice(0,8);}
function newGame(count,length){
  return {version:1,turn:0,round:1,rounds:length,phase:'roll',die:null,remaining:0,answer:null,
    players:Array.from({length:count},()=>({coins:500,badges:0,position:0})),
    owners:sites.map(()=>null),history:['全隊由正門出發。']};
}
const current=()=>game.players[game.turn];
function roll(){
  if(game?.phase!=='roll')return;
  game.die=Math.floor(Math.random()*6)+1;
  game.remaining=game.die;
  game.phase='move';
  log(team(game.turn)+'擲出 '+game.die+' 點。');
  save();moveNext();
}
function settle(){
  const {position}=current(),owner=game.owners[position];
  if(!position){game.phase='end';return;}
  log(team(game.turn)+'抵達'+siteName(position)+'。');
  if(owner===null){game.phase='buy';return;}
  if(owner!==game.turn){
    const fee=Math.min(sites[position].rent,current().coins);
    current().coins-=fee;game.players[owner].coins+=fee;
    log(team(game.turn)+'支付 '+coinText(fee)+' 使用費給'+team(owner)+'。');
  }
  game.phase='quiz';
}
function moveNext(){
  if(moving||game?.phase!=='move')return;
  if(game.remaining===0){settle();save(true);return;}
  moving=true;
  board.move(game.turn,current().position,()=>{
    moving=false;
    const player=current();
    player.position=(player.position+1)%sites.length;
    game.remaining--;
    if(!player.position){player.coins+=60;log(team(game.turn)+'經過正門，領取 60 幣。');}
    if(!game.remaining)settle();
    save(game.phase!=='move');
    if(game.phase==='move') moveNext();
  });
}
function purchase(accept){
  if(game.phase!=='buy')return;
  const index=current().position,site=sites[index];
  if(accept){
    if(game.owners[index]!==null||current().coins<site.cost)return;
    current().coins-=site.cost;game.owners[index]=game.turn;
    log(team(game.turn)+'以 '+coinText(site.cost)+' 取得'+siteName(index)+'經營權。');
  }
  game.phase='quiz';save(true);
}
function answer(index){
  if(game.phase!=='quiz')return;
  game.answer=index;
  if(index===sites[current().position].answer){
    current().badges++;log(team(game.turn)+'獲得一枚常規章。');
  }
  game.phase='feedback';save(true);
}
function end(){
  if(!['end','feedback'].includes(game.phase))return;
  if(game.turn===game.players.length-1&&game.round===game.rounds){game.phase='finished';save(true);return;}
  game.turn=(game.turn+1)%game.players.length;
  if(game.turn===0)game.round++;
  game.phase='roll';game.die=null;game.answer=null;save(true);
}
function inspect(index){
  const site=sites[index],owner=game?.owners[index];
  $('info-title').textContent=siteName(index);
  $('info-body').textContent=!index?'所有隊伍從這裡出發。每次繞回正門領取 60 幣。':
    (owner==null?'目前未售，經營權售價 '+coinText(site.cost)+'。':team(owner)+'持有，停格使用費 '+coinText(site.rent)+'。')+' 情境主題：'+site.topic+'。';
  $('info').showModal();
}
function portrait(index){
  const image=element('img');
  image.alt='';image.src=board.portraits[index];
  image.style.setProperty('--team',cast[index].color);return image;
}
function assets(index){
  const player=game.players[index];
  return player.coins+player.badges*50+game.owners.reduce((total,owner,i)=>owner===index?total+sites[i].cost:total,0);
}
function render(focus=false){
  if(!board)return;
  board.sync(game);
  const title=$('turn'), actions=$('actions');
  actions.replaceChildren();
  $('market-open').disabled=game?.phase!=='roll';
  $('setup-open').disabled=game?.phase==='move';
  $('die').textContent=game?.die?'骰子 '+game.die+' 點':'尚未擲骰';
  $('location').textContent=game?'所在棋格 '+String(current().position+1).padStart(2,'0')+' · '+siteName(current().position):'沿 01–09 順序走格';
  $('history').replaceChildren(...(game?.history??messages).map(text=>element('li',text)));
  $('teams').replaceChildren();
  if(!game){
    title.replaceChildren(element('h2','準備開局'));
    actions.append(element('p','選擇 2～4 隊，讓校園隊員上場。'),button('開始設定',openSetup,'primary'));
    cast.forEach(({name,role},i)=>{
      const row=element('li');row.append(portrait(i),element('strong',name),element('span',role));$('teams').append(row);
    });
    return;
  }
  const ranking=game.players.map((player,index)=>({index,player,score:assets(index)}));
  const finished=game.phase==='finished';
  if(finished)ranking.sort((a,b)=>b.score-a.score||a.index-b.index);
  ranking.forEach(({player,index,score})=>{
    const row=element('li');row.classList.toggle('current',index===game.turn&&!finished);
    row.append(portrait(index),element('strong',team(index)+' · '+cast[index].name),element('span',finished?score+' 分':coinText(player.coins)+'／'+player.badges+' 章'));
    $('teams').append(row);
  });
  if(finished){
    title.replaceChildren(element('h2','棋局結算'));
    const winners=ranking.filter(row=>row.score===ranking[0].score).map(row=>team(row.index));
    actions.append(element('p',winners.join('、')+(winners.length>1?'並列第一':'獲得第一')+'，'+ranking[0].score+' 分。'),element('p','總分由現金、經營權原價與常規章組成。','subtle'),button('再玩一局',openSetup,'primary'));
  }else{
    const details=element('div');details.append(element('h2',team(game.turn)+'的回合'),element('p','第 '+game.round+'／'+game.rounds+' 輪'));
    const head=element('div',undefined,'turn-head');head.append(portrait(game.turn),details);title.replaceChildren(head);
    const site=sites[current().position],owner=game.owners[current().position];
    if(game.phase==='roll')actions.append(element('p','擲骰後沿校園路線前進。','subtle'),button('擲骰子',roll,'primary'));
    if(game.phase==='move')actions.append(element('p','還有 '+game.remaining+' 格。','subtle'));
    if(game.phase==='buy'){
      const buy=button('購買 · '+coinText(site.cost),()=>purchase(true),'primary');
      buy.disabled=current().coins<site.cost;
      const row=element('div',undefined,'row');row.append(buy,button('略過',()=>purchase(false)));
      actions.append(element('h3',site.detail+'經營權'),element('p','使用費 '+coinText(site.rent)+(buy.disabled?' · 本隊現金不足':''),'subtle'),row);
    }
    if(game.phase==='quiz'){
      if(owner!==null&&owner!==game.turn)actions.append(element('p',game.history[0],'subtle'));
      actions.append(element('h3',site.topic),element('p',site.question));
      actions.append(...site.choices.map((choice,i)=>button(choice,()=>answer(i),'choice')));
    }
    if(game.phase==='feedback'){
      const card=element('div',undefined,'feedback');
      card.append(element('strong',game.answer===site.answer?'答對了，獲得一枚常規章':'可以這樣處理'),element('p',site.reason));
      actions.append(card,button('結束回合',end,'primary'));
    }
    if(game.phase==='end')actions.append(element('p','已回到正門，領取 60 幣。'),button('結束回合',end,'primary'));
  }
  if(focus&&!document.querySelector('dialog[open]'))actions.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
}
function openSetup(){
  $('replace-note').hidden=!game;
  $('setup').showModal();
}
function closeOffer(){
  offer=null;$('offer').hidden=true;$('market-items').hidden=false;
}
function marketItems(){
  const list=$('market-items');
  list.replaceChildren();
  game.owners.forEach((owner,index)=>{
    if(owner!==game.turn)return;
    const card=element('section',undefined,'asset'),row=element('div',undefined,'row');
    row.append(button('售回銀行 · '+coinText(sellPrice(index)),()=>{
      if(game.phase!=='roll'||game.owners[index]!==game.turn)return;
      game.owners[index]=null;current().coins+=sellPrice(index);
      log(team(game.turn)+'把'+siteName(index)+'售回銀行。');
      save();marketItems();$('market').querySelector('[data-close]').focus();
    }),button('向別隊開價',()=>beginOffer(index)));
    card.append(element('h3',siteName(index)),row);list.append(card);
  });
  if(!list.childElementCount)list.append(element('p','這一隊目前沒有可出售的經營權。'));
}
function beginOffer(index){
  offer={index,buyer:null,price:null};
  $('market-items').hidden=true;
  $('offer-title').textContent=siteName(index);
  $('buyer').replaceChildren(...game.players.flatMap((player,i)=>{
    if(i===game.turn)return [];
    const option=element('option',team(i)+'（'+coinText(player.coins)+'）');option.value=i;return [option];
  }));
  $('buyer').disabled=false;$('price').disabled=false;$('price').value=sites[index].cost;
  $('offer-submit').textContent='交給買方確認';$('offer-note').textContent='';
  $('offer').hidden=false;$('buyer').focus();
}
$('setup-form').addEventListener('submit',event=>{
  event.preventDefault();
  const count=Number($('count').value),length=Number($('rounds').value);
  if(!board||moving||!integer(count,2,4)||!rounds.includes(length))return;
  game=newGame(count,length);$('setup').close();save(true);
});
$('offer').addEventListener('submit',event=>{
  event.preventDefault();
  if(!offer||game.phase!=='roll'||game.owners[offer.index]!==game.turn)return;
  if(offer.buyer===null){
    const buyer=Number($('buyer').value),price=Number($('price').value);
    if(buyer===game.turn||!game.players[buyer]||!integer(price,1,99999)||game.players[buyer].coins<price){
      $('offer-note').textContent='請填可支付的正整數價格。';return;
    }
    offer.buyer=buyer;offer.price=price;
    $('buyer').disabled=true;$('price').disabled=true;
    $('offer-note').textContent='請交給'+team(buyer)+'，由買方確認是否支付 '+coinText(price)+'。';
    $('offer-submit').textContent=team(buyer)+'同意交易';return;
  }
  const {index,buyer,price}=offer;
  if(game.players[buyer].coins<price)return;
  game.owners[index]=buyer;game.players[buyer].coins-=price;current().coins+=price;
  log(team(buyer)+'以 '+coinText(price)+' 向'+team(game.turn)+'購入'+siteName(index)+'。');
  $('market').close();closeOffer();save(true);
});
$('offer-cancel').addEventListener('click',()=>{closeOffer();marketItems();$('market').querySelector('[data-close]').focus();});
$('market-open').addEventListener('click',()=>{
  if(game?.phase!=='roll')return;
  closeOffer();marketItems();$('market').showModal();
});
$('market').addEventListener('close',closeOffer);
$('rules-open').addEventListener('click',()=>$('rules').showModal());
$('setup-open').addEventListener('click',openSetup);
document.querySelectorAll('[data-close]').forEach(node=>node.addEventListener('click',()=>node.closest('dialog').close()));
for(const [id,close] of [['overview',false],['follow',true]]){
  $(id).addEventListener('click',()=>{
    $('overview').setAttribute('aria-pressed',!close);$('follow').setAttribute('aria-pressed',close);board?.setView(close);
  });
}
try{
  board=createBoard($('board'),inspect);$('loading').remove();
  cast.forEach(({name,role},index)=>{
    const card=element('figure'),caption=element('figcaption');
    caption.append(element('strong',name),element('small',role));card.append(portrait(index),caption);$('cast').append(card);
  });
  const updateCast=()=>[...$('cast').children].forEach((card,index)=>card.setAttribute('aria-disabled',index>=Number($('count').value)));
  $('count').addEventListener('change',updateCast);updateCast();
  render();
  if(game?.phase==='move')moveNext();
}catch(error){
  console.error(error);
  $('loading').textContent='這個瀏覽器目前無法繪製 3D 校園。請確認瀏覽器已開啟硬體加速，或用另一個瀏覽器重試。';
  $('setup-open').disabled=true;
}
