// Isolated walk-through. Replaying a path must never persist bindings or call logs.
let call15
window.walk15={
 reset(binding){
  clearTimeout(callTimer)
  call15=null
  D=binding?read():seed()
  for(const p of D.people)for(const s of p.hw)instrument(p,s)
  selectedDevice=undefined
 },
 run(op){
  const p=person()
  switch(op){
   case '@answer':call15.connected=Date.now();renderCall17(call15);break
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
