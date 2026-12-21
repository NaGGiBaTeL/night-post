import test from 'node:test';
import assert from 'node:assert/strict';
import {isDrag,shelfStep,shelfLabel} from '../assets/44e74f88ea44f7a6/dispatch-input-v1.mjs';
test('Pointer jitter is a tap; a deliberate gesture unlocks drag',()=>{
 assert.equal(isDrag(10,20,16,24),false);
 assert.equal(isDrag(10,20,21,20),true);
 assert.equal(isDrag(30,40,27,51),true);
});
test('Keyboard stays on the correct row and picks the nearest offset column',()=>{
 const grid=[{index:0,x:10,y:15},{index:1,x:40,y:15},{index:2,x:70,y:15},{index:3,x:25,y:90},{index:4,x:55,y:90}];
 assert.equal(shelfStep(grid,0,'ArrowRight'),1);
 assert.equal(shelfStep(grid,2,'ArrowRight'),2);
 assert.equal(shelfStep(grid,2,'ArrowDown'),4);
 assert.equal(shelfStep(grid,3,'ArrowUp'),0);
 assert.equal(shelfStep(grid,4,'Home'),0);
 assert.equal(shelfStep(grid,0,'End'),4);
});
test('Labels never reveal addresses of covered shelves',()=>{
 assert.equal(shelfLabel(0,'','',0),'Полка 1, пустая');
 assert.match(shelfLabel(1,'Транзит','Клёново',1),/Транзит.*сверху: Клёново/);
 assert.equal(shelfLabel(2,'Пломба','Клёново',3,true),'Полка 3, Пломба, закрыта');
});
