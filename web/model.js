export const SUBJECTS=['Língua Portuguesa','Matemática','Ciências','História','Geografia','Arte','Educação Física','Língua Inglesa'];
export const MATRIX_TYPES=['SAEB','SAEPI','INTERNA'];
export const roles=['Administrador de rede','Gestor escolar','Coordenação pedagógica','Professor'];
const make = (id,fields) => ({id,...fields});
export function demoData(){
  return {
    schools:[make('esc-1',{name:'Escola Municipal Horizonte (fictícia)',code:'DEMO-01',status:'Ativa'}),make('esc-2',{name:'Escola Municipal Caminhos (fictícia)',code:'DEMO-02',status:'Ativa'})],
    classes:[make('tur-1',{name:'5º A',school:'esc-1',grade:'5',year:2026,shift:'Manhã'}),make('tur-2',{name:'5º B',school:'esc-1',grade:'5',year:2026,shift:'Tarde'}),make('tur-3',{name:'9º A',school:'esc-2',grade:'9',year:2026,shift:'Manhã'})],
    students:[make('alu-1',{code:'DEMO-A01',class:'tur-1',status:'Matriculado'}),make('alu-2',{code:'DEMO-A02',class:'tur-1',status:'Matriculado'}),make('alu-3',{code:'DEMO-A03',class:'tur-2',status:'Matriculado'}),make('alu-4',{code:'DEMO-A04',class:'tur-2',status:'Matriculado'}),make('alu-5',{code:'DEMO-A05',class:'tur-3',status:'Matriculado'}),make('alu-6',{code:'DEMO-A06',class:'tur-3',status:'Matriculado'})],
    staff:[make('prof-1',{name:'Docente demonstrativo 01',school:'esc-1',role:'Professor'}),make('prof-2',{name:'Docente demonstrativo 02',school:'esc-2',role:'Professor'}),make('ges-1',{name:'Gestão demonstrativa 01',school:'esc-1',role:'Gestor escolar'})],
    plans:[make('plan-1',{title:'Leitura e interpretação',class:'tur-1',teacher:'prof-1',subject:'Língua Portuguesa',skill:'EF35LP03',date:'2026-12-01',description:'Identificar a ideia central de um texto curto e discutir em grupo.',status:'Registrado'}),make('plan-2',{title:'Resolução de problemas',class:'tur-3',teacher:'prof-2',subject:'Matemática',skill:'EF09MA03',date:'2026-12-10',description:'Resolver problemas com números reais e justificar estratégias.',status:'Rascunho'})],
    questions:[make('q-1',{subject:'Matemática',skill:'EF05MA07',matrix:'INTERNA',matrixVersion:'Demonstração 2026',kind:'Objetiva',prompt:'Uma biblioteca tem 36 livros e recebe mais 24. Quantos livros passa a ter?',a:'50',b:'60',c:'70',d:'80',answer:'B'}),make('q-2',{subject:'Matemática',skill:'EF05MA07',matrix:'INTERNA',matrixVersion:'Demonstração 2026',kind:'Discursiva',prompt:'Explique uma estratégia para calcular 84 − 27.',a:'',b:'',c:'',d:'',answer:'Espera-se uma estratégia correta, com resultado 57.'}),make('q-3',{subject:'Língua Portuguesa',skill:'EF35LP03',matrix:'INTERNA',matrixVersion:'Demonstração 2026',kind:'Discursiva',prompt:'Escreva uma frase que apresente a ideia central de um texto que você leu em aula.',a:'',b:'',c:'',d:'',answer:'Avaliar coerência e identificação da ideia central.'})],
    exams:[make('av-1',{title:'Diagnóstico de Matemática',class:'tur-1',subject:'Matemática',date:'2026-12-02',cycle:'2026-12',questions:['q-1','q-2'],status:'Aplicada'}),make('av-2',{title:'Diagnóstico de Matemática',class:'tur-2',subject:'Matemática',date:'2026-12-03',cycle:'2026-12',questions:['q-1','q-2'],status:'Aplicada'}),make('av-3',{title:'Avaliação de leitura',class:'tur-3',subject:'Língua Portuguesa',date:'2026-12-04',cycle:'2026-12',questions:['q-3'],status:'Planejada'})],
    results:[make('res-1',{exam:'av-1',student:'alu-1',score:80}),make('res-2',{exam:'av-1',student:'alu-2',score:65}),make('res-3',{exam:'av-2',student:'alu-3',score:90}),make('res-4',{exam:'av-2',student:'alu-4',score:55})],
    indicators:[]
  };
}
export const getRecord=(db,collection,id)=>db[collection].find(r=>r.id===id);
export const average=values=>values.length?Math.round(values.reduce((sum,v)=>sum+v,0)/values.length):null;
export function classMetrics(db,classId){
  const exams=new Set(db.exams.filter(x=>x.class===classId&&x.status==='Aplicada').map(x=>x.id));
  const results=db.results.filter(x=>exams.has(x.exam));
  const students=db.students.filter(x=>x.class===classId&&x.status==='Matriculado');
  return {students:students.length,results:results.length,mean:average(results.map(x=>x.score)),assessed:new Set(results.filter(x=>students.some(s=>s.id===x.student)).map(x=>x.student)).size};
}
const config={
 schools:{required:['name','code','status'],unique:['code'],enums:{status:['Ativa','Inativa']}},
 classes:{required:['name','school','grade','year','shift'],refs:{school:'schools'},enums:{grade:Array.from({length:9},(_,i)=>String(i+1)),shift:['Manhã','Tarde','Integral','Noite']}},
 students:{required:['code','class','status'],unique:['code'],refs:{class:'classes'},enums:{status:['Matriculado','Transferido','Concluído']}},
 staff:{required:['name','school','role'],refs:{school:'schools'},enums:{role:roles}},
 plans:{required:['title','class','teacher','subject','skill','date','description','status'],refs:{class:'classes',teacher:'staff'},enums:{subject:SUBJECTS,status:['Rascunho','Registrado']}},
 questions:{required:['subject','skill','matrix','matrixVersion','kind','prompt','answer'],enums:{subject:SUBJECTS,matrix:MATRIX_TYPES,kind:['Objetiva','Discursiva']}},
 exams:{required:['title','class','subject','date','cycle','status','questions'],refs:{class:'classes'},enums:{subject:SUBJECTS,status:['Planejada','Aplicada']}},
 results:{required:['exam','student','score'],refs:{exam:'exams',student:'students'}},
 indicators:{required:['source','year','school','metric','value','unit'],refs:{school:'schools'},enums:{source:['SAEB','SAEPI','IDEB','Avaliação própria']}}
};
const fail=message=>{throw new Error(message);};
const textKey=v=>String(v??'').trim().toLocaleLowerCase('pt-BR');
const isDate=(v)=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
export function saveRecord(db,collection,raw,id=null){
  const c=config[collection]; if(!c)fail('Módulo inválido.');
  const existing=id?getRecord(db,collection,id):null;
  if(id&&!existing)fail('Registro não encontrado.');
  const r=Object.fromEntries(Object.entries(raw).filter(([k])=>k!=='id').map(([k,v])=>[k,typeof v==='string'?v.trim():v]));
  for(const f of c.required)if(r[f]===undefined||r[f]===null||r[f]===''||(Array.isArray(r[f])&&!r[f].length))fail('Preencha todos os campos obrigatórios.');
  for(const [f,list] of Object.entries(c.enums||{}))if(!list.includes(r[f]))fail('Opção inválida.');
  for(const [f,target] of Object.entries(c.refs||{}))if(!getRecord(db,target,r[f]))fail('Selecione um registro existente.');
  for(const f of c.unique||[])if(db[collection].some(x=>x.id!==id&&textKey(x[f])===textKey(r[f])))fail('Este código já está cadastrado.');
  if('year'in r){r.year=Number(r.year);if(!Number.isInteger(r.year)||r.year<2000||r.year>2100)fail('Informe um ano entre 2000 e 2100.');}
  if('date'in r&&!isDate(r.date))fail('Informe uma data válida.');
  if(collection==='classes'&&db.classes.some(x=>x.id!==id&&x.school===r.school&&x.year===r.year&&textKey(x.name)===textKey(r.name)))fail('Já existe uma turma com esse nome nesse ano.');
  if(collection==='classes'&&existing&&existing.school!==r.school&&db.plans.some(x=>x.class===id))fail('Esta turma tem planejamento vinculado; não altere a escola.');
  if(collection==='students'&&existing&&existing.class!==r.class&&db.results.some(x=>x.student===id))fail('O aluno já possui resultados; preserve seu histórico. Transferência longitudinal será implementada em módulo próprio.');
  if(collection==='staff'&&existing&&db.plans.some(x=>x.teacher===id)&&(existing.school!==r.school||r.role!=='Professor'))fail('O professor tem planos vinculados.');
  if(collection==='plans'){
    const teacher=getRecord(db,'staff',r.teacher),cls=getRecord(db,'classes',r.class);
    if(teacher.role!=='Professor'||teacher.school!==cls.school)fail('Selecione um professor da escola da turma.');
    if(!/^EF\d{2}[A-Z]{2,4}\d{2}$/.test(r.skill))fail('Informe um código de habilidade no formato EF05MA07. A correspondência curricular ainda não é verificada.');
  }
  if(collection==='questions'){
    if(r.matrix==='INTERNA'&&!/^EF\d{2}[A-Z]{2,4}\d{2}$/.test(r.skill))fail('Para avaliação interna, informe um código no formato EF05MA07.');
    if(r.matrix!=='INTERNA'&&!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,49}$/.test(r.skill))fail('Informe o código ou descritor da matriz de referência selecionada.');
    if(existing&&db.exams.some(x=>x.questions.includes(id)))fail('Questão integrante de avaliação: preserve a versão atual e cadastre nova questão.');
    if(r.kind==='Objetiva'&&(!['a','b','c','d'].every(k=>r[k]?.trim())||!['A','B','C','D'].includes(r.answer)))fail('Preencha as quatro alternativas e indique A, B, C ou D como gabarito.');
    if(r.kind==='Discursiva')for(const k of ['a','b','c','d'])r[k]='';
  }
  if(collection==='exams'){
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(r.cycle)||r.date.slice(0,7)!==r.cycle)fail('O mês de referência deve coincidir com a data de aplicação.');
    if(r.questions.length>30)fail('A folha demonstrativa suporta até 30 questões.');
    if(!Array.isArray(r.questions)||r.questions.some(q=>getRecord(db,'questions',q)?.subject!==r.subject))fail('Selecione questões cadastradas da mesma disciplina.');
    if(new Set(r.questions).size!==r.questions.length)fail('Não repita questões.');
    if(existing&&db.results.some(x=>x.exam===id)&&(existing.class!==r.class||existing.subject!==r.subject||existing.cycle!==r.cycle||existing.status!==r.status||JSON.stringify(existing.questions)!==JSON.stringify(r.questions)))fail('Avaliação com resultados: preserve turma, disciplina, questões e situação.');
  }
  if(collection==='results'){
    r.score=Number(r.score);
    if(!Number.isFinite(r.score)||r.score<0||r.score>100)fail('A nota deve estar entre 0 e 100.');
    const exam=getRecord(db,'exams',r.exam),student=getRecord(db,'students',r.student);
    if(exam.class!==student.class||exam.status!=='Aplicada'||student.status!=='Matriculado')fail('Selecione uma avaliação aplicada e um aluno matriculado na turma.');
    if(db.results.some(x=>x.id!==id&&x.exam===r.exam&&x.student===r.student))fail('Este aluno já possui resultado nesta avaliação.');
  }
  if(collection==='indicators'){r.value=Number(r.value);if(!Number.isFinite(r.value)||r.value<0)fail('Informe um valor numérico não negativo.');}
  const newRecord={...r,id:id||globalThis.crypto.randomUUID()};
  if(id)db[collection]=db[collection].map(x=>x.id===id?newRecord:x);else db[collection].push(newRecord);
  return newRecord;
}
export function removeRecord(db,collection,id){
  if(!getRecord(db,collection,id))fail('Registro não encontrado.');
  for(const [key,c] of Object.entries(config))for(const [field,target] of Object.entries(c.refs||{}))if(target===collection&&db[key].some(r=>r[field]===id))fail('Há registros vinculados. Remova ou ajuste os vínculos primeiro.');
  if(collection==='questions'&&db.exams.some(x=>x.questions.includes(id)))fail('A questão está vinculada a uma avaliação.');
  db[collection]=db[collection].filter(x=>x.id!==id);
}
