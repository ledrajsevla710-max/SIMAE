import {classMetrics} from './model.js';

const normalize=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();

export function networkRows(db,school=''){
 const schools=db.schools.filter(s=>!school||s.id===school);
 const ids=new Set(schools.map(s=>s.id));
 const classes=db.classes.filter(c=>ids.has(c.school));
 const staff=db.staff.filter(p=>ids.has(p.school));
 const names=new Map(schools.map(s=>[s.id,s.name]));
 const rows={schools:[],staff:[],classes:[],tasks:[]};
 for(const s of schools){
  const group=classes.filter(c=>c.school===s.id);
  const n=staff.filter(p=>p.school===s.id).length;
  rows.schools.push({id:s.id,title:s.name,tag:s.status,detail:[s.code,group.length+' turma(s)',n+' profissional(is)'].join(' · ')});
 }
 for(const p of staff){
  rows.staff.push({id:p.id,title:p.name,tag:p.role,detail:names.get(p.school)});
 }
 for(const c of classes){
  const m=classMetrics(db,c.id);
  const title=c.name+' · '+c.year;
  const detail=names.get(c.school)+' · '+c.shift;
  rows.classes.push({id:c.id,title,tag:c.grade+'º ano',detail,coverage:m});
  const plans=db.plans.filter(p=>p.class===c.id);
  const drafts=plans.filter(p=>p.status==='Rascunho');
  const task=(tag,target,record,description)=>rows.tasks.push({title,detail:detail+' · '+description,tag,target,record,classId:c.id});
  if(!plans.length)task('Sem plano','plans',null,'Nenhum plano cadastrado');
  for(const p of drafts)task('Rascunho','plans',p.id,p.title);
  for(const exam of db.exams.filter(e=>e.class===c.id&&e.status==='Aplicada')){
   const scored=new Set(db.results.filter(r=>r.exam===exam.id).map(r=>r.student));
   const missing=db.students.filter(s=>s.class===c.id&&s.status==='Matriculado'&&!scored.has(s.id)).length;
   if(missing)task('Resultados','results',exam.id,exam.title+' · '+missing+' matrícula(s) sem nota');
  }
 }
 return rows;
}

export function matches(row,term,tag){
 return (!tag||row.tag===tag)&&normalize([row.title,row.detail,row.tag].join(' ')).includes(normalize(term));
}
