W.boot(function () {
  const { t, icon } = W;
  const content = document.getElementById("content");
  let chat = null;

  function render() {
    content.innerHTML = `
      <div class="page-head"><div class="row" style="gap:14px">
          <img src="assets/characters/shaheen-avatar.png" alt="" style="width:64px;height:64px;border-radius:50%;object-fit:cover;background:#DDE3E1;border:3px solid var(--paper)">
          <div><h1 style="font-size:1.8rem;margin:0">${t("shaheen.name")}</h1><p>${t("chat.sub")}</p></div></div>
        <button class="btn btn-outline btn-sm" type="button" id="clear">${icon("trash", 16)} ${t("chat.clear")}</button></div>
      <div class="chat">
        <aside class="chat-panel suggest-panel"><div class="suggest"><b>${t("chat.suggested")}</b>
          ${[1, 2, 3, 4].map(n => `<button type="button" data-q="${n}">${t("chat.q" + n)}</button>`).join("")}</div></aside>
        <section class="chat-panel" id="chatBox">
          <div class="chat-log" data-log aria-live="polite"></div>
          <form class="chat-input" data-form><label for="q" class="sr-only">${t("chat.placeholder")}</label>
            <textarea class="input" rows="1" id="q" data-input autocomplete="off" maxlength="1000" placeholder="${t("shaheen.ask")}"></textarea>
            <button class="btn btn-primary" type="submit" aria-label="${t("chat.send")}">${icon("send", 18).replace("<svg", '<svg class="flip"')}</button></form>
        </section>
      </div>`;
    // same conversation as the floating Shaheen drawer
    chat = W.mountChat(document.getElementById("chatBox"), { key: "chat", role: "shaheen", hello: t("chat.hello") });
    content.querySelectorAll("[data-q]").forEach(b => b.addEventListener("click", () => chat.ask(t("chat.q" + b.dataset.q))));
    document.getElementById("clear").addEventListener("click", () => { chat.clear(); W.toast(t("chat.cleared")); });
  }
  W.onLang(render);
  render();
});
