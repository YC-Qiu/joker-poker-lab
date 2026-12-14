import {optimalReturn} from './rtp.js';
self.onmessage=({data})=>{
  const result=optimalReturn(data,progress=>self.postMessage({progress}));
  self.postMessage({result});
};
