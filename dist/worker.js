import {enumerate} from './engine.js';
self.onmessage=({data})=>{
  try {
    const start=performance.now();
    const results=enumerate(data.hand,data.minPair,value=>self.postMessage({type:'progress',value}),data.game);
    self.postMessage({type:'done',results,ms:performance.now()-start});
  }catch(error){self.postMessage({type:'error',message:error.message});}
};
