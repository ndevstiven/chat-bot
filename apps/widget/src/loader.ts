(() => {
  const SCRIPT_ID = "avyro-widget-loader";
  const IFRAME_ID = "avyro-widget-iframe";
  const BUTTON_ID = "avyro-widget-button";

  if (document.getElementById(IFRAME_ID)) return;

  const currentScript = (document.currentScript ||
    document.getElementById(SCRIPT_ID)) as HTMLScriptElement | null;

  const tenant = currentScript?.dataset.tenant ?? "demo";
  const widgetOrigin = (() => {
    if (currentScript?.dataset.origin) return currentScript.dataset.origin;
    try {
      return new URL(currentScript?.src ?? location.href).origin;
    } catch {
      return location.origin;
    }
  })();

  const iframe = document.createElement("iframe");
  iframe.id = IFRAME_ID;
  iframe.src = `${widgetOrigin}/?tenant=${encodeURIComponent(tenant)}`;
  iframe.title = "Chat de soporte";
  iframe.setAttribute("aria-label", "Chat de soporte");
  Object.assign(iframe.style, {
    position: "fixed",
    right: "20px",
    bottom: "90px",
    width: "360px",
    height: "560px",
    border: "0",
    borderRadius: "16px",
    boxShadow: "0 10px 40px rgba(0,0,0,0.25)",
    zIndex: "2147483646",
    display: "none",
    background: "transparent"
  } satisfies Partial<CSSStyleDeclaration>);

  const button = document.createElement("button");
  button.id = BUTTON_ID;
  button.type = "button";
  button.setAttribute("aria-label", "Abrir chat de soporte");
  button.textContent = "Chat";
  Object.assign(button.style, {
    position: "fixed",
    right: "20px",
    bottom: "20px",
    width: "56px",
    height: "56px",
    borderRadius: "50%",
    border: "0",
    background: "#6366f1",
    color: "white",
    fontWeight: "600",
    cursor: "pointer",
    zIndex: "2147483647",
    boxShadow: "0 8px 24px rgba(99,102,241,0.45)"
  } satisfies Partial<CSSStyleDeclaration>);

  let open = false;
  button.addEventListener("click", () => {
    open = !open;
    iframe.style.display = open ? "block" : "none";
  });

  document.body.appendChild(iframe);
  document.body.appendChild(button);
})();
