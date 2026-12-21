import {readFileSync,writeFileSync} from 'node:fs';
import {dirname,resolve,extname,join,relative,isAbsolute} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const output=resolve(process.argv[2]||'night-post-review.html');
const esbuild=await import(process.env.ESBUILD_JS?pathToFileURL(resolve(process.env.ESBUILD_JS)):'esbuild');
const mime={'.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'};
const urls=new Map();
function readLocal(file){
 const r=relative(root,file);
 if(r.startsWith('..')||isAbsolute(r))throw Error('Asset is outside the project: '+file);
 return readFileSync(file);
}
function uri(reference,base=root){
 const file=resolve(base,reference);
 if(!urls.has(file)){
  const type=mime[extname(file)];if(!type)throw Error('Unsupported asset: '+reference);
  urls.set(file,'data:'+type+';base64,'+readLocal(file).toString('base64'));
 }
 return urls.get(file);
}
function cssAssets(css,base){
 return css.replace(/url\(\s*["']?([^)"'\s]+)["']?\s*\)/g,(m,path)=>{
  if(!mime[extname(path)]||path.startsWith('#'))return m;
  return 'url("'+uri(path,base)+'")';
 });
}
let html=readLocal(join(root,'index.html')).toString('utf8');
if(!html.includes('PRODUCT_PREVIEW=false'))throw Error('Offline preview switch is missing');
html=html.replace(/<link rel="stylesheet" href="([^"]+)">/g,(_m,path)=>{
 const file=resolve(root,path);
 return '<style>'+cssAssets(readLocal(file).toString('utf8'),dirname(file))+'</style>';
});
html=html.replace(/<style>([\s\S]*?)<\/style>/g,(_m,style)=>'<style>'+cssAssets(style,root)+'</style>');
const inlineAssets=/\.\/assets\/[a-z\d]+\/[a-z\d.-]+\.(?:webp|svg|jpg|mp3)\b/g;
html=html.replace(inlineAssets,path=>uri(path));
const match=html.match(/<script type="module">([\s\S]*?)<\/script>/);
if(!match)throw Error('Game script is missing');
const bundled=await esbuild.build({
 stdin:{contents:match[1].replace('PRODUCT_PREVIEW=false','PRODUCT_PREVIEW=true'),resolveDir:root,sourcefile:'night-post-preview.mjs'},
 bundle:true,write:false,platform:'browser',format:'iife',target:'es2020',minify:true,legalComments:'none',
 plugins:[{name:'inline-atlas-van',setup(build){build.onLoad({filter:/atlas-night-v2\.mjs$/},args=>{
    const mod=readLocal(args.path).toString('utf8');
    const before="new URL('./mail-van.webp',import.meta.url).href";
    if(!mod.includes(before))throw Error('Atlas van source changed');
    return {contents:mod.replace(before,JSON.stringify(uri('./mail-van.webp',dirname(args.path)))),loader:'js'};
 });}}]
});
const code=bundled.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
html=html.replace(match[0],()=>'<script>'+code+'</script>')
 .replace('<title>Ночная почта</title>','<title>Ночная почта · сборка для просмотра</title>')
 .replace('От станции до последнего огня.','Сборка для просмотра · отдельный прогресс');
writeFileSync(output,html,'utf8');
console.log(output,Buffer.byteLength(html));
