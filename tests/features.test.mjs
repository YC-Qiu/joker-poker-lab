import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {makeTemplates,locateCards,splitRow,readCards} from '../dist/recognize.js';
import {parseSpokenHand} from '../dist/voice.js';

test('English rank-first and suit-first dictation',()=>{
  for(const s of ['Ace of spades, ten of hearts, three of clubs, king of diamonds and five of spades','spades ace hearts ten clubs three diamonds king spades five'])
    assert.deepEqual(parseSpokenHand(s).hand,[12,21,27,50,3]);
});
test('find a row on a dark background, unrelated box ignored, blank cards stay empty',()=>{
  const width=560,height=300,data=new Uint8ClampedArray(width*height*4);
  const row=splitRow({x:30,y:125,w:500,h:145}).map(b=>({...b,w:90}));
  for(const box of [...row,{x:2,y:3,w:55,h:75}]){
    for(let y=box.y;y<box.y+box.h;y++)data.fill(255,4*(width*y+box.x),4*(width*y+box.x+box.w));
  }
  const image={width,height,data};
  assert.deepEqual(locateCards(image),row);
  assert.deepEqual(readCards(image,row,[]),Array(5).fill(null));
  data.fill(0);
  assert.equal(locateCards(image),null);
});
test('service worker covers the entire static app and icons match manifest',()=>{
  const sw=readFileSync('dist/sw.js','utf8');
  for(const file of readdirSync('dist'))if(file!=='sw.js')assert.ok(sw.includes("'"+file+"'"),file);
  for(const {src,sizes} of JSON.parse(readFileSync('dist/manifest.webmanifest')).icons){
    const png=readFileSync('dist/'+src);
    assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),sizes);
  }
});
test('rank and suit matching leaves duplicate cards blank',()=>{
  // A tiny deterministic raster font exercises both template extraction and recognition.
  const patterns={
    A:['01110','10001','10001','11111','10001','10001','10001'],
    '♥':['01010','11111','11111','01110','00100'],
    '♠':['00100','01110','11111','11111','01110','00100','01110']
  };
  const make=(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)});
  function paint(img,s,x,y,rgba){
    for(const [j,row] of (patterns[s]||[]).entries()){
      for(let i=0;i<row.length;i++)if(row[i]==='1')img.data.set(rgba,4*((y+j)*img.width+x+i));
    }
  }
  let shape;
  const templates=makeTemplates({clearRect(){shape=make(144,100);},
    fillText(s){paint(shape,s,0,0,[0,0,0,255]);},getImageData(){return shape;}});
  const img=make(200,60);
  img.data.fill(255);
  const boxes=splitRow({x:0,y:0,w:200,h:60});
  for(const [i,s] of ['♠','♥','♥','♠',''].entries()){
    const color=s==='♥'?[205,20,50,255]:[0,0,0,255];
    paint(img,'A',i*40+4,4,color);
    paint(img,s,i*40+4,15,color);
  }
  assert.deepEqual(readCards(img,boxes,templates),[12,25,null,null,null]);
});

test('display Joker consistently and keep the Chinese spoken alias',()=>{
  const utterance='黑桃A 红桃十 梅花三 方片五 ';
  assert.deepEqual(parseSpokenHand(utterance+'鬼牌'),parseSpokenHand(utterance+'Joker'));
  assert.equal(parseSpokenHand(utterance+'Joker').hand[4],52);
  assert.match(parseSpokenHand(utterance+'鬼牌','jacks').error,/Joker/);
  for(const file of ['index.html','games.js','app.js','language.js','voice.js']){
    const source=readFileSync('dist/'+file,'utf8').split('\n')
      .filter(line=>!line.startsWith('const marker=')&&!line.startsWith('const displayTranscript=')).join('\n');
    assert.doesNotMatch(source,/鬼牌/);
  }
});

test('metric guide lives in a collapsed disclosure inside payouts',()=>{
  const html=readFileSync('dist/index.html','utf8');
  const payouts=html.slice(html.indexOf('id="panel-settings"'),html.indexOf('id="panel-results"'));
  assert.match(payouts,/<details class="rule-details"><summary>指标说明<\/summary>/);
  assert.equal((payouts.match(/class="guide-item"/g)||[]).length,3);
  assert.equal((html.match(/class="guide-item"/g)||[]).length,3);
  assert.doesNotMatch(html,/KNOW YOUR NUMBERS|赢一手，与赢更多|class="sidebar"/);
});
