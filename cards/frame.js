(()=>{
 const frames=[...document.querySelectorAll('iframe[data-note-region]')]
 function resize(frame,height){
  if(!Number.isFinite(height)||height<0)return
  frame.style.height=Math.min(30000,Math.ceil(height))+'px'
 }
 addEventListener('message',event=>{
  if(event.origin!==location.origin||event.data?.type!=='tutorial-card-height')return
  const frame=frames.find(f=>f.contentWindow===event.source&&f.dataset.noteRegion===event.data.region)
  if(frame)resize(frame,event.data.height)
 })
 for(const frame of frames){
  const measure=()=>{
   const d=frame.contentDocument,main=d?.querySelector('main')
   if(main)resize(frame,d.querySelector('#list article')?main.getBoundingClientRect().height:0)
  }
  frame.addEventListener('load',measure);measure()
 }
})()
