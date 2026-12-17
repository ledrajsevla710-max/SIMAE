import test from 'node:test';
import assert from 'node:assert/strict';
import { demoData, average, classMetrics, saveRecord, removeRecord } from '../web/model.js';
test('dados de demonstração independentes e médias corretas',()=>{
 const db=demoData(); assert.equal(average([]),null); assert.equal(average([80,65]),73);
 assert.deepEqual(classMetrics(db,'tur-1'),{students:2,results:2,mean:73,assessed:2});
 db.students.pop();assert.equal(demoData().students.length,6);
});
test('cadastro, edição e unicidade',()=>{
 const db=demoData(),school=saveRecord(db,'schools',{name:'Escola fictícia',code:'DEMO-99',status:'Ativa'});
 assert.equal(db.schools.length,3);
 assert.throws(()=>saveRecord(db,'schools',{name:'Duplicado',code:'demo-99',status:'Ativa'}),/código/);
 saveRecord(db,'schools',{name:'Renomeada',code:'DEMO-99',status:'Ativa'},school.id);
 assert.equal(db.schools.at(-1).name,'Renomeada');
 removeRecord(db,'schools',school.id); assert.equal(db.schools.length,2);
});
test('protege vínculos e histórico',()=>{
 const db=demoData();
 assert.throws(()=>removeRecord(db,'schools','esc-1'),/vinculados/);
 assert.throws(()=>removeRecord(db,'questions','q-1'),/vinculada/);
 assert.throws(()=>saveRecord(db,'students',{code:'DEMO-A01',class:'tur-3',status:'Matriculado'},'alu-1'),/histórico/);
});
test('impede resultados de outra turma e notas fora da escala',()=>{
 const db=demoData();
 assert.throws(()=>saveRecord(db,'results',{exam:'av-1',student:'alu-3',score:90}),/turma/);
 assert.throws(()=>saveRecord(db,'results',{exam:'av-1',student:'alu-1',score:105}),/entre/);
 assert.throws(()=>saveRecord(db,'results',{exam:'av-1',student:'alu-1',score:90}),/já possui/);
 saveRecord(db,'results',{exam:'av-1',student:'alu-1',score:100},'res-1');assert.equal(classMetrics(db,'tur-1').mean,83);
});
test('plano exige professor da escola e habilidade válida',()=>{
 const db=demoData(),r={title:'Plano',class:'tur-1',teacher:'prof-2',subject:'Matemática',skill:'EF05MA07',date:'2026-12-17',description:'Atividade fictícia',status:'Registrado'};
 assert.throws(()=>saveRecord(db,'plans',r),/professor da escola/);
 assert.throws(()=>saveRecord(db,'plans',{...r,teacher:'prof-1',skill:'invalid'}),/habilidade/);
 assert.ok(saveRecord(db,'plans',{...r,teacher:'prof-1'}).id);
});
test('avaliação rejeita questões de outras disciplinas e preserva gabaritos',()=>{
 const db=demoData(); const r={title:'Teste',class:'tur-1',subject:'Matemática',date:'2026-12-17',cycle:'2026-12',questions:['q-3'],status:'Planejada'};
 assert.throws(()=>saveRecord(db,'exams',r),/mesma disciplina/);
 assert.throws(()=>saveRecord(db,'questions',db.questions[0],'q-1'),/preserve/);
 assert.ok(saveRecord(db,'exams',{...r,questions:['q-1']}).id);
});
