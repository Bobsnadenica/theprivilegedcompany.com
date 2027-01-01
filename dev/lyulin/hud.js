// Reading window dimensions between HUD writes can force a synchronous
// style pass for every floating tag. Read once per resize instead.
export const viewport={width:0,height:0}
function measure(){
 viewport.width=window.innerWidth
 viewport.height=window.innerHeight
}
if(typeof window!=='undefined'){
 measure()
 window.addEventListener('resize',measure)
}

// Setting hidden to its current value can still mutate the DOM in browsers.
export function setHidden(node,hidden){
 if(node.hidden!==!!hidden)node.hidden=!!hidden
}
