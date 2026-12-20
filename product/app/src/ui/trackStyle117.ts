// Seguimiento de pedidos v1.17 (#560). Lo que la sección de Ajustes del taller, el bloque del pedido y la página
// pública agregan al vocabulario medido de Preferencias (.prefs548) y de la Agenda (.orders117). Valores de v1.17:
// campos de 50 px con borde #788c96 y foco #805411 (noche #90a2aa / #efc17b), miniatura de 60 px con radio 13 px y el bloque «.followOrder» con borde #d9cdbb.
export const trackStyle117: string = `
.track560 label.field input[type="search"]{
  display:block;
  width:100%;
  max-width:100%;
  min-width:0;
  min-height:50px;
  margin:0;
  padding:12px 14px;
  border:1px solid #788c96;
  border-radius:12px;
  background:#fff;
  color:var(--ink);
  font:400 1rem/1.3 var(--ag-sans);
  text-transform:none;
}
.track560 label.field input[type="search"]:focus-visible{
  outline:3px solid #805411;
  outline-offset:2px;
  border-color:var(--blue,#183e76);
}
.track560 .track560-result{
  display:flex;
  flex-direction:column;
  gap:13px;
  min-width:0;
}
.track560 .track560-result:empty{
  display:none;
}
.track560 .track560-result p{
  margin:0;
  color:var(--ink);
  font:400 1rem/1.45 var(--ag-sans);
}
.track560 .track560-result b{
  font-weight:700;
}
.track560 .link.guide{
  text-decoration:none;
}
.track560 .link.guide:hover{
  text-decoration:underline;
}
.track560 .track560-confirm,
.orders117 .followOrder .track560-confirm{
  display:flex;
  flex-direction:column;
  gap:12px;
  padding:14px;
  border:1px solid #e3e2dc;
  border-radius:14px;
  background:#fbf1dc;
}
.track560 .track560-confirmActions,
.orders117 .followOrder .track560-confirmActions{
  display:flex;
  flex-wrap:wrap;
  gap:10px;
}
.track560 .track560-confirmActions .btn,
.orders117 .followOrder .track560-confirmActions .btn{
  min-height:48px;
}
.track560 .track560-error,
.orders117 .followOrder .track560-error{
  margin:0;
  color:#a53235;
  font:600 .9rem/1.4 var(--ag-sans);
}
.prefs548[data-theme="night"] .track560-confirm{
  background:#203241;
  border-color:#34495a;
}
.prefs548[data-theme="night"] label.field input[type="search"]{
  background:#1d2c38;
  border-color:#90a2aa;
  color:var(--ink);
}
.prefs548[data-theme="night"] label.field input[type="search"]:focus-visible{
  outline-color:#efc17b;
  border-color:#90a2aa;
}
.orders117 .followOrder{
  border-block:1px solid #d9cdbb;
  margin:17px 0;
  padding:0;
}
.orders117 .followOrder summary{
  min-height:52px;
  padding:12px 0;
  color:#234863;
  font:600 .95rem/1.58 var(--ag-sans);
  cursor:pointer;
}
.orders117 .followOrder .stack{
  padding:5px 0 14px;
  gap:12px;
}
.orders117 .followOrder .row{
  display:flex;
  align-items:center;
  gap:10px 18px;
}
.orders117 .followOrder .row.wrap{
  flex-wrap:wrap;
}
.orders117 .followOrder .row .grow{
  flex:1 1 auto;
  min-width:0;
}
.orders117 .followOrder .row select{
  display:block;
  width:100%;
  min-height:48px;
}
.orders117 .followOrder .toggle{
  display:flex;
  align-items:center;
  justify-content:space-between;
  flex-wrap:nowrap;
  gap:12px;
  min-height:48px;
  cursor:pointer;
}
.orders117 .followOrder .toggle input{
  flex:none;
}
.orders117 .followOrder .thumb{
  width:60px;
  height:60px;
  border-radius:13px;
  object-fit:cover;
  flex:none;
}
.orders117 .followOrder .link{
  display:inline-flex;
  align-items:center;
  gap:6px;
  min-height:48px;
}
.orders117 .followOrder .link svg{
  width:18px;
  height:18px;
  flex:0 0 18px;
}
.orders117[data-large="true"] .followOrder .row,
.orders117 .followOrder .row.wrap{
  flex-wrap:wrap;
}
.orders117[data-large="true"] .followOrder .row .grow{
  flex-basis:100%;
}
.track560pub{
  --paper:#fbfaf6;
  --blue:#183e76;
  --deep:#152e52;
  --dim:#576576;
  --line:#e3e2dc;
  --pale:#edf3fa;
  --green:#276551;
  --red:#a53235;
  --ink:#152e52;
  min-height:100vh;
  background:var(--paper);
  color:var(--ink);
  font-family:var(--ag-sans,system-ui,sans-serif);
  overflow-wrap:anywhere;
}
.track560pub *{
  box-sizing:border-box;
}
.track560pub .wrap{
  width:100%;
  max-width:560px;
  margin:0 auto;
  padding:24px 20px 40px;
  display:flex;
  flex-direction:column;
  gap:18px;
}
.track560pub .eyebrow{
  margin:0;
  color:var(--dim);
  font:600 .82rem/1.3 var(--ag-sans,system-ui,sans-serif);
  letter-spacing:.04em;
  text-transform:uppercase;
}
.track560pub h1{
  margin:0;
  font-family:Serif,Georgia,serif;
  font-weight:400;
  font-size:clamp(2rem,7vw,2.6rem);
  line-height:1.18;
  letter-spacing:-.04em;
}
.track560pub h2{
  margin:0;
  font-family:Serif,Georgia,serif;
  font-weight:400;
  font-size:1.5rem;
  line-height:1.2;
  letter-spacing:-.03em;
}
.track560pub .panel{
  display:flex;
  flex-direction:column;
  gap:14px;
  padding:20px;
  border:1px solid var(--line);
  border-radius:18px;
  background:#fff;
}
.track560pub label{
  display:block;
  font-size:.9rem;
  font-weight:700;
}
.track560pub input{
  display:block;
  width:100%;
  min-height:50px;
  margin-top:6px;
  padding:12px 14px;
  border:1px solid #788c96;
  border-radius:4px;
  background:#fff;
  color:var(--ink);
  font:400 1rem/1.3 var(--ag-sans,system-ui,sans-serif);
  text-transform:uppercase;
}
.track560pub input:focus-visible,
.track560pub button:focus-visible{
  outline:3px solid #805411;
  outline-offset:2px;
}
.track560pub small{
  display:block;
  color:var(--dim);
  font-size:.875rem;
  line-height:1.45;
}
.track560pub .btn{
  appearance:none;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:8px;
  min-height:50px;
  padding:12px 20px;
  border:0;
  border-radius:4px;
  background:var(--blue);
  color:#fff;
  font:700 1rem/1.2 var(--ag-sans,system-ui,sans-serif);
  cursor:pointer;
}
.track560pub .btn.light{
  background:var(--pale);
  color:var(--blue);
}
.track560pub .btn:disabled{
  opacity:.6;
  cursor:default;
}
.track560pub .msg{
  margin:0;
  padding:12px 14px;
  border-radius:12px;
  background:#fbf1dc;
  color:#5b3d12;
  font:600 .95rem/1.45 var(--ag-sans,system-ui,sans-serif);
}
.track560pub .tag{
  display:inline-flex;
  align-items:center;
  gap:6px;
  align-self:flex-start;
  min-height:28px;
  padding:4px 12px;
  border-radius:999px;
  background:#e5f1ec;
  color:var(--green);
  font:700 .82rem/1.2 var(--ag-sans,system-ui,sans-serif);
}
.track560pub .tag::before{
  content:"";
  width:8px;
  height:8px;
  border-radius:50%;
  background:currentColor;
}
.track560pub .facts{
  display:grid;
  grid-template-columns:auto 1fr;
  gap:6px 14px;
  margin:0;
}
.track560pub .facts dt{
  color:var(--dim);
  font-size:.9rem;
}
.track560pub .facts dd{
  margin:0;
  font-weight:600;
}
.track560pub .steps{
  list-style:none;
  margin:0;
  padding:0;
  display:flex;
  flex-direction:column;
  gap:0;
}
.track560pub .steps li{
  position:relative;
  display:flex;
  align-items:center;
  gap:12px;
  min-height:44px;
  padding-left:30px;
  color:var(--dim);
}
.track560pub .steps li::before{
  content:"";
  position:absolute;
  left:6px;
  top:50%;
  width:12px;
  height:12px;
  margin-top:-6px;
  border:2px solid #c8ced5;
  border-radius:50%;
  background:#fff;
}
.track560pub .steps li.hecho{
  color:var(--ink);
}
.track560pub .steps li.hecho::before{
  border-color:var(--green);
  background:var(--green);
}
.track560pub .steps li.ahora{
  color:var(--ink);
  font-weight:700;
}
.track560pub .steps li.ahora::before{
  border-color:var(--blue);
  background:var(--blue);
  box-shadow:0 0 0 4px #d6e3f3;
}
.track560pub .steps .now{
  padding:2px 10px;
  border-radius:999px;
  background:var(--pale);
  color:var(--blue);
  font-size:.8rem;
  font-weight:700;
}
.track560pub .photo{
  display:block;
  width:100%;
  max-height:360px;
  border-radius:16px;
  object-fit:cover;
}
.track560pub input:not([hidden]){
  border-radius:4px;
}
.track560pub .btn:not([hidden]){
  border-radius:4px;
}
@media (prefers-reduced-motion: reduce){
  .track560pub *{transition:none !important;animation:none !important;}
}
`;
