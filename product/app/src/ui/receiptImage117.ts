type S=[string,number,string?];type D=[number,string?,string?,string?,CanvasTextAlign?];
export async function receiptImage117(rows:readonly {k:string;l:string;r:string}[]):Promise<Blob>{
 await Promise.all([document.fonts.load('64px Serif'),document.fonts.load('44px Sans'),document.fonts.load('700 46px Sans')])
 const c=document.createElement('canvas'),ctx=c.getContext('2d');if(!ctx)throw Error()
 const draw:D[]=[],blue='#163967',gold='#82551d',gray='#435870',regular='42px Sans'
 const styles:Record<string,S>={logo:['78px Serif',96],cap:['700 32px Sans',78,gold],greet:['68px Serif',98],folio:['700 48px Sans',73],date:['36px Sans',86,gray],total:['700 48px Sans',82],paid:['38px Sans',61,gray],due:['700 45px Sans',75,gold],settled:['700 46px Sans',72,gold]}
 let y=78
 for(const {k,l,r} of rows){
  const s:S=styles[k]??[regular,66,blue],font=s[0],h=s[1],color=s[2]??blue
  if(k==='total'||k==='due'||k==='settled'){y+=13;draw.push([y]);y+=36}
  const amountFont='700 '+Math.min(46,parseInt(font.replace('700 ','')))+'px Sans'
  ctx.font=amountFont
  let w=910-(r?ctx.measureText(r).width+34:0)
  const own=w<310;if(own)w=910
  ctx.font=font
  let line=''
  for(const ch of l){
   if(ctx.measureText(line+ch).width>w){
    let ix=line.lastIndexOf(' ');if(ix<1)ix=line.length
    draw.push([y,line.slice(0,ix),font,color,r?'left':'center']);y+=h;line=line.slice(ix).trimStart()
   }
   line+=ch
  }
  draw.push([y,line,font,color,r?'left':'center'])
  if(own)y+=h
  if(r)draw.push([y,r,amountFont,color,'right'])
  y+=h
 }
 if(y>11900)throw Error()
 c.width=1080;c.height=y+55
 ctx.fillStyle='#fffdf6';ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#c5a676';ctx.lineWidth=3;ctx.strokeRect(26,26,1028,c.height-52)
 ctx.textBaseline='top'
 for(const [top,str,font,color,align] of draw){
  if(str===undefined){ctx.fillStyle='#d2b783';ctx.fillRect(85,top,910,2);continue}
  ctx.font=font??regular;ctx.textAlign=align??'center';ctx.fillStyle=color??blue
  ctx.fillText(str,align==='left'?85:align==='right'?995:540,top,910)
 }
 return await new Promise<Blob>((resolve,reject)=>{c.toBlob(b=>b?resolve(b):reject(Error()),'image/png')})
}
