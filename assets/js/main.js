(() => {
  "use strict";

  const WHATS = document.documentElement.dataset.whats || "5551981079736";
  const reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Cabeçalho e botão fixo ---------- */
  const topo = document.querySelector(".topo");
  const whatsFixo = document.querySelector(".whats-fixo");
  const hero = document.querySelector(".hero");
  const ficha = document.getElementById("ficha");
  let fichaVisivel = false;

  const aoRolar = () => {
    const y = window.scrollY;
    topo.classList.toggle("is-solid", y > 40);
    if (whatsFixo && hero) {
      const passouHero = y > hero.offsetHeight * 0.75;
      whatsFixo.classList.toggle("is-visivel", passouHero && !fichaVisivel);
    }
  };
  if (ficha && "IntersectionObserver" in window) {
    new IntersectionObserver((ent) => { fichaVisivel = ent[0].isIntersecting; aoRolar(); }, { threshold: 0.15 }).observe(ficha);
  }
  window.addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  /* ---------- Recortes: luz segue o ponteiro ---------- */
  if (!reduz) {
    document.querySelectorAll(".recorte").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
        el.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
      });
      el.addEventListener("pointerleave", () => { el.style.removeProperty("--mx"); el.style.removeProperty("--my"); });
    });
  }

  /* ---------- Ficha reservada ---------- */
  const form = document.getElementById("form-ficha");
  if (!form) return;

  const etapas = [...form.querySelectorAll(".etapa")];
  const total = etapas.length;
  const contador = form.querySelector("[data-contador]");
  const trilho = form.querySelector(".form__trilho i");
  const btnVoltar = form.querySelector(".form__voltar");
  const btnAvancar = form.querySelector("[data-avancar]");
  const nav = form.querySelector(".form__navegacao");
  const barra = form.querySelector(".form__barra");
  const fim = document.getElementById("ficha-fim");
  const selo = document.querySelector(".selo");
  const luz = document.querySelector(".selo__luz");
  const legendaSelo = document.querySelector(".selo__legenda");
  const linkWhatsFim = document.getElementById("fim-whats");
  const btnRefazer = document.getElementById("fim-refazer");
  let atual = 0;

  const textos = ["Ficha em branco", "Primeira linha preenchida", "Metade da ficha", "Quase pronta", "Ficha completa"];

  const acender = (fração) => {
    // a luz sobe por dentro do símbolo HAAS, de baixo para cima
    if (luz) luz.style.transform = `translateY(${(1 - fração) * 100}%)`;
    if (legendaSelo) legendaSelo.textContent = textos[Math.round(fração * total)] || textos[0];
  };

  const valor = (nome) => {
    const el = form.querySelector(`[name="${nome}"]:checked`) || form.querySelector(`[name="${nome}"]:not([type="radio"])`);
    if (!el) return "";
    if (el.type === "radio") return el.dataset.rotulo || el.value;
    return el.value.trim();
  };

  const atualizarDossie = () => {
    document.querySelectorAll("[data-dossie]").forEach((dd) => {
      dd.textContent = valor(dd.dataset.dossie);
    });
  };

  const mostrar = (i, foco = true) => {
    etapas.forEach((f, k) => {
      f.hidden = k !== i;
      f.classList.toggle("is-entrando", k === i && !reduz);
    });
    atual = i;
    contador.textContent = `Etapa ${i + 1} de ${total}`;
    trilho.style.width = `${(i / total) * 100}%`;
    btnVoltar.hidden = i === 0;
    const ultima = i === total - 1;
    btnAvancar.textContent = ultima ? "Enviar ficha" : "Continuar";
    btnAvancar.type = ultima ? "submit" : "button";
    acender(i / total);
    if (foco) {
      const legend = etapas[i].querySelector("legend");
      legend.setAttribute("tabindex", "-1");
      legend.focus({ preventScroll: true });
      const topoForm = form.getBoundingClientRect().top;
      if (topoForm < 60 || topoForm > window.innerHeight * 0.6) {
        form.scrollIntoView({ behavior: reduz ? "auto" : "smooth", block: "start" });
      }
    }
  };

  const etapaCompleta = (i) => {
    const grupos = new Set([...etapas[i].querySelectorAll('input[type="radio"]')].map((r) => r.name));
    for (const g of grupos) if (!form.querySelector(`[name="${g}"]:checked`)) return false;
    return true;
  };

  const erroEtapa = (i) => {
    let msg = etapas[i].querySelector(".etapa__erro");
    if (!msg) {
      msg = document.createElement("p");
      msg.className = "campo__erro etapa__erro";
      msg.setAttribute("role", "alert");
      etapas[i].appendChild(msg);
    }
    msg.textContent = "Escolha uma opção para continuar.";
  };

  const limparErroEtapa = (i) => {
    const msg = etapas[i].querySelector(".etapa__erro");
    if (msg) msg.textContent = "";
  };

  const avancar = () => {
    if (!etapaCompleta(atual)) { erroEtapa(atual); return; }
    limparErroEtapa(atual);
    if (atual < total - 1) mostrar(atual + 1);
  };

  form.addEventListener("change", (e) => {
    atualizarDossie();
    if (e.target.type !== "radio") return;
    limparErroEtapa(atual);
    const grupos = new Set([...etapas[atual].querySelectorAll('input[type="radio"]')].map((r) => r.name));
    // etapas de uma pergunta só avançam sozinhas, com uma pausa curta para ver a escolha
    if (grupos.size === 1 && atual < total - 1) setTimeout(() => { if (etapaCompleta(atual)) mostrar(atual + 1); }, reduz ? 0 : 420);
    else if (etapaCompleta(atual)) acender((atual + 0.5) / total);
  });
  form.addEventListener("input", atualizarDossie);

  btnAvancar.addEventListener("click", (e) => {
    if (btnAvancar.type === "button") { e.preventDefault(); avancar(); }
  });
  btnVoltar.addEventListener("click", () => { if (atual > 0) mostrar(atual - 1); });

  /* máscara simples de telefone: (51) 99999-0000 */
  const tel = form.querySelector("#f-whats");
  tel.addEventListener("input", () => {
    const d = tel.value.replace(/\D/g, "").slice(0, 11);
    let v = d;
    if (d.length > 2) v = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length > 7) v = `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
    tel.value = v;
  });

  const validarCampo = (input, ok, mensagem) => {
    const erro = document.getElementById(input.getAttribute("aria-describedby"));
    input.setAttribute("aria-invalid", ok ? "false" : "true");
    if (erro) erro.textContent = ok ? "" : mensagem;
    return ok;
  };

  const montarMensagem = () => {
    const linhas = [
      "Olá, Dr. Felipe. Preenchi a ficha reservada no site.",
      "",
      `Defesa para: ${valor("quem")}`,
      `Momento do caso: ${valor("momento")}`,
      `Quando aconteceu: ${valor("quando")}`,
      `Já tem advogado: ${valor("advogado")}`,
      `Nome: ${valor("nome")}`,
      `Cidade: ${valor("cidade") || "não informada"}`,
    ];
    const relato = valor("relato");
    if (relato) linhas.push("", `Resumo: ${relato}`);
    return linhas.join("\n");
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const nome = form.querySelector("#f-nome");
    const digitos = tel.value.replace(/\D/g, "");
    const okNome = validarCampo(nome, nome.value.trim().length >= 2, "Escreva seu nome para sabermos com quem falar.");
    const okTel = validarCampo(tel, digitos.length >= 10, "Informe um WhatsApp com DDD, por exemplo (51) 99999-0000.");
    if (!okNome || !okTel) { (okNome ? tel : nome).focus(); return; }

    linkWhatsFim.href = `https://wa.me/${WHATS}?text=${encodeURIComponent(montarMensagem())}`;
    etapas.forEach((f) => (f.hidden = true));
    nav.hidden = true;
    barra.hidden = true;
    fim.hidden = false;
    acender(1);
    selo && selo.classList.add("is-completo");
    const h = fim.querySelector("h3");
    h.setAttribute("tabindex", "-1");
    h.focus({ preventScroll: true });
    form.scrollIntoView({ behavior: reduz ? "auto" : "smooth", block: "start" });
  });

  btnRefazer.addEventListener("click", () => {
    form.reset();
    form.querySelectorAll("[aria-invalid]").forEach((i) => i.setAttribute("aria-invalid", "false"));
    form.querySelectorAll(".campo__erro").forEach((p) => (p.textContent = ""));
    atualizarDossie();
    fim.hidden = true;
    nav.hidden = false;
    barra.hidden = false;
    selo && selo.classList.remove("is-completo");
    mostrar(0);
  });

  mostrar(0, false);
  atualizarDossie();
})();
