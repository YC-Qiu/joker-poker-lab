export const GAMES={
  joker:{name:'Joker Poker',subtitle:'一张鬼牌',deckSize:53,minPair:13,editablePair:true,
    categories:['天然皇家同花顺','五条','鬼牌皇家同花顺','同花顺','四条','葫芦','同花','顺子','三条','两对','高对','未中奖'],
    pays:[800,200,100,50,20,7,5,3,2,1,1,0],sample:[52,12,11,10,20],
    rule:'53 张牌，1 张完全万能鬼牌。默认 K 对或 A 对起付，可调整对子门槛。',
    tip:'鬼牌可以代替任意点数与花色。天然与使用鬼牌的皇家同花顺分别赔付。'},
  jacks:{name:'Jacks or Better',subtitle:'无鬼牌 · J 对起付',deckSize:52,minPair:11,editablePair:false,
    categories:['皇家同花顺','同花顺','四条','葫芦','同花','顺子','三条','两对','J 对或更高','未中奖'],
    pays:[800,50,25,9,6,4,3,2,1,0],sample:[9,22,11,10,3],
    rule:'标准 52 张牌，没有万能牌。J、Q、K、A 的对子起付，较小的对子不赔付。',
    tip:'没有鬼牌或万能牌。J 对及以上起付，默认使用 9/6 示例赔率。'},
  bonus:{name:'Bonus Poker',subtitle:'无鬼牌 · 四条分档',deckSize:52,minPair:11,editablePair:false,
    categories:['皇家同花顺','同花顺','四条 A','四条 2 / 3 / 4','四条 5 至 K','葫芦','同花','顺子','三条','两对','J 对或更高','未中奖'],
    pays:[800,50,80,40,25,8,5,4,3,2,1,0],sample:[12,25,38,2,20],
    rule:'标准 52 张牌，没有万能牌。J 对及以上起付；四条 A、四条 2～4、四条 5～K 分别赔付，不按踢脚牌分档。',
    tip:'四条按点数分为三档。四条 A、四条 2～4 的奖励高于普通四条。'},
  deuces:{name:'Deuces Wild',subtitle:'所有 2 均为万能牌',deckSize:52,minPair:15,editablePair:false,
    categories:['天然皇家同花顺','四张 2','万能牌皇家同花顺','五条','同花顺','四条','葫芦','同花','顺子','三条','未中奖'],
    pays:[800,200,25,15,9,5,3,2,2,1,0],sample:[0,13,12,11,7],
    rule:'标准 52 张牌，四张 2 都是完全万能牌，无额外鬼牌。三条起付；四张 2 单独计奖。',
    tip:'所有 2 都是万能牌，可以代替任意牌。至少三条才中奖；四张 2 有独立大奖。'}
};
export function gameDefinition(id){if(!Object.hasOwn(GAMES,id))throw Error('不支持的玩法。');return GAMES[id];}
