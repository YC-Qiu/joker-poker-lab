import {GAMES} from './games.js';
const dictionary={
  '示例':'Sample','清空':'Clear','指标说明':'Metrics explained','牌型概率':'Hand probabilities',
  '其他方案':'Other holds','全部 32 种方案':'All 32 holds','返还倍数含本金':'Payouts include the stake',
  '按最优期望计算':'Optimal expected return','已保存':'Saved','已取消':'Canceled',
  '每手只计最高牌型，不含额外奖励。请核对机器赔率。':'Only the highest hand pays. Check the payouts. Extra awards are excluded.',
  '当前浏览器无法保存设置。':'Could not save settings.',
  'Joker Lab 首页':'Joker Lab home','选择玩法':'Game','主导航':'Navigation','♠ 手牌':'♠ Hand','▦ 赔率':'▦ Payouts','▥ 结果':'▥ Results',
  '53 张牌 · 1 张 Joker':'53 cards · Joker','52 张牌 · 无 Joker':'52 cards · No Joker','52 张牌 · 2 为万能牌':'52 cards · Wild 2s',
  '输入当前手牌':'Enter your hand','语音报牌':'Voice input','取消':'Cancel','结束报牌':'Finish','文字录入':'Type cards','收起':'Hide',
  '可用键盘麦克风报牌':'Type or use keyboard dictation','黑桃A 红桃十 梅花三 方块K 黑桃五':'♠A ♥10 ♣3 ♦K ♠5','填入并计算':'Enter and calculate',
  '▦ 快速选牌':'▦ Quick pick','▣ 拍照识牌':'▣ Scan photo','试试示例牌':'Try a sample','清空手牌':'Clear hand','修改赔率':'Edit payouts',
  '选满 5 张牌后计算':'Select 5 cards','计算最佳留牌':'Find best hold','正在计算…':'Calculating…','正在枚举补牌…':'Checking draws…',
  '取消计算':'Cancel','玩法说明':'Rules','玩法与赔率':'Game settings','本机保存':'On device','赔率模板':'Preset','自定义':'Custom',
  '整机理论返还率':'Optimal RTP','当前表格 · 每手按最高期望净收益留牌':'Current table · Optimal expected value on every deal',
  '最低起付对子':'Lowest paying pair','K 对或 A 对':'Kings or aces','仅 A 对':'Aces only','Q 对及以上':'Queens or better','J 对及以上':'Jacks or better','两对起付':'Two pair or better',
  '本局下注（筹码）':'Bet (credits)','赔率 = 总返还 ÷ 本局下注，包含本金':'Payout = total return including stake ÷ bet',
  '最终牌型':'Final hand','返还倍数':'Payout ×','牌型按表中规则优先级结算，每手只计一个最高牌型，换牌一次。不含翻倍、连局倍率或累积奖励机制。示例赔率不代表你的机器。':'One draw. Only the highest qualifying hand pays. Side bets and progressive awards are excluded. Check your machine’s payouts.',
  '保存并应用':'Save and apply','恢复示例赔率':'Restore defaults','先来一手牌':'Start a hand','选好手牌后，这里会显示全部 32 种留牌方案。':'Calculate a hand to compare all 32 holds.',
  '输入手牌':'Enter hand','找到这手牌的最优解':'Best strategy','下一手':'Next hand','下一手 · 语音':'Next · Voice','排序目标':'Rank by','期望净收益':'Net EV','中奖概率':'Hit rate','净盈利概率':'Profit chance',
  '指标显示':'Show','全部指标':'All metrics','仅排序指标':'Selected metric','★ 最佳留牌':'★ Best hold','点牌修改，自动重算':'Tap a card to edit and recalculate',
  '查看最终牌型概率':'Final hand probabilities','其他留牌方案':'Other holds','展开全部 32 种方案':'Show all 32 holds','收起，显示前 4 名':'Show top 4',
  '赢一手，与赢更多':'How to read the odds','期望净收益 · 默认推荐':'Net EV · Default',
  '各种可能返还金额的加权平均，减去本局下注。数值越高，平均收益越高；负数表示平均亏损。':'Average payout minus your bet. Negative values mean an expected loss.',
  '得到任何非零赔付的机会，包含只返还本金的情况。':'Chance of any payout, including a push.',
  '本手赔付超过下注的机会。它表示赚钱的机会，不表示平均能赚多少。':'Chance of getting back more than your bet, regardless of the size of the profit.',
  '完整比较 32 种留牌方式':'Compare all 32 holds','离线可用':'Offline ready','关闭选牌':'Close picker','花色筛选':'Suit','★ Joker':'★ Joker',
  '核对手牌':'Check your cards','关闭照片':'Close photo','拖框圈住横排五张牌，点牌可修改。':'Drag around the row of five cards. Tap a card to correct it.',
  '重新定位':'Auto-detect','重选照片':'Choose photo','确认并计算':'Confirm and calculate','按花色选牌':'By suit','快速选牌':'Quick pick','照片读取失败，请重选。':'Unable to read photo. Try another.',
  '计算失败':'Failed','期望净收益（筹码）':'Net EV (credits)','平均返还 / 下注':'Return / bet','含返还本金的情况':'Includes pushes','返还超过本局下注':'Payout exceeds bet',
  '保留全部 5 张':'Hold all 5','全部换掉':'Discard all','保留':'Hold','换掉':'Draw','平均返还':'Return','净盈利':'Profit','中奖':'Hit',
  '天然皇家同花顺':'Natural royal flush','皇家同花顺':'Royal flush','五条':'Five of a kind','Joker 皇家同花顺':'Joker royal flush','万能牌皇家同花顺':'Wild royal flush',
  '同花顺':'Straight flush','四条':'Four of a kind','葫芦':'Full house','同花':'Flush','顺子':'Straight','三条':'Three of a kind','两对':'Two pair','高对':'High pair','未中奖':'No win','四张 2':'Four deuces','J 对或更高':'Jacks or better',
  '四条 A':'Four aces','四条 2 / 3 / 4':'Four 2s–4s','四条 5 至 K':'Four 5s–Ks','四条 A ＋ 2 / 3 / 4':'Four aces + 2–4','四条 2～4 ＋ A / 2 / 3 / 4':'Four 2s–4s + A–4','四条 A ＋ 5 至 K':'Four aces + 5–K','四条 2～4 ＋ 5 至 K':'Four 2s–4s + 5–K',
  '示例牌已填入，点击计算最佳留牌。':'Sample loaded. Tap Find best hold.','已取消计算，手牌已保留。':'Canceled. Your hand is unchanged.',
  '已保存。后续计算使用这张赔率表。':'Saved and applied.','已应用，但此浏览器无法保存；关闭页面后需要重新填写。':'Applied for this session only.',
  '已恢复当前玩法的示例赔率。':'Defaults restored.','已恢复，但浏览器无法保存设置。':'Defaults restored for this session only.',
  '正在完整枚举 32 种留牌方案…':'Checking all 32 holds…','计算未能完成，请重试或使用新版 Chrome / Safari。':'Calculation failed. Try a current browser.',
  '浏览器暂不支持后台计算，请使用新版 Chrome / Safari。':'Background calculation unavailable. Try a current browser.',
  '未获得麦克风权限。':'Microphone access denied.','浏览器已禁用语音服务。':'Speech service disabled.','麦克风不可用。':'Microphone unavailable.',
  '没听到报牌，请重试。':'No speech detected. Try again.','语音服务连接失败。':'Speech connection failed.','语音服务不支持普通话。':'Language unavailable.',
  '当前浏览器不支持直接报牌。':'Speech recognition unavailable.','语音识别未完成，请重试。':'Speech failed. Try again.',
  '请报五张牌，如黑桃 A、红桃十、梅花三、方块 K、黑桃五。':'Say five cards, for example ace of spades, ten of hearts, three of clubs, king of diamonds, five of spades.',
  '听到超过 5 张，请重新报牌。':'More than five cards. Try again.','有点数没听清，请点空位补牌。':'Unknown rank. Tap an empty slot.',
  '当前玩法没有 Joker，请点空位补牌。':'No Joker in this game. Fill the empty slot.','Joker 后有未识别的内容，请检查手牌。':'Unclear words after Joker. Check your cards.',
  '有重复牌，请点空位补牌。':'Duplicate card. Fill the empty slot.','没听清牌名，请再试一次。':'No cards recognized. Try again.'
};
const descriptions={
  joker:['One Joker','One wild Joker in 53 cards. Kings or better by default.','The Joker is fully wild. Natural and wild royal flushes pay separately.'],
  jacks:['Jacks or better','52 cards. Pairs of jacks or higher pay.','No wild cards. Default table 9/6.'],
  bonus:['Tiered quads','Jacks or better. Quads pay by rank, regardless of kicker.','Four aces and four 2s–4s pay extra.'],
  doubleBonus:['10/7 default','Jacks or better. Quads pay by rank. Two pair pays 1× by default.','The kicker does not affect quads. Default full house, flush and straight pay 10, 7 and 5.'],
  doubleDoubleBonus:['10/6 default','Jacks or better. Low kickers can increase payouts for four aces or four 2s–4s.','Four aces with a 2–4 and four 2s–4s with an A–4 pay extra.'],
  deuces:['Wild twos','All four deuces are wild. Three of a kind or better pays.','Twos can represent any card. Four deuces earn a separate prize.']
};
for(const [key,g] of Object.entries(GAMES)){
  const [sub,rule,tip]=descriptions[key];
  dictionary[g.name+' · '+g.subtitle]=g.name+' · '+sub;
  dictionary[g.rule]=rule;
  dictionary[g.tip+' 每手换牌一次，弃牌不放回。']=tip+' One draw. Discards stay out.';
}
function translate(s){
  if(Object.hasOwn(dictionary,s))return dictionary[s];
  if(s.startsWith('已听到 '))return 'Heard '+s.slice(4);
  if(s.endsWith('（不赔付）'))return translate(s.slice(0,-5))+' (no pay)';
  if(s.endsWith('优先'))return 'By '+translate(s.slice(0,-2));
  return s.replace('高对（按门槛）','High pair (selected minimum)').replace('期望净收益','Net EV')
    .replace('每下注 100 筹码，Net EV ','Net per 100 credits ').replace(' 筹码',' credits')
    .replace(/选择第 (\d) 张牌/,'Pick card $1').replace(/第 (\d) 张牌：/,'Card $1, ')
    .replace(/^第 (\d) 张$/,'Card $1').replace('，已选择',', selected').replace('，点击更换',', tap to change')
    .replace('，保留',', hold').replace('，换掉',', discard').replace('保留 ','Hold ')
    .replace('黑桃','Spades ').replace('红桃','Hearts ').replace('梅花','Clubs ').replace('方块','Diamonds ')
    .replace(' 种方案并列',' tied holds')
    .replace('三条起付','Trips or better').replace('两对起付','Two pair or better').replace(' 对起付',' or better')
    .replace('换牌一次','One draw').replace('正在枚举补牌…','Checking draws…')
    .replace('已精确枚举 ','').replace(' 个结果',' outcomes').replace(' 秒',' s').replace(/。$/,'.')
    .replace('已切换到 ','Switched to ').replace('，请确认对应赔率',' — check payouts')
    .replace('当前浏览器无法保存设置.','Settings could not be saved.')
    .replace(/已录入 (\d) 张，请点空位补牌\./,'$1 cards entered. Fill the empty slots.');
}
let en=false;
try{en=localStorage.getItem('joker-lang')==='en';}catch{}
export const english=()=>en;

