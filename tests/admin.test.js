import test from 'node:test';
import assert from 'node:assert/strict';
import {networkRows,matches} from '../web/admin.js';
import {demoData} from '../web/model.js';

test('escola, função e pesquisa sem acentos',()=>{
 const db=demoData(),rows=networkRows(db,'esc-1');
 assert.equal(rows.schools.length,1);
 assert.equal(rows.staff.length,2);
 assert.equal(rows.classes.length,2);
 assert.equal(rows.staff.filter(r=>matches(r,'gestao','Gestor escolar')).length,1);
 assert.equal(rows.staff.filter(r=>matches(r,'gestao','Professor')).length,0);
 assert.equal(rows.classes[0].coverage.assessed,2);
 assert.equal(networkRows(db,'inexistente').staff.length,0);
});
test('planos ausentes e rascunhos separados por escola',()=>{
 const db=demoData();
 assert.deepEqual(networkRows(db,'esc-1').tasks.map(r=>r.tag),['Sem plano']);
 assert.deepEqual(networkRows(db,'esc-2').tasks.map(r=>r.tag),['Rascunho']);
 db.plans[1].status='Registrado';
 assert.equal(networkRows(db,'esc-2').tasks.length,0);
});
test('nota zero é válida e transferências não geram pendência',()=>{
 const db=demoData();
 db.results[0].score=0;
 db.results.pop();
 const tasks=()=>networkRows(db).tasks.filter(r=>r.target==='results');
 assert.deepEqual(tasks().map(r=>r.record),['av-2']);
 db.students.find(s=>s.id==='alu-4').status='Transferido';
 assert.equal(tasks().length,0);
});
