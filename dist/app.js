import {score,ranked,choose} from './engine.js';
import {GAMES} from './games.js';
import {parseSpokenHand,startDictation} from './voice.js';
import {loadTemplates,stopReturn,readTable} from './paytable.js';
import {setupPhoto} from './photo.js';
import {localize,english} from './language.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const RANKS=['2','3','4','5','6','7','8','9','10','J','Q','K','A'],SUITS=['♠','♥','♣','♦'];
const SUIT_NAMES=['黑桃','红桃','梅花','方块'];
const KEY='joker-lab-v2';
let currentGame='joker',profiles={},hand=Array(5).fill(null),hist=null,worker=null,metric='net',display='all',expanded=false,pickerIndex=0,pickerSuit=0,elapsed=0;
try{const saved=JSON.parse(localStorage.getItem(KEY));if(saved&&Object.hasOwn(GAMES,saved.game)){currentGame=saved.game;if(saved.profiles&&typeof saved.profiles==='object')profiles=saved.profiles;}}catch{}
const game=()=>GAMES[currentGame];
const defaults=()=>({pays:[...game().pays],minPair:game().minPair,stake:1});
function loadConfig(){const p=profiles[currentGame];try{if(p&&p.pays.length===game().categories.length&&[11,12,13,14,15].includes(p.minPair)&&(game().editablePair||p.minPair===game().minPair)&&Number.isFinite(p.stake)&&p.stake>0&&p.stake<=1e9){score([],p.pays);return {...p,pays:[...p.pays]};}}catch{}return defaults();}
let config=loadConfig();
function persist(){profiles[currentGame]={...config,pays:[...config.pays]};try{localStorage.setItem(KEY,JSON.stringify({game:currentGame,profiles}));return true;}catch{return false;}}
const fmt=(n,d=4)=>n.toLocaleString('zh-CN',{maximumFractionDigits:d});
const pct=n=>(100*n).toFixed(4)+'%';
const cardName=c=>c===52?'Joker':SUITS[Math.floor(c/13)]+RANKS[c%13];
const longName=c=>c===52?'Joker':SUIT_NAMES[Math.floor(c/13)]+RANKS[c%13];
const pairLabel=()=>currentGame==='deuces'?'三条起付':config.minPair===15?'两对起付':RANKS[config.minPair-2]+' 对起付';
const metricName=()=>({net:'期望净收益',hit:'中奖概率',profit:'净盈利概率'})[metric];
let listening=null,autoRecalculate=false;
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
const displayTranscript=text=>text.replaceAll('鬼牌','Joker');
function voiceStatus(text='',error=false){
  const status=$('#voice-status');
  status.textContent=text;
  status.hidden=!text;
  status.classList.toggle('error',error);
}
function showDictation(open){
  $('#voice-form').hidden=!open;
  $('#voice-type').setAttribute('aria-expanded',String(open));
  $('#voice-type').textContent=open?'收起':'文字录入';
}
function listenUI(busy){
  $('#voice-type').hidden=busy;
  $('#voice-cancel').hidden=!busy;
  $('#speak-label').textContent=busy?'结束报牌':'语音报牌';
  $('#speak').classList.toggle('listening',busy);
  $('#calculate').disabled=busy||!!worker||hand.includes(null);
}
function cancelVoice(){
  const session=listening;
  listening=null;
  session?.cancel();
  listenUI(false);
  showDictation(false);
  voiceStatus();
  $('#dictation').value='';
}
function applyTranscript(text){
  const parsed=parseSpokenHand(text,currentGame);
  if(!parsed.count){
    voiceStatus(parsed.error,true);
    $('#dictation').value=displayTranscript(text);
    showDictation(true);
    return;
  }
  cancelVoice();
  invalidate();
  hand=parsed.hand;
  autoRecalculate=true;
  renderHand();
  if(parsed.complete)calculate();
  else voiceStatus(parsed.error,true);
}
function voiceFailure(code,text=''){
  const messages={
    'not-allowed':'未获得麦克风权限。',
    'service-not-allowed':'浏览器已禁用语音服务。',
    'audio-capture':'麦克风不可用。',
    'no-speech':'没听到报牌，请重试。',
    'network':'语音服务连接失败。',
    'language-not-supported':'语音服务不支持普通话。',
    'unsupported':'当前浏览器不支持直接报牌。'
  };
  listening=null;
  listenUI(false);
  voiceStatus(messages[code]||'语音识别未完成，请重试。',true);
  $('#dictation').value=displayTranscript(text);
  showDictation(true);
}
function speak(){
  if(listening){listening.stop();return;}
  if(worker)return;
  if(!Recognition||!window.isSecureContext){voiceFailure('unsupported',$('#dictation').value);return;}
  showDictation(false);
  voiceStatus('请报五张牌，如黑桃 A、红桃十、梅花三、方块 K、黑桃五。');
  listenUI(true);
  try{
    listening=startDictation(Recognition,{
      game:currentGame,lang:english()?'en-US':'zh-CN',
      onPreview:text=>{
        const {count}=parseSpokenHand(text,currentGame);
        voiceStatus('已听到 '+count+' / 5　'+displayTranscript(text));
      },
      onFinish:text=>{listening=null;listenUI(false);applyTranscript(text);},
      onError:voiceFailure
    });
  }catch{voiceFailure('start');}
}
$('#speak').onclick=speak;
$('#voice-cancel').onclick=cancelVoice;
$('#voice-type').onclick=()=>{
  const open=$('#voice-form').hidden;
  showDictation(open);
  voiceStatus();
  if(open)$('#dictation').focus();
};
$('#voice-form').onsubmit=e=>{e.preventDefault();applyTranscript($('#dictation').value);};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&listening)cancelVoice();});
window.addEventListener('pagehide',cancelVoice);
function suitSvg(c){
  const paths=['M7 1h2v2h2v2h2v2h2v4h-2v2H9v-2H7v2H3v-2H1V7h2V5h2V3h2z M7 11h2v3h2v1H5v-1h2z','M3 2h4v2h2V2h4v2h2v5h-2v2h-2v2H9v2H7v-2H5v-2H3V9H1V4h2z','M6 1h4v2h2v4h-2v2h3V7h2v6h-2v1H9v-3H7v3H3v-1H1V7h2v2h3V7H4V3h2z M7 11h2v3h2v1H5v-1h2z','M7 1h2v2h2v2h2v2h2v2h-2v2h-2v2H9v2H7v-2H5v-2H3V9H1V7h2V5h2V3h2z'];
  const path=c===52?'M1 3h3v3h3V1h2v5h3V3h3v9h-2v3H3v-3H1z M5 8h2v2H5zm4 0h2v2H9z':paths[Math.floor(c/13)];
  return `<svg class="suit" viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" d="${path}"/></svg>`;
}
function cardHtml(c,i,mask=null){
  if(c===null)return `<button class="playing-card empty" data-slot="${i}" aria-label="选择第 ${i+1} 张牌">+</button>`;
  const isWild=currentGame==='deuces'&&c%13===0;
  const cls=`playing-card ${c===52?'joker':([1,3].includes(Math.floor(c/13))?'red':'')} ${isWild?'wild-card':''} ${mask!==null&&!(mask&(1<<i))?'discard':''}`;
  const content=`<span class="rank">${c===52?'Joker':RANKS[c%13]}</span>${suitSvg(c)}${isWild?'<span class="wild-tag">WILD</span>':''}${mask===null?'':`<span class="hold-label">${mask&(1<<i)?'保留':'换掉'}</span>`}`;
  const action=mask===null?'':(mask&(1<<i)?'保留，':'换掉，');
  return `<button class="${cls}" data-slot="${i}" aria-label="第 ${i+1} 张牌：${longName(c)}，${action}点击更换">${content}</button>`;
}
function tab(name){
  if(name!=='hand')cancelVoice();
  $$('.tab-panel').forEach(e=>e.hidden=e.id!=='panel-'+name);
  $$('[data-tab]').forEach(e=>{e.classList.toggle('active',e.dataset.tab===name);e.setAttribute('aria-current',e.dataset.tab===name?'page':'false');});
  if(name==='settings')fillSettings();else stopReturn();
}
function stop(){if(worker){worker.terminate();worker=null;}$('#progress-area').hidden=true;renderHand();}
function invalidate(){stop();hist=null;$('#result-badge').hidden=true;$('#empty-results').hidden=false;$('#filled-results').hidden=true;$('#message').textContent='';$('#message').classList.remove('error');}
function renderHand(){
  $('#hand').innerHTML=hand.map((c,i)=>cardHtml(c,i)).join('');
  const n=hand.filter(c=>c!==null).length;
  $('#hand-count').textContent=n+' / 5';
  $('#calculate').disabled=n!==5||!!worker||!!listening;
  $('#speak').disabled=!!worker;
  $('#calculate').textContent=worker?'正在计算…':n===5?'计算最佳留牌':'选满 5 张牌后计算';
  $('#rule-label').textContent=pairLabel()+' · 换牌一次';
  $('#game-name').textContent=game().name.toUpperCase();
  $('#deck-label').textContent=game().deckSize+' 张牌 · '+(currentGame==='joker'?'1 张 Joker':currentGame==='deuces'?'2 为万能牌':'无 Joker');
  $('#rule-tip').textContent=game().tip+' 弃牌不放回，补牌等概率。';
}
for(const row of [$('#hand'),$('#best-hand')])row.onclick=e=>{
  const slot=e.target.closest('[data-slot]');
  if(!slot)return;
  cancelVoice();
  openPicker(Number(slot.dataset.slot));
};
let quick=false,review=null,newDeal=null;
$('#card-dialog').addEventListener('close',()=>{newDeal=null;});
const selection=()=>review||newDeal||hand;
$('#quick').onclick=()=>{
  cancelVoice();
  if(!hand.includes(null))newDeal=Array(5).fill(null);
  openPicker(Math.max(0,hand.indexOf(null)),true);
};
$('#picker-mode').onclick=()=>{quick=!quick;renderPicker();};
function openPicker(index,fast=false){
  quick=fast;
  pickerIndex=index;
  const c=selection()[index];
  if(c!==null&&c!==52)pickerSuit=Math.floor(c/13);
  renderPicker();if(!$('#card-dialog').open)$('#card-dialog').showModal();}
