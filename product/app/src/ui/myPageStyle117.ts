export const myPageStyle117: string = `
.mpOwner .wrap{max-width:760px;padding-top:16px}
.mpOwner .wrap:has(.mpLayout){max-width:1260px}
.mpOwner .head{display:flex;flex-direction:column;flex-wrap:nowrap;align-items:flex-start;gap:0;padding-bottom:0;border-bottom:0;min-width:0}
.mpOwner .head h1{order:initial;flex:0 0 auto;width:auto;max-width:100%;text-align:left;font-size:clamp(1.9rem,4vw,2.72rem);line-height:1.22}
.mpOwner .head .back{order:-1;display:inline-flex;align-items:center;gap:6px;min-height:48px;margin:0 0 10px;padding:0;font-family:var(--ag-sans);font-size:15px;font-weight:600;line-height:1.3;color:#204766;text-decoration:none;white-space:nowrap}
.mpOwner .head .back svg{width:18px;height:18px;flex:none}
.mpOwner button,.mpOwner summary,.mpOwner input,.mpOwner select,.mpOwner textarea{max-width:100%;overflow-wrap:anywhere}
.mpOwner .btn{border-radius:4px}
.mpOwner input:not([type=checkbox]),.mpOwner select,.mpOwner textarea{border-radius:4px;border:1px solid #798797;min-width:0}
.mpOwner textarea{min-height:120px;resize:vertical}
.mpOwner .toggle{display:inline-flex;align-items:center;flex-wrap:nowrap;gap:12px;min-height:48px;cursor:pointer}
.mpOwner .toggle input{flex-shrink:0}
.mpNote{margin:12px 0 10px;color:#4e5d71;font-size:.94rem;line-height:1.5}
.mpActions,.mpStrip,.mpPhoto,.mpMini,.mpFeature,.mpRow,.mpEntry{display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px;min-width:0}
.mpActions{width:100%}
.mpActions button.link,.mpRow .link{font-weight:600}
.mpOwner .mpRow,.mpOwner .mpEntry{border-bottom:1px solid var(--line);gap:0 10px}
.mpOwner .mpEntry{padding:15px 0;justify-content:space-between}
.mpOwner .mpEntry .mpActions{margin-left:auto;width:auto}
.mpRow{align-items:center;padding:10px 0}
.mpOwner .mpRow>.item{flex:1 1 200px;min-width:0}
.mpOwner .mpRow>.link{margin-left:auto}
.item{appearance:none;display:flex;align-items:center;gap:12px;width:100%;min-height:48px;padding:11px 0;border:0;border-radius:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.item:hover{background:#314e6909}
.item>.grow{min-width:0;flex:1}
.item b{display:block;font-weight:600}
.item small{display:block;color:#4e5d71;font-size:.86rem;line-height:1.45}
.mpImg{object-fit:cover;aspect-ratio:1;flex:none;display:block}
.thumb:not(.mpSquare){width:58px;aspect-ratio:4/5;border:0;border-radius:100px 100px 5px 5px;background-color:#efe5d8}
.mpFallback{background:#efe5d8}
.mpFallback.mpSquare{object-fit:contain;background:#f3eee5}
.mpHero{width:min(40%,200px);border-radius:50% 50% 5px 5px;aspect-ratio:1;object-fit:cover;flex:none;background-color:#efe5d8}
.mpFeature{margin:8px 0 16px;gap:18px;align-items:center}
.mpFeature>div{flex:1 1 135px;min-width:0}
.mpFeature h2{margin:6px 0}
.mpFeature small{display:block;color:#4e5d71}
.mpRow .mpImg.thumb,.item .mpImg.thumb{object-position:center 38%}
.mpPhoto{margin:14px 0}
.mpPhoto>div{display:grid;justify-items:start;gap:4px;min-width:0}
.mpSquare{width:min(46%,165px);border-radius:14px}
.mpMini{padding:14px 0;border-block:1px solid var(--line);gap:10px}
.mpMini .grow{flex:1 1 100px}
.mpMini b{display:block;margin-top:6px}
.mpStrip{justify-content:space-between;padding:3px 16px;gap:0 12px;background:var(--k-raised,var(--paper));border-bottom:1px solid var(--k-rule,var(--line))}
.mpStrip strong{font-size:.92rem;padding:5px 0}
.mpStripActions{display:inline-flex;align-items:center;gap:6px 14px}
.mpPreviewToggle{display:none}
.mpPreviewCollapsed{margin:0;padding:12px 16px;color:var(--k-dim,#516173);font-size:.9rem}
.mpLayout{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;align-items:start;min-width:0}
@media(min-width:851px){
  .mpLayout{grid-template-columns:minmax(0,1fr) minmax(300px,460px)}
  .mpSide{position:sticky;top:16px;height:min(76dvh,760px);display:flex;flex-direction:column;border:1px solid var(--k-rule,var(--line));border-radius:16px;overflow:hidden;background:var(--k-raised,var(--sheet,#fffcf6));box-shadow:0 12px 28px -24px #183551}
  .mpPreviewToggle{display:inline-flex}
}
@media(max-width:850px){
  .mpSide{order:-1}
  .mpSide .mpPreviewToggle{display:inline-flex}
  .mpSide.isCollapsed{border-style:dashed}
}
.mpPriceCards{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:10px}
.mpPriceCard{appearance:none;display:flex;flex-direction:column;align-items:flex-start;gap:5px;min-height:48px;padding:12px;border:1px solid var(--k-rule,#e1d9ca);border-radius:12px;background:var(--k-raised,#fffdf8);color:var(--k-ink,var(--ink));text-align:left;cursor:pointer;font:inherit}
.mpPriceCard.isOn{border-color:var(--k-sel,#95652a);background:var(--k-selBg,#f5ebd5);box-shadow:inset 0 0 0 1px var(--k-sel,#95652a)}
.mpPriceCard strong{font-size:.95rem;line-height:1.25}
.mpPriceCard small{font-size:.8rem;line-height:1.4;color:var(--k-dim,#516173)}
.mpPriceCardArt{display:flex;gap:4px;height:28px;align-items:flex-end}
.mpPriceCardArt i{display:block;width:18px;border:1px solid #b59b70;border-radius:2px;background:#f6e5c4}
.mpPriceCardArt i:nth-child(1){height:20px}
.mpPriceCardArt i:nth-child(2){height:28px;background:#e0c08e}
.mpPriceCardArt i:nth-child(3){height:14px}
.mpPriceExample{font-size:.85rem}
.mpCostNotice{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border:1px solid #d8b47a;border-radius:10px;background:#fff5e2;color:#5c3d11;font-size:.88rem;line-height:1.45}
.mpReviewRow{padding:10px;border:1px solid var(--k-rule,#e1d9ca);border-radius:12px;margin:8px 0;background:var(--k-raised,#fffdf8)}
.mpReviewRow.isFeatured{border-color:var(--k-gold,#805110);box-shadow:inset 3px 0 0 var(--k-gold,#805110)}
.mpReviewRow .mpActions{gap:4px 12px;align-items:center}
.mpSide{min-width:0;display:flex;flex-direction:column;min-height:250px;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--sheet,#fffcf6)}
.mpSide iframe,.mpPreviewFrame{width:100%;height:100%;min-height:250px;flex:1;border:0;background:#fffcf6}
.mpHelp{margin-top:10px}
.mpHelp summary{cursor:pointer;padding:12px 0;font-size:.95rem;color:var(--blue);min-height:48px}
.mpHelp p{margin-bottom:10px;color:#4e5d71;line-height:1.5}
.tag{display:inline-flex;align-items:center;min-height:24px;padding:2px 0;font-size:.84rem;font-weight:600;color:var(--muted)}
.tag.green{color:var(--green)}
.tag.gold{color:var(--gold)}
.mpPrice{font-size:1.05rem;font-weight:600;color:var(--ink)}
.mpNote+.mpActions{margin-top:8px}
.mpEditorFields{display:flex;flex-direction:column;gap:14px;min-width:0}
.mpEditorFields label{display:flex;flex-direction:column;gap:6px;min-width:0;font-weight:600;font-size:.9rem;line-height:1.35}
.mpEditorFields label>input,.mpEditorFields label>select,.mpEditorFields label>textarea{font-weight:400}
.mpFieldHelp{display:block;font-size:.85rem;line-height:1.5;color:#516173;font-weight:400}
.mpDraftError{color:#992e26;font-weight:600;line-height:1.5;overflow-wrap:anywhere}
.mpDraftError:empty{display:none}
.mpGallery{display:flex;flex-direction:column;gap:10px;min-width:0}
.mpPriceRow{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;min-width:0}
.mpPriceChooser{display:flex;flex-direction:column;gap:6px;padding:8px 0;min-width:0}
.mpChoice{display:flex;align-items:center;gap:10px;min-height:48px;cursor:pointer}
.mpChoice input{width:20px;height:20px;flex:none}
.mpMoreRow{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;min-width:0}
.mpStatusTag{font-size:.86rem;font-weight:600;color:var(--green)}
.mpOffTag{font-size:.86rem;font-weight:600;color:var(--muted)}
.mpToasty{position:sticky;bottom:0;z-index:10;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 12px;width:100%;box-sizing:border-box;padding:10px 16px calc(10px + env(safe-area-inset-bottom,0px));background:var(--ink);color:#fff;font-size:.95rem;line-height:1.35;text-align:center;overflow-wrap:anywhere;box-shadow:0 -4px 18px rgba(0,0,0,.22)}
.mpToasty button.link{color:#fff;text-decoration:underline}
.mpOwner :focus-visible{outline:3px solid #155eef;outline-offset:2px}
.mpOwner .warn{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}
.mpOwner .stack{min-width:0}
.mpOwner .mpPriceCards,.mpOwner .mpCostNotice,.mpOwner .mpReviewRow{min-width:0}
.mpOwner .mpReviewRow .mpStatusTag,.mpOwner .mpReviewRow .mpOffTag{padding:2px 7px;border-radius:999px;background:#eaf3ec}
.mpOwner .mpReviewRow .mpOffTag{background:#efe9dd}
.mpSide.isCollapsed{min-height:0}
@media(max-width:760px){
  .mpOwner .head{display:flex}
  .mpOwner .mpEntry{align-items:flex-start}
  .mpOwner .mpEntry .mpActions{margin-left:0;width:100%}
  .mpOwner .wrap{padding:14px 12px 28px}
}
@media(prefers-reduced-motion:reduce){
  .mpOwner *{transition:none!important;animation:none!important}
}
@media(max-width:420px){
  .mpPriceCards{grid-template-columns:1fr}
  .mpOwner .mpReviewRow .mpActions{width:100%;justify-content:flex-start}
}
`;
