import {readdir,writeFile} from 'node:fs/promises'
const dir='.v8-check/v9/'
const shots=(await readdir(dir)).filter(f=>/^(light|dark)-(390|1440)-[a-z0-9-]+\.png$/.test(f))
const names=['home','student-dashboard','study-desk','courses','subject','interactive-labs','suk-ai-tutor','owner-overview','admin-overview','teacher-overview','owner-preview']
const rank=f=>names.indexOf(f.split('-').slice(2).join('-').replace('.png',''))
shots.sort((a,b)=>(rank(a)<0?100:rank(a))-(rank(b)<0?100:rank(b))||a.localeCompare(b,'en',{numeric:true}))
await writeFile(dir+'index.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>LearnNova V9 browser review</title>
<style>
body{font:16px system-ui;background:#e9f7f2;color:#10372f;margin:0}header{background:#004438;color:white;padding:22px 4%;position:sticky;top:0}h1{font-size:22px;margin:0 0 12px}input,select{padding:10px;border:none;border-radius:9px;margin:3px;max-width:94%}
main{padding:22px 4%;display:grid;gap:24px;grid-template-columns:repeat(auto-fit,minmax(min(470px,100%),1fr))}
a{background:white;color:inherit;text-decoration:none;padding:12px;border-radius:16px;display:grid;gap:10px;text-transform:capitalize;box-shadow:0 5px 14px #002b2011}
img{width:100%;height:auto;max-height:62vh;object-fit:contain;border-radius:8px}
[hidden]{display:none}body:has(#theme option[value=dark]:checked){background:#071523;color:white}body:has(#theme option[value=dark]:checked) a{background:#102536}
</style>
<header><h1>LearnNova V9 · ${shots.length} browser captures</h1>
<select id="theme" aria-label="Theme"><option value="light">Emerald daylight</option><option value="dark">Midnight emerald</option></select>
<select id="size" aria-label="Viewport"><option value="1440">Desktop</option><option value="390">Mobile</option></select>
<input type="search" placeholder="Filter by module or role" aria-label="Filter by module or role"></header>
<main></main><script>
const files=${JSON.stringify(shots)},main=document.querySelector('main'),search=document.querySelector('input')
function show(){
 main.replaceChildren()
 for(const file of files){
  const label=file.slice(0,-4).split('-').slice(2).join(' ').replace('owner','super admin')
  if(!file.startsWith(document.querySelector('#theme').value+'-'+document.querySelector('#size').value+'-')||!label.includes(search.value.toLowerCase()))continue
  const a=document.createElement('a'),img=new Image()
  a.href=file;a.textContent=label;img.loading='lazy';img.alt=label;img.src=file;a.append(img);main.append(a)
 }
}
document.oninput=show;show()
</script></html>`)
console.log(shots.length,'screenshots indexed')