function renderPicker(){
  const cards=selection();
  $('#card-dialog').classList.toggle('quick',quick);
  $('#suit-tabs').hidden=quick;
  $('#picker-mode').textContent=quick?'按花色选牌':'快速选牌';
  $('#picked').textContent=cards.map(c=>c===null?'·':cardName(c)).join(' ');

  $('#picker-title').textContent=`选择第 ${pickerIndex+1} 张牌`;
  $('#suit-tabs').innerHTML=SUITS.map((s,i)=>`<button class="${[1,3].includes(i)?'red ':''}${i===pickerSuit?'active':''}" data-suit="${i}" aria-label="${SUIT_NAMES[i]}" aria-pressed="${i===pickerSuit}">${s}</button>`).join('');
  $$('[data-suit]').forEach(e=>e.onclick=()=>{pickerSuit=Number(e.dataset.suit);renderPicker();});
  $('#card-grid').innerHTML=Array.from({length:quick?52:13},(_,i)=>{
    const c=quick?i:pickerSuit*13+i,suit=Math.floor(c/13),used=cards.includes(c)&&cards[pickerIndex]!==c;
    return `<button data-card="${c}" class="pick-card ${suit%2?'red ':''}${cards[pickerIndex]===c?'current':''}" ${used?'disabled':''} aria-label="${longName(c)}${used?'，已选择':''}">${RANKS[c%13]}${SUITS[suit]}</button>`;
  }).join('');
  $$('[data-card]').forEach(e=>e.onclick=()=>pick(Number(e.dataset.card)));
  $('#pick-joker').hidden=currentGame!=='joker';
  $('#pick-joker').disabled=cards.includes(52)&&cards[pickerIndex]!==52;
}
function pick(c){
  if(review){
    review[pickerIndex]=c;
    showReview();
    $('#card-dialog').close();
    return;
  }
  if(newDeal){
    newDeal[pickerIndex]=c;
    pickerIndex=newDeal.indexOf(null);
    if(pickerIndex>=0){renderPicker();return;}
    hand=newDeal;
    newDeal=null;
    $('#card-dialog').close();
    calculate();
    return;
  }
  const recalculate=quick||autoRecalculate||!!hist||!!worker;
  invalidate();hand[pickerIndex]=c;renderHand();
  let next=-1;for(let offset=1;offset<5;offset++){const i=(pickerIndex+offset)%5;if(hand[i]===null){next=i;break;}}
  if(next>=0){pickerIndex=next;renderPicker();}
  else{
    $('#card-dialog').close();
    if(recalculate){tab('hand');calculate();}
  }
}
function showReview(){
  $('#review').innerHTML=review.map((c,i)=>cardHtml(c,i)).join('');
  $('#accept-photo').disabled=review.includes(null);
}
$('#review').onclick=e=>{
  const slot=e.target.closest('[data-slot]');
  if(slot)openPicker(Number(slot.dataset.slot));
};
setupPhoto({
  start(){cancelVoice();stop();},
  preview(cards){review=cards;showReview();},
  accept(){hand=review.slice();autoRecalculate=true;calculate();},
  close(){review=null;},
  error(){voiceStatus('照片读取失败，请重选。',true);}
});
function fillSettings(){
  $('#min-pair').value=config.minPair;$('#stake').value=config.stake;
  $('#pair-setting').hidden=!game().editablePair;
  $('#game-rule').textContent=game().rule;
  $('#pay-table').innerHTML=game().categories.slice(0,-1).map((name,i)=>`<div class="pay-row"><label for="pay-${i}">${name}${currentGame==='joker'&&i===10?'（按门槛）':''}</label><input id="pay-${i}" type="number" min="0" max="1000000000" step="any" inputmode="decimal" value="${config.pays[i]}" required></div>`).join('');
  loadTemplates(currentGame);
}
function saveSettings(event){
  event.preventDefault();
  const {pays,minPair}=readTable(),stake=Number($('#stake').value);
  try {
    score([],pays);if(!Number.isFinite(stake)||stake<=0||stake>1e9)throw Error('下注需大于 0，且不超过 10 亿。');
    const changedRule=minPair!==config.minPair;config={pays,minPair,stake};
    const saved=persist();
    if(changedRule)invalidate();else if(hist)renderResults();
    $('#settings-message').textContent=saved?'已保存。后续计算使用这张赔率表。':'已应用，但此浏览器无法保存；关闭页面后需要重新填写。';
    $('#settings-message').classList.remove('error');renderHand();
  }catch(error){$('#settings-message').textContent=error.message;$('#settings-message').classList.add('error');}
}
function calculate(){
  if(hand.some(c=>c===null))return;
  cancelVoice();
  invalidate();$('#progress-area').hidden=false;$('#progress-bar').style.width='0%';$('#progress-label').textContent='正在完整枚举 32 种留牌方案…';
  try{
    worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});renderHand();
    const activeWorker=worker;
    worker.onmessage=({data})=>{
      if(activeWorker!==worker)return;
      if(data.type==='progress'){$('#progress-bar').style.width=(data.value*100)+'%';$('#progress-label').textContent=`正在枚举补牌… ${Math.round(data.value*100)}%`;}
      else if(data.type==='done'){hist=data.results;elapsed=data.ms;stop();expanded=false;renderResults();if($('#panel-settings').hidden)tab('results');}
      else fail(data.message);
    };
    worker.onerror=()=>{if(activeWorker===worker)fail('计算未能完成，请重试或使用新版 Chrome / Safari。');};
    worker.postMessage({hand:[...hand],minPair:config.minPair,game:currentGame});
  }catch{fail('浏览器暂不支持后台计算，请使用新版 Chrome / Safari。');}
}
function fail(message){stop();$('#message').textContent=message;$('#message').classList.add('error');}
function holdText(mask){const names=hand.filter((_,i)=>mask&(1<<i)).map(cardName);return names.length===0?'全部换掉':names.length===5?'保留全部 5 张':'保留 '+names.join(' ');}
function metricsHtml(r){
  const cells=[];
  if(display==='all'||metric==='net'){
    cells.push(`<div class="stat"><label>期望净收益（筹码）</label><strong>${r.net>=0?'+':''}${fmt(r.net*config.stake)}</strong></div>`);
    if(display==='all')cells.push(`<div class="stat"><label>平均返还 / 下注</label><strong>${fmt(r.ev)} ×</strong></div>`);
  }
  if(display==='all'||metric==='hit')cells.push(`<div class="stat"><label>中奖概率</label><strong>${pct(r.hit)}</strong><small>含返还本金的情况</small></div>`);
  if(display==='all'||metric==='profit')cells.push(`<div class="stat"><label>净盈利概率</label><strong>${pct(r.profit)}</strong><small>返还超过本局下注</small></div>`);
  return cells.join('');
}
function renderResults(){
  if(!hist)return;
  const list=ranked(score(hist,config.pays),metric),best=list[0];
  const ties=list.filter(r=>Math.abs(r[metric]-best[metric])<1e-12).length;
  $('#empty-results').hidden=true;$('#filled-results').hidden=false;$('#result-badge').hidden=false;
  $('#best-hand').innerHTML=hand.map((c,i)=>cardHtml(c,i,best.mask)).join('');
  $('#hold-summary').textContent=holdText(best.mask);
  $('#tie-label').textContent=ties>1?`${ties} 种方案并列`:metricName()+'优先';
  $('#best-stats').innerHTML=metricsHtml(best);
  $('#distribution').innerHTML=best.hist.map((n,i)=>`<div class="prob-row"><span>${game().categories[i]}${config.pays[i]===0&&i!==config.pays.length-1?'（不赔付）':''}</span><span>${pct(n/best.total)}</span></div>`).join('');
  $('#alternatives').innerHTML=list.slice(1,expanded?32:4).map((r,i)=>{
    const lines=[];
    if(display==='all'||metric==='net')lines.push(`期望净收益 <strong>${r.net>=0?'+':''}${fmt(r.net*config.stake)} 筹码</strong>`);
    if(display==='all')lines.push(`平均返还 <strong>${fmt(r.ev)}×</strong>`);
    if(display==='all'||metric==='hit')lines.push(`中奖 <strong>${pct(r.hit)}</strong>`);
    if(display==='all'||metric==='profit')lines.push(`净盈利 <strong>${pct(r.profit)}</strong>`);
    return `<article class="alternative"><div class="alternative-head"><span class="alternative-rank">${String(i+2).padStart(2,'0')}</span><span class="alternative-title">${holdText(r.mask)}</span></div><div class="alternative-metrics">${lines.map(s=>`<span>${s}</span>`).join('')}</div></article>`;
  }).join('');
  $('#show-all').textContent=expanded?'收起，显示前 4 名':'展开全部 32 种方案';
  $('#calculation-meta').textContent=`${game().name} · 已精确枚举 ${fmt(choose(game().deckSize,5),0)} 个结果 · ${(elapsed/1000).toFixed(2)} 秒 · ${pairLabel()}。`;
}
$$('[data-tab]').forEach(e=>e.onclick=()=>tab(e.dataset.tab));
$('.brand').onclick=e=>{e.preventDefault();tab('hand');};
$('#edit-settings').onclick=()=>tab('settings');$('#back-hand').onclick=$('#change-hand').onclick=()=>tab('hand');
$('#clear').onclick=()=>{cancelVoice();autoRecalculate=false;invalidate();hand=Array(5).fill(null);renderHand();};
$('#sample').onclick=()=>{cancelVoice();autoRecalculate=false;invalidate();hand=[...game().sample];renderHand();$('#message').classList.remove('error');$('#message').textContent='示例牌已填入，点击计算最佳留牌。';};
$('#calculate').onclick=calculate;$('#cancel').onclick=()=>{stop();$('#message').textContent='已取消计算，手牌已保留。';};
$('#close-picker').onclick=()=>$('#card-dialog').close();$('#pick-joker').onclick=()=>pick(52);
$('#card-dialog').onclick=e=>{if(e.target===$('#card-dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}};
$('#settings-form').onsubmit=saveSettings;
$('#reset-settings').onclick=()=>{if(confirm(english()?'Replace this game’s payouts and stake with the defaults?':'恢复当前玩法的示例赔率和默认下注？该玩法的自定义设置将被替换。')){invalidate();config=defaults();const saved=persist();fillSettings();renderHand();$('#settings-message').textContent=saved?'已恢复当前玩法的示例赔率。':'已恢复，但浏览器无法保存设置。';}};
$$('[data-metric]').forEach(e=>e.onclick=()=>{metric=e.dataset.metric;$$('[data-metric]').forEach(b=>{const active=b===e;b.classList.toggle('active',active);b.setAttribute('aria-pressed',active);});renderResults();});
$('#display-mode').onchange=e=>{display=e.target.value;renderResults();};
$('#show-all').onclick=()=>{expanded=!expanded;renderResults();};
$('#game-select').innerHTML=Object.entries(GAMES).map(([id,g])=>`<option value="${id}">${g.name} · ${g.subtitle}</option>`).join('');
$('#game-select').value=currentGame;
$('#game-select').onchange=e=>{cancelVoice();autoRecalculate=false;invalidate();currentGame=e.target.value;config=loadConfig();hand=hand.map(c=>c!==null&&c>=game().deckSize?null:c);const saved=persist();renderHand();fillSettings();$('#settings-message').textContent='';tab('hand');$('#message').textContent=`已切换到 ${game().name}，请确认对应赔率。${saved?'':'当前浏览器无法保存设置。'}`;};
renderHand();fillSettings();
localize(cancelVoice);
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>$('#offline').hidden=false).catch(()=>{});
}
