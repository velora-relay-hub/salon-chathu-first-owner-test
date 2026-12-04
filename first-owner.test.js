const {test,before,after}=require('node:test');
const assert=require('node:assert');
const fs=require('fs');
const {initializeTestEnvironment,assertSucceeds,assertFails}=require('@firebase/rules-unit-testing');
const OWNER='thOfOFGBKOhnD0bys6CIA9CzUkZ2', OTHER='someOtherUid123';
let env;
before(async()=>{env=await initializeTestEnvironment({projectId:'demo-first-owner',firestore:{rules:fs.readFileSync('firestore.rules','utf8'),host:'127.0.0.1',port:8080}});});
after(async()=>{await env.cleanup();});
async function setup(db,uid){
  const b=db.batch();
  b.set(db.doc('users/'+uid),{username:'owner1',name:'Owner',role:'owner',active:true,createdAt:Date.now()});
  b.set(db.doc('config/business'),{name:'Test Biz'});
  return b.commit();
}
test('correct Owner UID succeeds',async()=>{
  await env.clearFirestore();
  await assertSucceeds(setup(env.authenticatedContext(OWNER).firestore(),OWNER));
});
test('different UID rejected',async()=>{
  await env.clearFirestore();
  await assertFails(setup(env.authenticatedContext(OTHER).firestore(),OTHER));
  await env.withSecurityRulesDisabled(async c=>{const s=await c.firestore().doc('config/business').get();assert.strictEqual(s.exists,false);});
});
test('unauthenticated rejected',async()=>{
  await env.clearFirestore();
  await assertFails(setup(env.unauthenticatedContext().firestore(),OWNER));
});
test('different UID cannot write the Owner UID profile',async()=>{
  await env.clearFirestore();
  await assertFails(setup(env.authenticatedContext(OTHER).firestore(),OWNER));
});
test('after setup, second owner attempt rejected',async()=>{
  await env.clearFirestore();
  await assertSucceeds(setup(env.authenticatedContext(OWNER).firestore(),OWNER));
  await assertFails(env.authenticatedContext(OTHER).firestore().doc('users/'+OTHER).set({username:'x',name:'X',role:'owner',active:true,createdAt:1}));
});
