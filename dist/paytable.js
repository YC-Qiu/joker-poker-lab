import {presets} from './rtp.js';
import {GAMES} from './games.js';

const $=s=>document.querySelector(s);
const fields=()=>[...document.querySelectorAll('#pay-table input')];
const preset=$('#preset'),pair=$('#min-pair');
const cache=new Map();
let game,templates,worker,timer;
export function readTable(){
  return {game,minPair:Number(pair.value),pays:[...fields().map(e=>e.valueAsNumber),0]};
}
export function stopReturn(){
  clearTimeout(timer);
  worker?.terminate();
  worker=null;
}
function showReturn(result){
  $('#rtp').textContent=(result*100).toFixed(4)+'%';
  $('#rtp-net').textContent='每下注 100 筹码，期望净收益 '+(result>=1?'+':'')+((result-1)*100).toFixed(4);
}
function refresh(){
  stopReturn();
  const draft=readTable(),key=JSON.stringify(draft);
  preset.value=templates.findIndex(t=>draft.minPair===GAMES[game].minPair&&draft.pays.every((p,i)=>p===t.pays[i]));
  $('#rtp-net').textContent='';
  $('#rtp').textContent='—';
  if($('#panel-settings').hidden||!fields().every(e=>e.validity.valid))return;
  if(cache.has(key)){showReturn(cache.get(key));return;}
  $('#rtp').textContent='…';
  timer=setTimeout(()=>{
    try{
      const active=worker=new Worker(new URL('./rtp-worker.js',import.meta.url),{type:'module'});
      active.onmessage=({data})=>{
        if(worker!==active)return;
        if(data.result===undefined){$('#rtp').textContent='… '+Math.floor(data.progress*100)+'%';return;}
        stopReturn();
        if(cache.size>=50)cache.delete(cache.keys().next().value);
        cache.set(key,data.result);
        showReturn(data.result);
      };
      active.onerror=()=>{if(worker===active){stopReturn();$('#rtp').textContent='计算失败';}};
      active.postMessage(draft);
    }catch{stopReturn();$('#rtp').textContent='计算失败';}
  },300);
}
export function loadTemplates(id){
  game=id;
  templates=presets(game);
  preset.replaceChildren(new Option('自定义','-1'),...templates.map((t,i)=>new Option(t.name,i)));
  preset.options[0].disabled=true;
  $('#settings-message').textContent='';
  refresh();
}
preset.onchange=()=>{
  const template=templates[preset.value];
  if(!template)return;
  fields().forEach((e,i)=>e.value=template.pays[i]);
  pair.value=GAMES[game].minPair;
  refresh();
};
$('#settings-form').oninput=e=>{
  $('#settings-message').textContent='';
  if(e.target!==preset&&e.target!==$('#stake'))refresh();
};
