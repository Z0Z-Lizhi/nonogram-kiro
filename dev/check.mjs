// usage: node dev/check.mjs <inputdir> <outputdir> ; prints solved count
import {readFileSync,readdirSync} from 'node:fs';
import {points} from '../kit-lite/program/scorer/checker/check.mjs';
const [i,o]=process.argv.slice(2);let ok=0,bad=[];
for(const id of readdirSync(i).sort()){ if(!/^i\d+$/.test(id))continue;
 const p=readFileSync(`${i}/${id}/puzzle.txt`,'utf8');const [w,h]=p.split('\n')[0].split(' ').map(Number);
 let r;try{r=points({'puzzle.txt':p},{width:w,height:h},{'solution.txt':readFileSync(`${o}/${id}/solution.txt`,'utf8')});}catch(e){r={points:0}}
 if(r.points===1000)ok++;else bad.push(id);}
console.log(ok+'/10',bad.join(' '));process.exit(ok===10?0:1);
