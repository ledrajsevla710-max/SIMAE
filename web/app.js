import {demoData, getRecord, classMetrics, average, saveRecord, removeRecord, SUBJECTS, roles, MATRIX_TYPES} from './model.js';
import {buildScanner,answerSheet} from './scanner.js';
let db=demoData(), page='dashboard', editing=null, filter='';
const $=s=>document.querySelector(s);
const el=(tag,attrs={},...children)=>{
 const n=document.createElement(tag);
 for(const [k,v] of Object.entries(attrs)){
  if(v===undefined||v===null)continue;
  if(k==='class')n.className=v;else if(k==='on')for(const [event,fn] of Object.entries(v))n.addEventListener(event,fn);else if(k==='text')n.textContent=v;else n.setAttribute(k,String(v));
 }
 for(const c of children.flat(Infinity))if(c!==null&&c!==undefined)n.append(c instanceof Node?c:document.createTextNode(String(c)));
 return n;
};
const dateFormat=x=>x?x.split('-').reverse().join('/'):'—';
const label=(collection,id)=>{const x=getRecord(db,collection,id);return x?x.name||x.title||x.code||x.prompt:'—';};
const options=(collection,display)=>db[collection].map(x=>[x.id,display?display(x):label(collection,x.id)]);
const classOptions=()=>options('classes',x=>x.name+' · '+label('schools',x.school)+' · '+x.year);
const teacherOptions=()=>db.staff.filter(x=>x.role==='Professor').map(x=>[x.id,x.name+' · '+label('schools',x.school)]);
const field=(key,name,type='text',extra={})=>({key,name,type,...extra});
const pick=(key,name,opts,extra={})=>field(key,name,'select',{opts,...extra});
const refs=(key,name,collection,display)=>pick(key,name,()=>options(collection,display));
const subject=()=>pick('subject','Componente curricular',SUBJECTS);
const skill=()=>field('skill','Código de habilidade BNCC','text',{placeholder:'Ex.: EF05MA07'});
const withClass=()=>pick('class','Turma',classOptions);
const number=(key,name,min,max,step='1')=>field(key,name,'number',{min,max,step});
const status=(v)=>el('span',{class:'pill'+(['Rascunho','Planejada','Inativa'].includes(v)?' pending':(['Transferido','Concluído'].includes(v)?' neutral':'') )},v);
const data={
 schools:{title:'Escolas',singular:'escola',desc:'Organize as unidades da rede municipal.',fields:[field('name','Nome da escola fictícia','text',{wide:true}),field('code','Código demonstrativo'),pick('status','Situação',['Ativa','Inativa'])],columns:[['Escola',r=>r.name],['Código',r=>r.code],['Situação',r=>status(r.status)]]},
 classes:{title:'Turmas',singular:'turma',desc:'Turmas por escola, ano letivo e série.',fields:[field('name','Código da turma'),refs('school','Escola','schools'),pick('grade','Ano escolar',Array.from({length:9},(_,i)=>[String(i+1),(i+1)+'º ano'])),number('year','Ano letivo',2000,2100),pick('shift','Turno',['Manhã','Tarde','Integral','Noite'])],columns:[['Turma',r=>r.name],['Escola',r=>label('schools',r.school)],['Ano letivo',r=>r.year],['Turno',r=>r.shift],['Alunos',r=>classMetrics(db,r.id).students]]},
 students:{title:'Alunos',singular:'aluno',desc:'Use apenas códigos fictícios. Nenhum dado pessoal é necessário neste ambiente.',fields:[field('code','Código fictício do aluno','text',{placeholder:'DEMO-A07'}),withClass(),pick('status','Situação',['Matriculado','Transferido','Concluído'])],columns:[['Código do aluno',r=>r.code],['Turma',r=>label('classes',r.class)],['Escola',r=>label('schools',getRecord(db,'classes',r.class)?.school)],['Situação',r=>status(r.status)] ]},
 staff:{title:'Equipe escolar',singular:'profissional',desc:'Cadastre perfis fictícios da gestão e docência. Perfis não são contas de login.',fields:[field('name','Nome fictício'),refs('school','Escola','schools'),pick('role','Função',roles)],columns:[['Profissional',r=>r.name],['Escola',r=>label('schools',r.school)],['Função',r=>r.role]]},
 plans:{title:'Planos de aula',singular:'plano',desc:'Planejamento por turma, professor e habilidade curricular.',fields:[field('title','Título','text',{wide:true}),withClass(),pick('teacher','Professor',teacherOptions),subject(),skill(),field('date','Data','date'),pick('status','Situação',['Rascunho','Registrado']),field('description','Objetivos e atividades','textarea',{wide:true})],columns:[['Plano',r=>r.title],['Turma',r=>label('classes',r.class)],['Disciplina',r=>r.subject],['Habilidade',r=>r.skill],['Data',r=>dateFormat(r.date)],['Situação',r=>status(r.status)]]},
 questions:{title:'Banco de questões',singular:'questão',desc:'Questões objetivas e discursivas identificadas por matriz e habilidade.',fields:[subject(),pick('matrix','Matriz de referência',MATRIX_TYPES),field('matrixVersion','Versão da matriz / referência','text',{wide:true,placeholder:'Edição e fonte (ou demonstração)'}),field('skill','Código da habilidade ou descritor','text',{placeholder:'Código da matriz selecionada'}),pick('kind','Tipo',['Objetiva','Discursiva']),field('prompt','Enunciado','textarea',{wide:true}),...['a','b','c','d'].map(x=>field(x,'Alternativa '+x.toUpperCase(),'text',{optional:true})),field('answer','Gabarito ou critério de correção','textarea',{wide:true,placeholder:'A, B, C ou D para objetiva; critério para discursiva'})],columns:[['Enunciado',r=>r.prompt],['Disciplina',r=>r.subject],['Matriz',r=>r.matrix],['Habilidade',r=>r.skill],['Tipo',r=>r.kind]]},
 exams:{title:'Avaliações',singular:'avaliação',desc:'Monte avaliações por disciplina e turma, com opção de impressão.',fields:[field('title','Título','text',{wide:true}),withClass(),subject(),field('cycle','Mês de referência','month'),field('date','Data de aplicação','date'),pick('status','Situação',['Planejada','Aplicada']),field('questions','Questões da avaliação','multiple',{wide:true,opts:()=>options('questions',x=>x.subject+' · '+x.prompt)})],columns:[['Avaliação',r=>r.title],['Turma',r=>label('classes',r.class)],['Disciplina',r=>r.subject],['Mês',r=>r.cycle],['Data',r=>dateFormat(r.date)],['Questões',r=>r.questions.length],['Situação',r=>status(r.status)]]},
 results:{title:'Resultados',singular:'resultado',desc:'Registre notas de 0 a 100 de avaliações aplicadas.',fields:[pick('exam','Avaliação aplicada',()=>db.exams.filter(x=>x.status==='Aplicada').map(x=>[x.id,x.title+' · '+label('classes',x.class)])),pick('student','Aluno matriculado',()=>db.students.filter(x=>x.status==='Matriculado').map(x=>[x.id,x.code+' · '+label('classes',x.class)])),number('score','Nota (%)',0,100,'0.1')],columns:[['Aluno',r=>label('students',r.student)],['Avaliação',r=>label('exams',r.exam)],['Turma',r=>label('classes',getRecord(db,'exams',r.exam)?.class)],['Resultado',r=>r.score+'%']]},
 indicators:{title:'Indicadores oficiais',singular:'indicador',desc:'Registros de teste digitados manualmente (sem importação oficial nesta versão).',fields:[pick('source','Origem',['SAEB','SAEPI','IDEB','Avaliação própria']),number('year','Ano de referência',2000,2100),refs('school','Escola','schools'),field('metric','Indicador'),number('value','Valor',0,100000,'0.01'),field('unit','Unidade (ex.: pontos)')],columns:[['Fonte',r=>r.source],['Escola',r=>label('schools',r.school)],['Ano',r=>r.year],['Indicador',r=>r.metric],['Valor',r=>r.value+' '+r.unit]]}
};
const navGroups=[
 ['Visão geral',[['dashboard','◫','Painel inicial'],['reports','▥','Relatórios']]],
 ['Gestão escolar',[['schools','▦','Escolas'],['classes','▤','Turmas'],['students','◉','Alunos'],['staff','♧','Equipe escolar']]],
 ['Gestão pedagógica',[['plans','▧','Planos de aula'],['questions','☷','Banco de questões'],['exams','▣','Avaliações'],['scanner','▢','Correção por câmera'],['results','◈','Resultados'],['indicators','↗','Indicadores']]],
 ['Sistema',[['admin','⚙','Administração']]]
];
function announce(message){$('#status').textContent=message;}
function show(p){
 if(!['dashboard','reports','admin','scanner',...Object.keys(data)].includes(p))return;
 page=p;filter='';render();$('#sidebar').classList.remove('open');$('#menu').setAttribute('aria-expanded','false');$('#main').focus();window.scrollTo(0,0);
}
function nav(){
 $('#nav').replaceChildren(...navGroups.flatMap(([group,items])=>[
 el('div',{class:'nav-group'},group),...items.map(([id,icon,title])=>el('button',{type:'button',class:'nav-button','aria-current':page===id?'page':null,on:{click:()=>show(id)}},el('span',{class:'nav-icon','aria-hidden':'true'},icon),title))]));
}
function head(title,desc,btn){return el('div',{class:'page-head'},el('div',{},el('h1',{},title),el('p',{class:'muted'},desc)),btn||null);}
function metric(label,value,caption){return el('article',{class:'card metric'},el('div',{class:'metric-label'},label),el('div',{class:'value'},value),el('div',{class:'trend'},caption));}
function action(title,desc,target){return el('div',{class:'action-item'},el('div',{},el('strong',{},title),el('small',{},desc)),el('button',{type:'button',class:'tiny',on:{click:()=>show(target)}},'Abrir'));}
function dashboard(){
 const mean=average(db.results.map(x=>x.score));
 return [
 head('Visão geral da rede','Acompanhe a organização escolar e os resultados de aprendizagem.'),
 el('div',{class:'metrics'},metric('Escolas ativas',db.schools.filter(x=>x.status==='Ativa').length,'Unidades demonstrativas'),metric('Turmas cadastradas',db.classes.length,'Ensino Fundamental'),metric('Alunos matriculados',db.students.filter(x=>x.status==='Matriculado').length,'Matrículas atuais'),metric('Média das avaliações',mean===null?'—':mean+'%','Média simples das notas lançadas')),
 el('div',{class:'dashboard-row'},el('article',{class:'card'},el('h2',{},'Aprendizagem por turma'),el('p',{class:'muted'},'Média de resultados lançados · dados fictícios'),...db.classes.map(c=>{let m=classMetrics(db,c.id);return el('div',{class:'bar-row'},el('strong',{},c.name),el('progress',{class:'performance',value:m.mean??0,max:100,'aria-label':'Média '+c.name}),el('span',{},m.mean===null?'—':m.mean+'%'));})),el('article',{class:'card'},el('h2',{},'Ações pedagógicas'),el('p',{class:'muted'},'Acesse os módulos de trabalho.'),el('div',{class:'action-list'},action('Planos de aula',db.plans.filter(x=>x.status==='Rascunho').length+' rascunho(s)','plans'),action('Avaliações',db.exams.filter(x=>x.status==='Planejada').length+' planejada(s)','exams'),action('Indicadores','Registros manuais de teste','indicators')))),
 el('article',{class:'card'},el('h2',{},'Cobertura das avaliações'),el('p',{class:'muted'},'Alunos com pelo menos um resultado de avaliação aplicada.'),...db.classes.map(c=>{const m=classMetrics(db,c.id);return el('div',{class:'action-item'},el('div',{},el('strong',{},c.name),el('small',{},label('schools',c.school))),el('span',{class:'pill'},m.assessed+' de '+m.students));}))
 ];
}
function rowActions(collection,r){
 const buttons=[el('button',{type:'button',class:'tiny',on:{click:()=>openEditor(collection,r.id)}},'Editar'),el('button',{type:'button',class:'tiny danger',on:{click:()=>{if(!window.confirm('Excluir este registro fictício?'))return;try{removeRecord(db,collection,r.id);render();announce('Registro removido.');}catch(e){announce(e.message);}}}},'Excluir')];
 if(collection==='exams') buttons.unshift(el('button',{type:'button',class:'tiny',on:{click:()=>printExam(r.id)}},'Prova'));
 return el('div',{class:'row-actions'},buttons);
}
function table(headers,rows){return el('div',{class:'table-scroll'},el('table',{},el('thead',{},el('tr',{},headers.map(h=>el('th',{scope:'col'},h)))),el('tbody',{},rows.length?rows.map(row=>el('tr',{},row.map(c=>el('td',{},c)))):el('tr',{},el('td',{colspan:headers.length,class:'empty'},'Nenhum registro encontrado.')))));}
function searchable(r,conf){
 return [JSON.stringify(r),...conf.columns.map(([,f])=>{const result=f(r);return result instanceof Node?result.textContent:String(result);})].join(' ').toLocaleLowerCase('pt-BR');
}
function list(collection){
 const conf=data[collection];const search=el('input',{type:'search',placeholder:'Pesquisar registros','aria-label':'Pesquisar registros',value:filter});
 const slot=el('div'),count=el('div',{class:'table-footer'});
 function refresh(){filter=search.value;const rows=db[collection].filter(r=>searchable(r,conf).includes(filter.toLocaleLowerCase('pt-BR').trim()));slot.replaceChildren(table([...conf.columns.map(c=>c[0]),'Ações'],rows.map(r=>[...conf.columns.map(c=>c[1](r)),rowActions(collection,r)])));count.textContent=rows.length+' registro(s)';}
 search.addEventListener('input',refresh);refresh();
 return [head(conf.title,conf.desc,el('button',{type:'button',class:'primary',on:{click:()=>openEditor(collection)}},'+ Novo '+conf.singular)),el('article',{class:'card data-card'},el('div',{class:'toolbar'},el('div',{class:'search'},search)),slot,count)];
}
function report(){
 const rows=db.classes.map(c=>{const m=classMetrics(db,c.id);return [c.name,label('schools',c.school),c.year,m.students,m.assessed,m.results,m.mean===null?'—':m.mean+'%'];});
 return [head('Relatórios de aprendizagem','Indicadores agregados por turma, baseados somente nas notas demonstrativas.',el('button',{type:'button',class:'primary',on:{click:()=>window.print()}},'Imprimir relatório')),el('article',{class:'card data-card'},table(['Turma','Escola','Ano','Alunos','Avaliados','Resultados','Média'],rows)),el('div',{class:'notice'},'As médias representam as notas lançadas e não são equivalentes a indicadores oficiais do SAEB, SAEPI ou IDEB.')];
}
function admin(){
 return [head('Administração','Configuração e estado técnico do ambiente.'),el('div',{class:'details-grid'},
 el('article',{class:'card detail-card'},el('h2',{},'Identidade institucional'),el('p',{},el('strong',{},'GNOSIA — Inteligência Educacional')),el('p',{class:'muted'},'Sistema de Monitoramento da Aprendizagem e Indicadores Educacionais (SIMAE).'),el('p',{},'Versão 0.2.0')),
 el('article',{class:'card detail-card'},el('h2',{},'Acesso e privacidade'),status('Prévia local'),el('p',{class:'muted'},'Nenhum login, sincronização ou dado pessoal real. A autorização no servidor é requisito para produção.')),
 el('article',{class:'card detail-card'},el('h2',{},'Banco de dados'),status('Integração pendente'),el('p',{class:'muted'},'Esquema inicial aplicado no Neon. Não há conexão direta do navegador ao banco.')),
 el('article',{class:'card detail-card'},el('h2',{},'Perfis previstos'),el('div',{class:'action-list'},roles.map(r=>el('div',{class:'action-item'},r,el('span',{class:'pill neutral'},'Planejado'))))))];
}
function openEditor(collection,id=null){
 const conf=data[collection],r=id?getRecord(db,collection,id):{};editing={collection,id};
 $('#dialog-title').textContent=(id?'Editar ':'Novo cadastro de ')+conf.singular;
 $('#dialog-note').textContent='Use apenas dados fictícios. Campos marcados com * são obrigatórios.';
 $('#form-error').textContent='';
 $('#fields').replaceChildren(...conf.fields.map(f=>{
  let input;
  if(f.type==='select'||f.type==='multiple'){
   const opts=typeof f.opts==='function'?f.opts():f.opts;
   input=el('select',{id:'f-'+f.key,name:f.key,multiple:f.type==='multiple'?'':null,size:f.type==='multiple'?4:null,required:f.optional?null:''});
   if(f.type==='select')input.append(el('option',{value:''},'Selecione'));
   for(const item of opts){const [v,t]=Array.isArray(item)?item:[item,item];const o=el('option',{value:v},t);o.selected=Array.isArray(r[f.key])?r[f.key].includes(v):String(r[f.key]??'')===String(v);input.append(o);}
  }else if(f.type==='textarea')input=el('textarea',{id:'f-'+f.key,name:f.key,placeholder:f.placeholder,maxlength:1500,required:f.optional?null:''},r[f.key]??'');
  else input=el('input',{id:'f-'+f.key,name:f.key,type:f.type,min:f.min,max:f.max,step:f.step,placeholder:f.placeholder,required:f.optional?null:'',maxlength:f.type==='text'?160:null,value:r[f.key]??(f.key==='year'?2026:'')});
  return el('div',{class:'field'+(f.wide?' wide':'')},el('label',{for:'f-'+f.key},f.name+(f.optional?'':' *')),input);
 }));
 if(collection==='exams'){
  const s=$('#f-subject'),q=$('#f-questions');const update=()=>{for(const o of q.options){const matches=getRecord(db,'questions',o.value)?.subject===s.value;o.disabled=!matches;o.hidden=!matches;if(!matches)o.selected=false;}};s.addEventListener('change',update);update();
 }
 if(collection==='results'){
  const e=$('#f-exam'),s=$('#f-student');const update=()=>{const cls=getRecord(db,'exams',e.value)?.class;for(const o of s.options){if(!o.value)continue;const ok=getRecord(db,'students',o.value)?.class===cls;o.disabled=!ok;o.hidden=!ok;if(!ok)o.selected=false;}};e.addEventListener('change',update);update();
 }
 $('#editor').showModal();
}
$('#edit-form').addEventListener('submit',event=>{
 event.preventDefault();if(!editing)return;const form=new FormData(event.currentTarget),r=Object.fromEntries(form);
 if(editing.collection==='exams')r.questions=form.getAll('questions');
 try{saveRecord(db,editing.collection,r,editing.id);$('#editor').close();editing=null;render();announce('Registro salvo nesta sessão demonstrativa.');}
 catch(e){$('#form-error').textContent=e.message;}
});
for(const id of ['#cancel','#cancel-top'])$(id).addEventListener('click',()=>{$('#editor').close();editing=null;});
$('#editor').addEventListener('close',()=>{editing=null;});
function printExam(id){
 const r=getRecord(db,'exams',id);if(!r)return;
 const c=getRecord(db,'classes',r.class);
 const itemList=r.questions.map((qid,i)=>{const q=getRecord(db,'questions',qid);if(!q)return null;return el('div',{class:'question-print'},el('strong',{},(i+1)+'. '+q.prompt),q.kind==='Objetiva'?el('div',{},...['a','b','c','d'].map(k=>el('p',{},'(  ) '+k.toUpperCase()+'. '+q[k]))):el('div',{class:'answer-lines'},el('p',{},'________________________________________________'),el('p',{},'________________________________________________'),el('p',{},'________________________________________________')));});
 $('#page').replaceChildren(head('GNOSIA · '+r.title,label('schools',c?.school)+' | '+label('classes',r.class)+' | '+dateFormat(r.date),el('div',{class:'row-actions'},el('button',{class:'subtle',type:'button',on:{click:()=>show('exams')}},'Voltar'),el('button',{class:'primary',type:'button',on:{click:()=>window.print()}},'Imprimir prova'))),el('article',{class:'card'},el('p',{},'Aluno (código): __________________________     Data: ____/____/______'),el('p',{class:'muted'},'Avaliação demonstrativa · '+r.subject+' · '+r.cycle),...itemList));const sheet=answerSheet(r,r.questions.map(q=>getRecord(db,'questions',q)).filter(Boolean));if(sheet)$('#page').append(el('section',{class:'card answer-sheet'},el('h2',{},'Cartão-resposta · questões objetivas'),sheet));
 window.scrollTo(0,0);
}
function render(){nav();$('#status').textContent='';$('#page').replaceChildren(...(page==='dashboard'?dashboard():page==='reports'?report():page==='admin'?admin():page==='scanner'?buildScanner({db,el,head,announce}):list(page)));}
$('#menu').addEventListener('click',()=>{const open=$('#sidebar').classList.toggle('open');$('#menu').setAttribute('aria-expanded',String(open));});
$('#reset').addEventListener('click',()=>{if(window.confirm('Restaurar todos os dados fictícios da demonstração?')){db=demoData();show('dashboard');announce('Demonstração restaurada.');}});
render();
let installPrompt=null;
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;$('#install').hidden=false;});
window.addEventListener('appinstalled',()=>{installPrompt=null;$('#install').hidden=true;announce('GNOSIA instalado.');});
if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone)$('#install').hidden=true;
$('#install').addEventListener('click',async()=>{if(installPrompt){try{await installPrompt.prompt();await installPrompt.userChoice;}finally{installPrompt=null;}}else $('#install-help').showModal();});
$('#close-install').addEventListener('click',()=>$('#install-help').close());
if('serviceWorker' in navigator&&window.isSecureContext)navigator.serviceWorker.register('./sw.js').catch(()=>{ /* instalação assistida continua disponível */ });
