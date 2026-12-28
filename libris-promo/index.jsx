import React from 'react';
import {AbsoluteFill, Audio, Composition, Img, registerRoot, staticFile, useCurrentFrame} from 'remotion';

const scenes = [
  ['study', null, 'Libris.', 'Mau baca apa hari ini?'],
  ['night','home','Mulai dari\nsebuah peta.', 'Pilih titik di Atlas Cerita.'],
  ['forest','catalog','500 buku\nuntuk dijelajahi.', 'Cari judul atau pilih kategori.'],
  ['rain','mood','Ingin\nbertualang?', 'Pilih buku sesuai suasana hati.'],
  ['study','reader','Buka bab\npertama.', 'Nikmati mode Fokus atau Zen.'],
  ['night',null,'Libris.', 'Temukan bacaanmu hari ini.'],
];
const ease = x => 1-Math.pow(1-Math.min(1,Math.max(0,x)),3);
function Scene({index,t}) {
  const [bg,shot,title,sub]=scenes[index];
  const enter=ease(t/19), copy=ease((t-6)/18);
  const left=index%2===1;
  return <AbsoluteFill style={{background:'#112521',color:'#fff5df',fontFamily:'Georgia',overflow:'hidden'}}>
    <Img src={staticFile(bg+'.jpg')} style={{width:'100%',height:'100%',objectFit:'cover',transform:'scale('+(1.02+t*.0008)+')'}}/>
    <AbsoluteFill style={{background:shot?'rgba(9,27,25,.79)':'radial-gradient(ellipse,#100f0dc9, #110e0944)'}}/>
    {Array.from({length:42},(_,i)=><div key={i} style={{position:'absolute',left:(i*347+t*.15)%1280,top:(i*139+720-t*(.16+i%4*.08))%720,width:2+i%3,height:2+i%3,borderRadius:'50%',background:'#ffda89',opacity:.24+.2*Math.sin(t/18+i)}}/>)}
    {shot && <div style={{position:'absolute',width:742,[left?'right':'left']:45,top:'50%',transform:'translateY(-50%) translateX('+((left?1:-1)*(1-enter)*210)+'px) scale('+(0.965+t*.00044)+')',opacity:enter,borderRadius:13,overflow:'hidden',boxShadow:'0 28px 65px #0009',border:'1px solid #f5d79c77'}}>
      <Img src={staticFile(shot+'.jpg')} style={{width:'100%',display:'block'}}/>
    </div>}
    <div style={{position:'absolute',top:'50%',left:shot?(left?54:834):0,width:shot?420:1280,textAlign:shot?'left':'center',transform:'translateY(calc(-50% + '+(1-enter)*36+'px))',opacity:enter}}>
      <div style={{color:'#f4cf89',font:'bold 16px Arial',letterSpacing:4}}>{shot?'LIBRIS    /    0'+index:'✦   PERPUSTAKAAN DIGITAL   ✦'}</div>
      <div style={{fontSize:shot?55:143,letterSpacing:shot?-2:-7,lineHeight:1.08,whiteSpace:'pre-line',margin:'26px 0 20px'}}>{title}</div>
      <div style={{opacity:copy,font:shot?'22px Arial':'italic 36px Georgia',transform:'translateY('+(1-copy)*15+'px)'}}>{sub}</div>
      {index===5&&<div style={{display:'inline-block',marginTop:36,padding:'14px 27px',background:'#f9dfa7',color:'#192e2a',borderRadius:30,font:'bold 21px Arial',opacity:copy}}>libris-arvirizqi.vercel.app</div>}
    </div>
  </AbsoluteFill>
}
function Film(){
 const f=useCurrentFrame(), index=Math.floor(f/96), t=f%96;
 return <AbsoluteFill style={{background:'#071916'}}>
   <Audio src={staticFile('music.wav')} volume={Math.min(.85,(576-f)/32)}/>
   <Scene index={index} t={t}/>
   {t<10&&index>0&&<AbsoluteFill style={{clipPath:'inset(0 0 0 '+ease(t/10)*100+'%)'}}><Scene index={index-1} t={96+t}/></AbsoluteFill>}
   {t<10&&index>0&&<div style={{position:'absolute',height:'100%',width:5,left:ease(t/10)*1280,background:'#edc681'}}/>}
   <AbsoluteFill style={{background:'#071916',opacity:Math.max(0,(f-563)/12)}}/>
 </AbsoluteFill>
}
registerRoot(()=> <Composition id="Libris" component={Film} durationInFrames={576} fps={24} width={1280} height={720}/>);
