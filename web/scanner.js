import {getRecord,saveRecord} from './model.js';
import {SHEET,layout,readSheet,objectiveScore,summarizeSkills} from './omr.js';
const ns='http://www.w3.org/2000/svg';
function svgEl(tag,attrs={},text=''){const n=document.createElementNS(ns,tag);for(const[k,v]of Object.entries(attrs))n.setAttribute(k,v);if(text)n.textContent=text;return n;}
export function answerSheet(exam,questions){
 const rows=questions.filter(q=>q.kind==='Objetiva');if(!rows.length)return null;
 const svg=svgEl('svg',{viewBox:'0 0 680 900',width:680,height:900,role:'img','aria-label':'Folha de respostas com quatro marcadores'});
 svg.append(svgEl('rect',{width:680,height:900,fill:'#fff'}));
 const marks=[[35,35],[645,35],[645,865],[35,865]];
 for(const[x,y]of marks)svg.append(svgEl('rect',{x:x-11,y:y-11,width:22,height:22,fill:'#000'}));
 svg.append(svgEl('text',{x:340,y:58,'text-anchor':'middle','font-size':22,'font-weight':'700'},'GNOSIA · CARTÃO-RESPOSTA'));
 svg.append(svgEl('text',{x:340,y:82,'text-anchor':'middle','font-size':14},'Avaliação: '+exam.id.slice(0,16)+' | Código do aluno: ______________'));
 svg.append(svgEl('text',{x:60,y:104,'font-size':13},'Preencha uma única alternativa por item, sem rasuras.'));
 for(const[x,i]of SHEET.columns.map((x,i)=>[x,i]))svg.append(svgEl('text',{x,y:110,'text-anchor':'middle','font-size':13,'font-weight':'700'},'ABCD'[i]));
 for(const [i,row]of layout(rows.length).entries()){
  const qIndex=questions.findIndex(q=>q.id===rows[i].id)+1;
  svg.append(svgEl('text',{x:112,y:row[0].y+5,'font-size':14},'Q'+String(qIndex).padStart(2,'0')));
  for(const b of row)svg.append(svgEl('circle',{cx:b.x,cy:b.y,r:SHEET.radius,fill:'white',stroke:'black','stroke-width':1.5}));
 }
 svg.append(svgEl('text',{x:340,y:850,'text-anchor':'middle','font-size':12},'Foto: enquadre os quatro quadrados pretos por inteiro.'));
 return svg;
}
export function buildScanner({db,el,head,announce}){
 let selection='',selectedStudent='',exam=null,questions=[],objectives=[],discursive=[],imgData=null,clicks=[],candidates=[],scoreInputs=[],responseInputs=[],reviewed=false,photoGeneration=0,discGeneration=0;
 const selector=el('select',{'aria-label':'Avaliação aplicada'},el('option',{value:''},'Selecione uma avaliação aplicada'),...db.exams.filter(x=>x.status==='Aplicada').map(x=>el('option',{value:x.id},x.title+' · '+getRecord(db,'classes',x.class)?.name+' · '+x.cycle)));
 const student=el('select',{'aria-label':'Aluno fictício'},el('option',{value:''},'Selecione o código do aluno'));
 const content=el('div',{class:'scanner-content'}),report=el('section',{class:'scanner-report',role:'status'}),hint=el('p',{class:'muted'},'Selecione a avaliação para localizar a matriz e as habilidades de cada questão.');
 const field=(name,input)=>el('label',{class:'field'},el('span',{},name),input);
 const clear=()=>{photoGeneration++;discGeneration++;imgData=null;clicks=[];candidates=[];scoreInputs=[];responseInputs=[];reviewed=false;content.replaceChildren();report.replaceChildren();};
 const validation=el('input',{type:'checkbox',id:'scan-confirm'});
 function updateStudents(){
  student.replaceChildren(el('option',{value:''},'Selecione o aluno'),...db.students.filter(x=>x.class===exam?.class&&x.status==='Matriculado').map(x=>el('option',{value:x.id},x.code)));
  selectedStudent='';
 }
 async function loadPhoto(file,canvas,callback){
  if(!file)return;
  if(!/^image\//.test(file.type)||file.size>20*1024*1024)throw new Error('Selecione uma imagem com até 20 MB.');
  const bmp=await createImageBitmap(file);
  try{
   const scale=Math.min(1,2000/Math.max(bmp.width,bmp.height));canvas.width=Math.round(bmp.width*scale);canvas.height=Math.round(bmp.height*scale);
   const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(bmp,0,0,canvas.width,canvas.height);callback(ctx.getImageData(0,0,canvas.width,canvas.height));
  }finally{bmp.close();}
 }
 function scanUI(){
  clear();if(!exam)return;
  questions=exam.questions.map(id=>getRecord(db,'questions',id)).filter(Boolean);
  objectives=questions.filter(q=>q.kind==='Objetiva');discursive=questions.filter(q=>q.kind==='Discursiva');
  hint.textContent=exam.title+' · '+exam.cycle+' · '+questions.length+' questão(ões) · '+[...new Set(questions.map(q=>q.matrix))].join(' + ');
  const obj=el('section',{class:'card'},el('h2',{},'1. Leitura de questões objetivas'));
  const disc=el('section',{class:'card'},el('h2',{},'2. Correção de questões discursivas'));
  const review=el('section',{class:'card'},el('h2',{},'3. Revisar e calcular'));
  validation.checked=false;
  if(objectives.length){
   const camera=el('input',{type:'file',accept:'image/*',capture:'environment',class:'file-input','aria-label':'Fotografar cartão-resposta'});
   const canvas=el('canvas',{class:'scan-canvas','aria-label':'Foto do cartão-resposta. Toque nos quatro marcadores.',hidden:''});
   const msg=el('p',{class:'muted'},'Imprima o cartão GNOSIA junto à prova. Fotografe a página inteira e toque no centro dos quadrados: superior esquerdo, superior direito, inferior direito e inferior esquerdo.');
   const reset=el('button',{class:'subtle',type:'button',disabled:'',on:{click:()=>{clicks=[];paint();msg.textContent='Toque nos quatro marcadores, na ordem indicada.';}}},'Refazer marcação');
   const answerArea=el('div',{class:'review-rows'});
   function buildAnswers(){
    responseInputs=objectives.map((q,i)=>{
     const v=candidates[i]||{answer:'',state:'manual'};
     const select=el('select',{'aria-label':'Resposta objetiva '+(questions.indexOf(q)+1)},...[
      ['?','Revisar / não informada'],['','Em branco'],['A','A'],['B','B'],['C','C'],['D','D']
     ].map(([value,name])=>el('option',{value},name)));
     select.value=v.state==='lida'?v.answer:v.state==='em branco'?'':'?';
     select.addEventListener('change',()=>validation.checked=false);
     answerArea.append(el('div',{class:'review-row'},el('div',{},el('strong',{},'Questão '+(questions.indexOf(q)+1)),el('small',{},q.matrix+' · '+q.skill+' · '+v.state)),select));
     return select;
    });
   }
   function paint(){
    if(!imgData)return;const ctx=canvas.getContext('2d');ctx.putImageData(imgData,0,0);
    clicks.forEach((p,i)=>{ctx.beginPath();ctx.arc(p.x,p.y,Math.max(10,canvas.width/65),0,Math.PI*2);ctx.lineWidth=4;ctx.strokeStyle='#01a674';ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold 24px sans-serif';ctx.fillText(String(i+1),p.x+10,p.y-8);});
   }
   camera.addEventListener('change',async()=>{
    let gen=++photoGeneration;try{await loadPhoto(camera.files?.[0],canvas,img=>{if(gen!==photoGeneration)return;imgData=img;clicks=[];canvas.hidden=false;reset.disabled=false;paint();msg.textContent='Toque no centro dos quatro quadrados pretos: 1 superior esquerdo; 2 superior direito; 3 inferior direito; 4 inferior esquerdo.';});}
    catch(e){msg.textContent=e.message;}
   });
   canvas.addEventListener('click',event=>{
    if(!imgData||clicks.length===4)return;const rect=canvas.getBoundingClientRect();clicks.push({x:(event.clientX-rect.left)*canvas.width/rect.width,y:(event.clientY-rect.top)*canvas.height/rect.height});paint();
    if(clicks.length!==4){msg.textContent='Marcadores selecionados: '+clicks.length+' de 4.';return;}
    try{candidates=readSheet(imgData,clicks,objectives.length);answerArea.replaceChildren();buildAnswers();validation.checked=false;msg.textContent='Leitura concluída. Revise cada resposta; marcas duplas ou incertas exigem escolha manual.';}
    catch(e){msg.textContent=e.message;clicks=[];paint();}
   });
   buildAnswers();obj.append(msg,field('Foto do cartão-resposta',camera),canvas,reset,answerArea);
  }else obj.append(el('p',{class:'muted'},'Esta avaliação não contém itens objetivos.'));
  if(discursive.length){
   const file=el('input',{type:'file',accept:'image/*',capture:'environment',class:'file-input','aria-label':'Fotografar respostas discursivas'});
   const preview=el('canvas',{class:'scan-canvas',hidden:'','aria-label':'Imagem das respostas discursivas'});
   const msg=el('p',{class:'muted'},'A foto permanece somente em memória. Compare a resposta manuscrita com o critério de cada item e atribua pontuação. Leitura de manuscritos por IA ainda não está disponível.');
   file.addEventListener('change',async()=>{try{const gen=++discGeneration;await loadPhoto(file.files?.[0],preview,()=>{if(gen===discGeneration)preview.hidden=false;});}catch(e){msg.textContent=e.message;}});
   disc.append(msg,field('Fotografar página discursiva',file),preview);
   for(const q of discursive){
    const input=el('input',{type:'number',min:0,max:1,step:.25,placeholder:'0 a 1','aria-label':'Pontuação discursiva '+(questions.indexOf(q)+1)});
    input.addEventListener('input',()=>validation.checked=false);
    scoreInputs.push(input);
    disc.append(el('div',{class:'rubric'},el('strong',{},'Questão '+(questions.indexOf(q)+1)+' · '+q.matrix+' · '+q.skill),el('p',{},q.prompt),el('p',{class:'muted'},'Critério: '+q.answer),field('Pontuação atribuída (0 a 1)',input)));
   }
  }else disc.append(el('p',{class:'muted'},'Esta avaliação não contém itens discursivos.'));
  const err=el('p',{class:'error',role:'alert'}),confirm=el('label',{class:'check-line'},validation,el('span',{},'Revisei as respostas e os critérios de correção.'));
  const calculate=el('button',{type:'button',class:'primary',on:{click:()=>{
   try{
    err.textContent='';if(!selectedStudent)throw new Error('Selecione o aluno fictício.');
    if(!validation.checked)throw new Error('Confirme que revisou as respostas.');
    if(responseInputs.some(x=>x.value==='?'))throw new Error('Revise todas as respostas objetivas pendentes.');
    if(scoreInputs.some(x=>x.value===''||!x.validity.valid))throw new Error('Informe todas as pontuações discursivas de 0 a 1.');
    const items=[...objectiveScore(objectives,responseInputs.map(x=>x.value)),...discursive.map((q,i)=>({questionId:q.id,matrix:q.matrix,skill:q.skill,points:Number(scoreInputs[i].value),maxPoints:1,reviewed:true}))];
    if(!items.length)throw new Error('Avaliação sem itens.');
    const percent=Math.round(items.reduce((s,x)=>s+x.points,0)/items.reduce((s,x)=>s+x.maxPoints,0)*1000)/10;
    const skillScores=summarizeSkills(items);
    const existing=db.results.find(x=>x.exam===exam.id&&x.student===selectedStudent);
    if(existing&&!window.confirm('Atualizar o resultado fictício já lançado para este estudante?'))return;
    saveRecord(db,'results',{exam:exam.id,student:selectedStudent,score:percent,details:items},existing?.id||null);
    report.replaceChildren(el('div',{class:'card'},el('h2',{},'Resultado revisado'),el('p',{class:'score-number'},percent+'%'),el('p',{class:'muted'},'Percentual interno de acertos/pontos, não proficiência oficial do SAEB ou SAEPI.'),...skillScores.map(s=>el('div',{class:'review-row'},el('strong',{},s.matrix+' · '+s.skill),el('span',{class:'pill'},s.percent+'%')))));
    announce('Resultado demonstrativo registrado.');report.scrollIntoView({behavior:'smooth',block:'nearest'});
   }catch(e){err.textContent=e.message;}
  }}},'Calcular e registrar resultado');
  review.append(confirm,err,calculate);
  content.append(obj,disc,review,report);
 }
 selector.addEventListener('change',()=>{selection=selector.value;exam=getRecord(db,'exams',selection);updateStudents();scanUI();});
 student.addEventListener('change',()=>{selectedStudent=student.value;validation.checked=false;report.replaceChildren();});
 return [head('Correção pelo celular','Fotografe o cartão de respostas e revise os resultados antes de registrar.'),el('article',{class:'card scanner-select'},field('Avaliação',selector),field('Aluno (código fictício)',student),hint),content];
}
