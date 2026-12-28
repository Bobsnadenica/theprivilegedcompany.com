// The foil is a visual mask. It has no influence on the ticket draw.
export function scratch(board,open,onReveal,fx){
  const cells=[...board.querySelectorAll('.cell')];
  const ctxs=cells.map((cell,i)=>{
    const canvas=cell.querySelector('canvas');
    const ctx=canvas.getContext('2d');
    const n=canvas.width;
    const g=ctx.createLinearGradient(0,0,n*.8,n);
    ['#bf752a','#ffe8a8','#efbe68','#fff3ba','#dfa549','#ffc969'].forEach((v,j)=>g.addColorStop(j/5,v));
    ctx.fillStyle=g;ctx.fillRect(0,0,n,n);
    ctx.strokeStyle='#ab641d3b';ctx.lineWidth=1.5;
    for(let x=-n;x<2*n;x+=11){
      ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+n,n);ctx.stroke();
    }
    ctx.lineWidth=3;
    ctx.beginPath();ctx.arc(n/2,n/2,n*.33,0,Math.PI*2);ctx.stroke();
    for(const [offset,color] of [[4,'#fff2b1'],[0,'#a86320']]){
      ctx.translate(n/2,n/2+offset);ctx.fillStyle=color;
      ctx.beginPath();ctx.moveTo(0,-n*.27);
      for(let j=0;j<4;j++){
        ctx.quadraticCurveTo(n*.03,-n*.025,n*.21,0);ctx.rotate(Math.PI/2);
        ctx.lineTo(0,-n*.27);
      }
      ctx.fill();ctx.resetTransform();
    }
    ctx.globalCompositeOperation='destination-out';
    if(open.includes(i)) cell.classList.add('open');
    return ctx;
  });
  const coin=document.querySelector('#coin');
  let pointer=null,prev,boxes;
  const coverage=cells.map(()=>new Set());
  function dab(x,y){
    for(let i=0;i<cells.length;i++){
      const box=boxes[i],cell=cells[i];
      if(cell.classList.contains('open'))continue;
      const u=(x-box.x)/box.width,v=(y-box.y)/box.height;
      if(u<0||u>1||v<0||v>1)continue;
      const ctx=ctxs[i];
      ctx.beginPath();ctx.arc(u*200,v*200,55,0,Math.PI*2);ctx.fill();
      for(let a=0;a<10;a++)for(let b=0;b<10;b++){
        if(((a+.5)/10-u)**2+((b+.5)/10-v)**2<.075)coverage[i].add(a*10+b);
      }
      if(coverage[i].size>=36)onReveal(i);
      return;
    }
  }
  function move(e){
    if(pointer!==e.pointerId)return;
    const x=e.clientX,y=e.clientY;
    coin.style.transform=`translate3d(${x-21}px,${y-21}px,0) rotate(${x/2}deg)`;
    const steps=prev?Math.ceil(Math.hypot(x-prev.x,y-prev.y)/6):1;
    for(let j=1;j<steps;j++)dab(prev.x+(x-prev.x)*j/steps,prev.y+(y-prev.y)*j/steps);
    dab(x,y);
    prev={x,y};
  }
  function end(e){
    if(pointer!==e.pointerId)return;
    pointer=null;prev=null;coin.hidden=true;
  }
  board.onpointerdown=e=>{
    if(pointer!==null||e.button!==0||!e.isPrimary||board.dataset.locked)return;
    fx();
    pointer=e.pointerId;
    boxes=cells.map(cell=>cell.getBoundingClientRect());
    board.setPointerCapture(pointer);
    coin.hidden=false;move(e);
  };
  board.onpointermove=move;
  board.onlostpointercapture=board.onpointercancel=board.onpointerup=end;
  // Tap or use the keyboard to open a single spot without a drag.
  board.onclick=e=>{
    if(board.dataset.locked)return;
    const i=cells.indexOf(e.target.closest('.cell'));
    if(i>=0)onReveal(i);
  };
  // Pointer capture sends the click to the board. Resolve a stationary tap here.
  const down={};
  board.addEventListener('pointerdown',e=>{if(pointer===e.pointerId)Object.assign(down,{x:e.clientX,y:e.clientY,cell:e.target.closest('.cell')});});
  board.addEventListener('pointerup',e=>{
    if(!board.dataset.locked && down.cell && Math.hypot(e.clientX-down.x,e.clientY-down.y)<9)onReveal(cells.indexOf(down.cell));
  });
}
