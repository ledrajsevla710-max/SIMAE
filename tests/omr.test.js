import test from 'node:test';
import assert from 'node:assert/strict';
import {SHEET,layout,readSheet,classifyInk,solveHomography,objectiveScore,summarizeSkills} from '../web/omr.js';
test('marca clara, vazia e ambígua',()=>{
 assert.equal(classifyInk([.03,.9,.04,.03]).answer,'B');
 assert.equal(classifyInk([.03,.08,.04,.03]).state,'em branco');
 assert.equal(classifyInk([.8,.9,.06,.04]).state,'revisar');
});
test('homografia respeita quatro pontos',()=>{
 const pts=[{x:10,y:5},{x:100,y:12},{x:90,y:100},{x:5,y:80}];
 const map=solveHomography(pts);assert.ok(Math.abs(map(1,1).x-90)<.001);assert.ok(Math.abs(map(0,1).y-80)<.001);
});
test('leitura em folha sintética com marcação simples, dupla e vazia',()=>{
 const {width,height,margin}=SHEET,data=new Uint8ClampedArray(width*height*4).fill(255);
 const marks=[[0,1],[1,0],[1,3]];
 const rows=layout(3);
 for(const [r,c] of marks){const {x,y}=rows[r][c];for(let dy=-8;dy<=8;dy++)for(let dx=-8;dx<=8;dx++)if(dx*dx+dy*dy<=64){const i=((y+dy)*width+x+dx)*4;data[i]=data[i+1]=data[i+2]=0;}}
 const res=readSheet({width,height,data},[{x:margin,y:margin},{x:width-margin,y:margin},{x:width-margin,y:height-margin},{x:margin,y:height-margin}],3);
 assert.equal(res[0].answer,'B');assert.equal(res[1].state,'revisar');assert.equal(res[2].state,'em branco');
});
test('pontuação por matriz e habilidade inclui discursiva revisada',()=>{
 const qs=[{id:'q',matrix:'SAEB',skill:'EXEMPLO-01',answer:'B'}];
 const items=[...objectiveScore(qs,['B']),{matrix:'SAEB',skill:'EXEMPLO-01',points:.5,maxPoints:1}];
 assert.equal(summarizeSkills(items)[0].percent,75);
 assert.throws(()=>objectiveScore(qs,['F']),/Revise/);
});
