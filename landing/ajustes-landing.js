
(() => {
  const root = document.documentElement;
  const body = document.body;
  const gear = document.querySelector("#audio-settings-toggle");
  const panel = document.querySelector("#audio-settings");
  root.dataset.macaHalo = "difuso";
  const gearDock = document.createElement("div");
  gearDock.className = "sound-controls maca-preview-gear";
  body.append(gearDock);
  gearDock.append(gear);
  gear.querySelector(".barra-tip")?.remove();
  gear.removeAttribute("title");

  const musicChannel = document.querySelector("#music-volume").closest(".audio-channel");
  const effectsChannel = document.querySelector("#effects-volume").closest(".audio-channel");
  const trackRow = document.querySelector("#track-row");
  const musicMute = document.querySelector("#music-toggle");
  const effectsMute = document.querySelector("#sound-toggle");
  musicChannel.classList.add("audio-channel-inline");
  effectsChannel.classList.add("audio-channel-inline");
  for (const button of [musicMute,effectsMute]) button.querySelector(".barra-tip")?.remove();
  musicChannel.append(musicMute);
  effectsChannel.append(effectsMute);
  trackRow.after(musicChannel, effectsChannel);

  const close = document.createElement("button");
  close.type = "button";
  close.className = "maca-preview-close";
  close.textContent = "×";
  close.setAttribute("aria-label", "Cerrar ajustes");
  close.addEventListener("click", () => { gear.click(); gear.focus({ preventScroll: true }); });
  panel.querySelector("#audio-settings-title").after(close);

  const atmosphere = panel.querySelector(".atmosphere-row-head");
  const phases = panel.querySelector(".atmosphere-row");
  effectsChannel.after(atmosphere, phases);

  const scenery = document.createElement("div");
  scenery.className = "maca-preview-scenery";
  scenery.setAttribute("aria-hidden", "true");
  document.querySelector("#vitrina-3d .showcase-stage-col").prepend(scenery);

  let hoverOpened = false;
  let timer;
  const isOpen = () => gear.getAttribute("aria-expanded") === "true";
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    gear.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "mouse") return;
      clearTimeout(timer);
      if (isOpen()) return;
      timer = setTimeout(() => {
        if (isOpen()) return;
        gear.dataset.previewHover = "true";
        gear.click();
        delete gear.dataset.previewHover;
        hoverOpened = true;
      }, 160);
    });
    const leave = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!hoverOpened || gear.matches(":hover") || panel.matches(":hover") || panel.contains(document.activeElement)) return;
        gear.click();
      }, 340);
    };
    gear.addEventListener("pointerleave", leave);
    panel.addEventListener("pointerenter", () => clearTimeout(timer));
    panel.addEventListener("pointerleave", leave);
    gear.addEventListener("click", (event) => {
      if (event.isTrusted && hoverOpened && isOpen()) {
        hoverOpened = false;
        event.stopImmediatePropagation();
        close.focus({ preventScroll: true });
      }
    }, true);
    new MutationObserver(() => { if (!isOpen()) hoverOpened = false; }).observe(gear, {
      attributes: true, attributeFilter: ["aria-expanded"]
    });
  }

  root.dataset.macaEngrane = "libre";
  if (new URL(location.href).searchParams.get("guia") === "compacta") root.dataset.macaGuia = "compacta";
  document.dispatchEvent(new Event("maca:r3-guia"));
  const header = document.querySelector(".site-header");
  new ResizeObserver(() => {
    root.style.setProperty("--r2-cabecera-alto", header.offsetHeight + "px");
  }).observe(header);
  const setStickyState = () => root.toggleAttribute("data-r2-desplazado", scrollY > 14);
  addEventListener("scroll", setStickyState, {passive:true});
  setStickyState();

})();
