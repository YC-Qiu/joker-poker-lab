import {choose,makeEvaluator,score} from './engine.js';
import {gameDefinition} from './games.js';

export function presets(game){
  const {pays}=gameDefinition(game);
  if(game==='joker')return [
    {name:'200 / 100 / 20',pays},
    {name:'150 / 80 / 20',pays:[800,150,80,...pays.slice(3)]}
  ];
  if(game==='deuces')return [
    {name:'Full Pay',pays},
    {name:'Not So Ugly Ducks',pays:[800,200,25,16,10,4,4,3,2,1,0]},
    {name:'Airport',pays:[800,200,25,15,9,4,4,3,2,1,0]}
  ];
  const pairs={
    jacks:['9/6','9/5','8/6','8/5','7/5','6/5'],bonus:['8/5','7/5','6/5'],
    doubleBonus:['10/7','9/7','9/6'],doubleDoubleBonus:['10/6','9/6','9/5','8/5']
  };
  return pairs[game].map(name=>({name,pays:[...pays.slice(0,-7),...name.split('/').map(Number),...pays.slice(-5)]}));
}

// Compute the optimal return before the deal. Each mask represents the
// intersection of an initial deal with the final hand after the draw.
export function optimalReturn({game,minPair,pays},progress=()=>{}){
  const def=gameDefinition(game),n=def.deckSize,deals=choose(n,5);
  if(pays.length!==def.pays.length)throw Error('Invalid pay table');
  score([],pays);
  const evaluate=makeEvaluator(minPair,game);
  const size=new Uint8Array(32),top=new Uint8Array(32),parent=new Uint8Array(32);
  const offset=new Uint32Array(6),binom=new Uint32Array(5*n);
  for(let k=0;k<=4;k++){
    offset[k+1]=offset[k]+choose(n,k);
    for(let c=k;c<n;c++)binom[k*n+c]=choose(c,k);
  }
  const weight=new Float64Array(32);
  for(let m=0;m<32;m++){
    if(m){
      top[m]=31-Math.clz32(m);
      parent[m]=m^(1<<top[m]);
      size[m]=size[parent[m]]+1;
    }
    weight[m]=1/choose(n-5,5-size[m]);
  }
  const totals=new Float64Array(offset[5]),raw=new Uint32Array(32);
  const cards=new Uint8Array(5),value=new Float64Array(32);
  // Suit permutations have equal pay. Evaluate one ordered representative
  // per orbit in pass two and weight it by the number of distinct permutations.
  const suits=new Uint16Array(5),factorial=[1,1,2,6,24];
  function multiplicity(){
    suits.fill(0);
    for(const c of cards)suits[(c/13)|0]|=1<<(c%13);
    let ways=24,run=1;
    for(let i=1;i<4;i++){
      if(suits[i-1]<suits[i])return 0;
      if(suits[i-1]===suits[i])run++;
      else{ways/=factorial[run];run=1;}
    }
    return ways/factorial[run];
  }
  let sum=0,represented=0;
  for(let pass=0;pass<2;pass++){
    for(let a=0;a<n-4;a++){
      cards[0]=a;
      for(let b=a+1;b<n-3;b++){
        cards[1]=b;
        for(let c=b+1;c<n-2;c++){
          cards[2]=c;
          for(let d=c+1;d<n-1;d++){
            cards[3]=d;
            for(let e=d+1;e<n;e++){
              cards[4]=e;
              const copies=pass?multiplicity():1;
              if(!copies)continue;
              const pay=pays[evaluate(cards)];
              if(!pass&&!pay)continue;
              // Colexicographic rank of each subset of zero to four cards.
              for(let m=1;m<31;m++)raw[m]=raw[parent[m]]+binom[size[m]*n+cards[top[m]]];
              if(!pass){
                for(let m=0;m<31;m++)totals[offset[size[m]]+raw[m]]+=pay;
                continue;
              }
              for(let m=0;m<31;m++)value[m]=totals[offset[size[m]]+raw[m]];
              value[31]=pay;
              // Subtract supersets to exclude every discarded card.
              for(let bit=1;bit<=16;bit*=2)
                for(let base=0;base<32;base+=bit*2)
                  for(let j=base;j<base+bit;j++)value[j]-=value[j+bit];
              let best=pay;
              for(let m=0;m<31;m++)best=Math.max(best,value[m]*weight[m]);
              sum+=copies*best;
              represented+=copies;
            }
          }
        }
      }
      progress((pass+1-choose(n-a-1,5)/deals)/2);
    }
  }
  if(represented!==deals)throw Error('Incomplete enumeration');
  return sum/deals;
}
