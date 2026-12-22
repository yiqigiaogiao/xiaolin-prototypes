// Isolated walk-through. Replaying a path must never persist bindings or call logs.
const nativePad15=pad
let call15
window.walk15={
 reset(){
  pad=nativePad15
  clearTimeout(callTimer)
  call15=null
  D=seed()
  for(const p of D.people)for(const s of p.hw)instrument(p,s)
  selectedDevice=undefined
 },
 run(op){
  const p=person(),s=p.hw.at(-1)
  switch(op){
   case '@answer':call15.connected=Date.now();renderCall17(call15);break
   case '@padList':pad=true;D.pad=p.dev;D.login[p.dev]=p.id;hardware();break
   case '@detail':pad=false;hardwareDetail(p,s,()=>hardwareList());break
   case '@top':root.querySelector('.ui17').scrollTop=0;break
   case '@search':{
    const input=root.querySelector('.ui17 input')
    input.value=family17(p)[0].name
    input.dispatchEvent(new Event('input'))
    break
   }
  }
 }
}
