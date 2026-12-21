import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {routeEvents} from '../../assets/44e74f88ea44f7a6/route-measure-v1.mjs';

const db=new DatabaseSync(process.env.METRICS_DB||'night-post-counts.sqlite');
db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS replay(id TEXT PRIMARY KEY, expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS daily(day TEXT NOT NULL, event TEXT NOT NULL,
 shift INTEGER NOT NULL, count INTEGER NOT NULL, PRIMARY KEY(day,event,shift));`);
if(process.argv.includes('--report')){
 console.log(JSON.stringify(db.prepare('SELECT * FROM daily ORDER BY day,shift,event').all(),null,2));
 process.exit(0);
}
const origin=process.env.METRICS_ORIGIN||'https://naggibatel.github.io';
const insert=db.prepare('INSERT OR IGNORE INTO replay VALUES (?,?)');
const purge=db.prepare('DELETE FROM replay WHERE expires <= ?');
const count=db.prepare('INSERT INTO daily VALUES (?,?,?,1) ON CONFLICT(day,event,shift) DO UPDATE SET count=count+1');
const eventOk=x=>x&&Object.keys(x).sort().join(',')==='event,id,shift'&&typeof x.id==='string'&&
 /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x.id)&&routeEvents.has(x.event)&&
 Number.isInteger(x.shift)&&x.shift>=0&&x.shift<=3;
let budget=1000, minute=0;
http.createServer(async(req,res)=>{
 const reply=status=>{res.statusCode=status;res.end();};
 if(req.url!=='/v1/events'||req.method!=='POST')return reply(404);
 if(req.headers.origin!==origin||!String(req.headers['content-type']).startsWith('text/plain'))return reply(403);
 res.setHeader('Access-Control-Allow-Origin',origin);
 res.setHeader('Vary','Origin');res.setHeader('Cache-Control','no-store');
 const now=Date.now(),m=Math.floor(now/60000);
 if(m!==minute){minute=m;budget=1000;}
 if(--budget<0)return reply(429);
 let parts=[],bytes=0;
 try{
  for await(const part of req){bytes+=part.length;if(bytes>4096){reply(413);return;}parts.push(part);}
  const batch=JSON.parse(Buffer.concat(parts).toString('utf8'));
  if(!Array.isArray(batch)||!batch.length||batch.length>20||!batch.every(eventOk))return reply(400);
  const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(now);
  db.exec('BEGIN IMMEDIATE');
  try{purge.run(now);for(const x of batch)if(insert.run(x.id,now+8*86400000).changes)count.run(day,x.event,x.shift);db.exec('COMMIT');}
  catch(e){db.exec('ROLLBACK');throw e;}
  reply(204);
 }catch{reply(400);}
}).listen(Number(process.env.PORT)||17868,'127.0.0.1');
