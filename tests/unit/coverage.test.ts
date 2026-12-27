import {grade} from '../../src/learning/grade';
import {readFileSync} from 'node:fs';
import {test,expect} from 'vitest';
import {course,modules} from '../../src/content/curriculum/course';
import {tasks} from '../../src/content/exercises/tasks';
import {assembleExam,exams} from '../../src/content/exercises/exam';

test('у модулей с экзаменом карта связывает каждый текст с его практикой и контролем',()=>{
  for(const plan of exams){
    const subject=modules.find(m=>m.id===plan.id)!;
    const card=readFileSync('docs/'+plan.id.toUpperCase()+'.md','utf8').split('\n');
    for(const [concept] of subject.units){
      const path='src/content/lessons/'+plan.id+'/'+concept+'.mdx';
      const text=readFileSync(path,'utf8');
      const rows=card.filter(line=>line.startsWith('|')&&line.split('|')[1].trim()===concept);
      expect(rows,path).toHaveLength(1);
      const keys=rows[0].match(/[a-z][a-z0-9-]*/g);
      for(const task of tasks.filter(t=>t.concept===concept)) expect(keys,path).toContain(task.id);
      expect(text,path).toMatch(/^## /m);
      expect(text,path).not.toMatch(/^ +- title: .*\x60+ *\d/m);
    }
  }
});
test('для каждого завершённого модуля экзамен проверяет все цели и использует только пройденные темы',()=>{
  const book=course.map(l=>({...l,version:1,tasks:tasks.filter(t=>t.concept===l.concept)}));
  for(const [index,plan] of exams.entries()){
    expect(plan.id).toBe(modules[index].id);
    const exam=assembleExam(plan,book);
    const current=book.filter(l=>l.moduleId===plan.id);
    expect(exam.items.slice(0,current.length).map(item=>item.lessonId)).toEqual(current.map(l=>l.id));
    expect(exam.items.slice(current.length,current.length+exam.prior).map(i=>i.task.concept)).toEqual(plan.review);
    expect(exam.items.slice(-exam.extra).every(i=>i.integration)).toBe(true);
    if(index) expect(exam.prior).toBeGreaterThan(0);
    for(const item of exam.items){
      for(const [seed,v] of item.task.variants.entries()){
        expect(grade(item.task,seed,v.answer,0).independent,item.task.id).toBe(true);
        expect(grade(item.task,seed,v.options?.find(a=>a!==v.answer)??'?',0).correct,item.task.id).toBe(false);
      }
    }
  }
});
