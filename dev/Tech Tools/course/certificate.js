import {lessonCount,chapters} from './path.js';

// A single A4 page with a high-resolution JPEG keeps Cyrillic and Latin
// names identical to the preview without a font download or a PDF service.
function pdf(canvas) {
  const jpeg=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.95).split(',')[1]),c=>c.charCodeAt(0));
  const parts=[], offsets=[];
  let size=0;
  function add(data) {
    // All PDF instructions below are ASCII, so lengths are byte counts.
    parts.push(data);
    size+=data.length;
  }
  function object(body,stream){
    offsets.push(size);
    add(`${offsets.length} 0 obj\n<< ${body}`);
    if(stream){
      add(` /Length ${stream.length} >>\nstream\n`);
      add(stream);
      add('\nendstream');
    }else add(' >>');
    add('\nendobj\n');
  }
  add('%PDF-1.4\n');
  object('/Type /Catalog /Pages 2 0 R');
  object('/Type /Pages /Kids [3 0 R] /Count 1');
  object('/Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R');
  object(`/Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Width ${canvas.width} /Height ${canvas.height} /Filter /DCTDecode`,jpeg);
  object('', 'q 842 0 0 595 0 0 cm /Im0 Do Q');
  const start=size;
  add(`xref\n0 6\n0000000000 65535 f \n`);
  for(const n of offsets)add(`${String(n).padStart(10,'0')} 00000 n \n`);
  add(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts,{type:'application/pdf'});
}

export function certificate(root,lang,date,name,remember){
  const t=(en,bg)=>lang==='bg'?bg:en;
  const canvas=root.querySelector('canvas'), ctx=canvas.getContext('2d');
  const input=root.querySelector('#learner');
  const download=root.querySelector('#pdf'), print=root.querySelector('#print');
  const ink='#192831', gold='#966021', muted='#465665';
  const when=new Date((date||new Date().toISOString().slice(0,10))+'T12:00:00')
    .toLocaleDateString(lang==='bg'?'bg-BG':'en-GB',{dateStyle:'long'});
  function line(label,y,size,color=ink,serif=false,max=1740){
    ctx.fillStyle=color;
    ctx.font=`${serif?'normal':'bold'} ${size}px ${serif?'Georgia,serif':'Manrope,sans-serif'}`;
    ctx.fillText(label,1050,y,max);
  }
  function draw(){
    const value=input.value.trim();
    download.disabled=print.disabled=!value;
    ctx.textAlign='center';
    ctx.fillStyle='#fffbf0';
    ctx.fillRect(0,0,2100,1485);
    ctx.strokeStyle=gold;
    ctx.lineWidth=5;
    ctx.strokeRect(48,48,2004,1389);
    ctx.lineWidth=1.6;
    ctx.strokeRect(66,66,1968,1353);
    ctx.save();
    ctx.translate(1050,221);
    for(let i=0;i<36;i++){
      ctx.rotate(Math.PI/18);
      ctx.beginPath();
      ctx.ellipse(0,0,108,66,0,0,Math.PI*2);
      ctx.stroke();
    }
    ctx.restore();
    line('TB',243,52);
    line('THE PRIVILEGED COMPANY   /   TECH BUDDY',410,36,gold);
    line(t('Certificate of Completion','Сертификат за завършен курс'),545,105,ink,true);
    line(t('Presented to','Издава се на'),653,38,muted);
    line(value||t('Your name','Твоето име'),807,116,value?ink:muted,true,1610);
    ctx.fillStyle=gold;
    ctx.fillRect(350,859,1400,2);
    line(t('for completing the Tech Buddy course','за успешно завършване на курса Tech Buddy'),955,40,muted);
    line(t('IT fundamentals, networks, cloud & AI operations','Основи на ИТ, мрежи, облачни услуги и AIOps'),1055,65,ink,true);
    line(t(`${lessonCount} lessons   ·   ${chapters.length} challenges   ·   Incident simulation`,
      `${lessonCount} урока   ·   ${chapters.length} задачи   ·   Симулация на инцидент`),1160,39,muted);
    line(when,1325,42,gold);
  }
  input.value=name;
  input.oninput=()=>{remember(input.value);draw();};
  draw();
  document.fonts.ready.then(()=>{if(canvas.isConnected)draw();});
  print.onclick=()=>window.print();
  download.onclick=()=>{
    const link=document.createElement('a');
    link.href=URL.createObjectURL(pdf(canvas));
    link.download='Tech-Buddy-'+lang+'.pdf';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  };
}