// Remember source strings per node so toggling language preserves unsaved
// inputs, the current deal and an in-flight worker. Never write input values.
export function localize(cancelVoice){
  const button=document.querySelector('#language'),sources=new WeakMap();
  const attrs=['aria-label','placeholder','title'];
  function update(node,key,value){
    if(!value)return;
    const saved=sources.get(node)||{};
    const original=value===saved[key]?.translated?saved[key].original:value;
    if(!/[一-龥]/.test(original))return;
    const translated=original.replace(original.trim(),()=>translate(original.trim()));
    saved[key]={original,translated};sources.set(node,saved);
    const next=en?translated:original;
    if(next!==value){
      if(key==='text')node.data=next;
      else node.setAttribute(key,next);
    }
  }
  function walk(node){
    if(node.nodeType===3)update(node,'text',node.data);
    else if(node.nodeType===1&&node!==button){
      for(const key of attrs)update(node,key,node.getAttribute(key));
      for(const child of node.childNodes)walk(child);
    }
  }
  function apply(){
    document.documentElement.lang=en?'en':'zh-CN';
    button.lang=en?'zh-CN':'en';
    button.textContent=en?'中文':'EN';
    walk(document.body);
  }
  button.onclick=()=>{
    cancelVoice();en=!en;
    try{localStorage.setItem('joker-lang',en?'en':'zh-CN');}catch{}
    apply();
  };
  apply();
  new MutationObserver(records=>{
    if(!en)return;
    for(const r of records){
      if(r.type==='childList'){for(const child of r.addedNodes)walk(child);}
      else walk(r.target);
    }
  }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
}
