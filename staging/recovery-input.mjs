// No readline history, clipboard API or shell arguments. Windows Terminal pastes
// arrive as typed bytes. Keep raw mode active even between prompts.
export class InputError extends Error {}
export function terminal(input=process.stdin,output=process.stdout){
 if(!input.isTTY||!output.isTTY||typeof input.setRawMode!=='function')
  throw new InputError('Open an interactive Windows Terminal tab. Do not pipe or redirect input.')
 const wasRaw=!!input.isRaw
 let pending,closed=false,dropLF=false,escape='',pasting=false
 function finish(error){
  if(!pending)return
  const q=pending
  pending=null
  output.write('\n')
  if(error)q.reject(error)
  else q.resolve(q.text)
 }
 function cancel(){
  closed=true
  finish(new InputError('Input cancelled or terminal disconnected.'))
 }
 function data(chunk){
  for(const c of chunk){
   if(c==='\x03'||c==='\x1a'||c==='\x04'){cancel();return}
   if(!pending)continue
   if(dropLF&&c==='\n'){dropLF=false;continue}
   dropLF=false
   if(c==='\x1b'){escape=c;continue}
   if(escape){
    escape+=c
    if(escape==='\x1b[200~')pasting=true
    if(escape==='\x1b[201~')pasting=false
    if(escape.length>12||escape.length>2&&/[A-Za-z~]/.test(c))escape=''
    continue
   }
   if(c==='\x16'){
    output.write('\nPaste with Ctrl+Shift+V or right-click in Windows Terminal. Re-enter this field.\n'+pending.label)
    pending.text=''
    continue
   }
   if(c==='\b'||c==='\x7f'){
    if(pending.text){pending.text=pending.text.slice(0,-1);output.write('\b \b')}
    continue
   }
   if(c==='\r'||c==='\n'){
    if(pasting){pending.invalid=true;continue}
    dropLF=c==='\r'
    if(pending.invalid){
     output.write('\nUse one line without control characters, then press Enter.\n'+pending.label)
     pending.text='';pending.invalid=false
    }else finish()
    continue
   }
   if(c<' '||pending.text.length>=1024){pending.invalid=true;continue}
   pending.text+=c
   output.write(pending.secret?'*':c)
  }
 }
 input.setRawMode(true)
 input.setEncoding('utf8')
 input.on('data',data)
 input.on('end',cancel)
 input.on('error',cancel)
 input.resume()
 return {
  ask(label,secret=false){
   if(closed||pending)throw new InputError('Input cancelled or terminal disconnected.')
   return new Promise((resolve,reject)=>{
    pending={resolve,reject,secret,text:'',label:label+(secret?' [masked] ':' ')}
    output.write(pending.label)
   })
  },
  close(){
   cancel()
   input.off('data',data)
   input.off('end',cancel)
   input.off('error',cancel)
   input.pause()
   if(!input.destroyed)input.setRawMode(wasRaw)
  }
 }
}
