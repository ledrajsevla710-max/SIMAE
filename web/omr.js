// GNOSIA: OMR protótipo com quatro pontos de calibração manual.
// A folha tem área quadrada/retangular fixa e até 30 itens objetivos.
// A leitura depende de foto nítida, iluminação e marcação. Nunca finaliza a nota sem revisão.
export const SHEET={width:680,height:900,margin:35,columns:[235,340,445,550],firstY:125,step:24,radius:10,maxRows:30};
export function layout(count){
 if(!Number.isInteger(count)||count<1||count>SHEET.maxRows)throw new Error('A folha suporta de 1 a 30 questões objetivas.');
 return Array.from({length:count},(_,i)=>SHEET.columns.map((x,j)=>({x,y:SHEET.firstY+SHEET.step*i,label:'ABCD'[j]})));
}
export function solveHomography(corners){
 if(corners.length!==4)throw new Error('Marque os quatro cantos na ordem indicada.');
 const source=[[0,0],[1,0],[1,1],[0,1]],m=[];
 for(let i=0;i<4;i++){const [u,v]=source[i],{x,y}=corners[i];m.push([u,v,1,0,0,0,-u*x,-v*x,x],[0,0,0,u,v,1,-u*y,-v*y,y]);}
 for(let c=0;c<8;c++){let pivot=c;for(let r=c+1;r<8;r++)if(Math.abs(m[r][c])>Math.abs(m[pivot][c]))pivot=r;
  if(Math.abs(m[pivot][c])<1e-9)throw new Error('Os pontos de calibração não formam uma folha válida.');
  [m[c],m[pivot]]=[m[pivot],m[c]];
  const d=m[c][c];for(let j=c;j<=8;j++)m[c][j]/=d;
  for(let r=0;r<8;r++)if(r!==c){const f=m[r][c];for(let j=c;j<=8;j++)m[r][j]-=f*m[c][j];}
 }
 const p=m.map(x=>x[8]);
 return (u,v)=>{const d=p[6]*u+p[7]*v+1;return {x:(p[0]*u+p[1]*v+p[2])/d,y:(p[3]*u+p[4]*v+p[5])/d};};
}
function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
function validCorners(corners,width,height){
 if(corners.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.y<0||p.x>=width||p.y>=height))return false;
 const cross=(a,b,c)=>(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);
 if(!corners.every((p,i)=>cross(p,corners[(i+1)%4],corners[(i+2)%4])>0))return false;
 return distance(corners[0],corners[1])>=350&&distance(corners[2],corners[3])>=350&&distance(corners[0],corners[3])>=450&&distance(corners[1],corners[2])>=450;
}
const median=v=>{const z=[...v].sort((a,b)=>a-b);return z[Math.floor(z.length/2)];};
function luminance(img,x,y){
 const pc=(Math.round(y)*img.width+Math.round(x))*4;return (0.2126*img.data[pc]+0.7152*img.data[pc+1]+0.0722*img.data[pc+2]);
}
export function classifyInk(ink){
 if(ink.length!==4||ink.some(v=>!Number.isFinite(v)))return {answer:'',state:'revisar'};
 const rank=ink.map((v,i)=>({v,label:'ABCD'[i]})).sort((a,b)=>b.v-a.v);
 if(rank[0].v<.22)return {answer:'',state:'em branco'};
 if(rank[1].v>=.22||rank[0].v-rank[1].v<.18||rank[0].v<.48)return {answer:'',state:'revisar'};
 return {answer:rank[0].label,state:'lida'};
}
export function readSheet(img,corners,count){
 if(!validCorners(corners,img.width,img.height))throw new Error('Use uma foto mais nítida e marque os quatro centros na ordem correta. A área deve ter resolução suficiente.');
 const map=solveHomography(corners);
 const project=(x,y)=>map((x-SHEET.margin)/(SHEET.width-2*SHEET.margin),(y-SHEET.margin)/(SHEET.height-2*SHEET.margin));
 const rows=layout(count);
 return rows.map(row=>{
  const ink=row.map(b=>{
   const inside=[],outside=[];
   for(let dy=-5;dy<=5;dy+=2)for(let dx=-5;dx<=5;dx+=2)if(dx*dx+dy*dy<=27){const p=project(b.x+dx,b.y+dy);inside.push(luminance(img,p.x,p.y));}
   for(const [dx,dy] of [[13,0],[-13,0],[0,13],[0,-13],[13,13],[-13,-13]]){const p=project(b.x+dx,b.y+dy);outside.push(luminance(img,p.x,p.y));}
   const paper=median(outside);if(!Number.isFinite(paper)||paper<70||inside.some(v=>!Number.isFinite(v)))return NaN;
   return Math.min(1,Math.max(0,1-median(inside)/paper));
  });
  return {...classifyInk(ink),ink};
 });
}
export function objectiveScore(questions,answers){
 if(questions.length!==answers.length||answers.some(x=>!['A','B','C','D',''].includes(x)))throw new Error('Revise todas as respostas.');
 return questions.map((q,i)=>({questionId:q.id,matrix:q.matrix,skill:q.skill,answer:answers[i],correct:answers[i]===q.answer,points:answers[i]===q.answer?1:0,maxPoints:1}));
}
export function summarizeSkills(items){
 const groups=new Map();
 for(const item of items){
  if(!Number.isFinite(item.points)||!Number.isFinite(item.maxPoints)||item.points<0||item.maxPoints<=0||item.points>item.maxPoints)throw new Error('Pontuação inválida.');
  const key=item.matrix+'|'+item.skill,old=groups.get(key)||{matrix:item.matrix,skill:item.skill,points:0,maxPoints:0};
  old.points+=item.points;old.maxPoints+=item.maxPoints;groups.set(key,old);
 }
 return [...groups.values()].map(x=>({...x,percent:Math.round(100*x.points/x.maxPoints)}));
}
