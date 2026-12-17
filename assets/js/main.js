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

  /* ---------- Movimento e interações ---------- */
  const emPe = window.matchMedia("(max-width: 760px), (max-width: 1100px) and (orientation: portrait)");
  const ponteiroFino = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Falas da seção da dor: cada palavra vira um pedaço que aparece em sequência
  document.querySelectorAll("[data-vozes] > li").forEach((li, i) => {
    li.style.setProperty("--i", i);
    if (reduz) return;
    const texto = li.textContent.trim();
    li.setAttribute("aria-label", texto);
    li.innerHTML = texto.split(/\s+/).map((p, k) => `<span class="palavra" aria-hidden="true" style="--p:${k}">${p}</span>`).join(" ");
  });

  // Atraso em cascata para os grupos e para as fases
  document.querySelectorAll("[data-revela-grupo]").forEach((g) => {
    [...g.children].forEach((filho, i) => filho.style.setProperty("--i", i));
  });

  // Contagem dos números da seção Na mídia
  const contar = (el) => {
    const alvo = Number(el.dataset.conta);
    const sufixo = el.dataset.sufixo || "";
    if (reduz || !alvo) { el.textContent = alvo + sufixo; return; }
    const inicio = performance.now();
    const dur = 1800;
    const passo = (t) => {
      const p = Math.min(1, (t - inicio) / dur);
      const v = Math.round(alvo * (1 - Math.pow(1 - p, 3)));
      el.textContent = v + sufixo;
      if (p < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  };

  const revelar = (el) => {
    el.classList.add("is-visivel");
    if (el.classList.contains("midia__numeros")) el.querySelectorAll("[data-conta]").forEach(contar);
  };
  const alvos = [
    ...document.querySelectorAll("[data-revela], [data-revela-grupo], [data-vozes], [data-holofote], .midia__titulo, .midia__palco"),
  ];
  if (reduz || !("IntersectionObserver" in window)) {
    alvos.forEach(revelar);
  } else {
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        revelar(e.target);
        obs.unobserve(e.target);
      });
    }, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
    alvos.forEach((el) => obs.observe(el));
  }

  /* ---------- Fases: correm para o lado enquanto a página desce ----------
     A seção ganha a altura do percurso lateral; o palco fica preso no topo
     e o trilho anda na mesma medida da rolagem. */
  const secFases = document.querySelector("[data-horizontal]");
  if (secFases) {
    const palco = secFases.querySelector(".momentos__palco");
    const janela = secFases.querySelector(".momentos__janela");
    const trilhoF = secFases.querySelector(".momentos__trilho");
    const listaF = secFases.querySelector(".momentos__lista");
    const fases = [...listaF.children];
    let curso = 0, nos = [], esq = 0, pedidoF = 0, larguraF = 0, alturaF = 0;

    const moverFases = () => {
      pedidoF = 0;
      if (!secFases.classList.contains("is-fixo")) return;
      if (palco.scrollLeft) palco.scrollLeft = 0; // navegadores sem overflow: clip
      const percurso = secFases.offsetHeight - palco.offsetHeight;
      const p = percurso > 0 ? Math.min(1, Math.max(0, -secFases.getBoundingClientRect().top / percurso)) : 0;
      trilhoF.style.setProperty("--x", (-p * curso).toFixed(1) + "px");
      // a luz da linha é um ponto da tela: começa no 1º marcador e vai até onde o último
      // marcador termina (no celular ele sai da tela, então a luz fica parada no meio)
      const ult = nos.length - 1;
      const foco0 = esq + nos[0] + (nos[1] - nos[0]) * 0.45; // a fase acende quando entra bem na tela
      const foco1 = Math.max(esq + nos[ult] - curso, foco0);
      const ponta = foco0 + p * (foco1 - foco0) - esq + p * curso; // na medida da lista
      listaF.style.setProperty("--preenche", (Math.min(nos[ult], Math.max(nos[0], ponta)) - nos[0]).toFixed(1) + "px");
      fases.forEach((f, i) => f.classList.toggle("is-aceso", nos[i] <= ponta + 1));
    };
    const medirFases = () => {
      larguraF = window.innerWidth; alturaF = window.innerHeight;
      secFases.classList.add("is-fixo");
      secFases.style.height = "";
      trilhoF.style.setProperty("--x", "0px");
      curso = Math.max(0, trilhoF.scrollWidth - janela.clientWidth);
      if (curso < 8) { // tudo cabe na tela: não precisa prender
        secFases.classList.remove("is-fixo");
        listaF.style.removeProperty("--preenche");
        fases.forEach((f) => f.classList.add("is-aceso"));
        return;
      }
      // a tela é baixa demais? primeiro tira o parágrafo; se ainda não couber, vira fileira de arrastar
      const cabe = () => {
        const cs = getComputedStyle(palco);
        const precisa = [...palco.children].reduce((h, c) => h + c.offsetHeight, 0) + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
        return precisa <= palco.clientHeight;
      };
      secFases.classList.remove("is-compacto");
      if (!cabe()) secFases.classList.add("is-compacto");
      if (!cabe()) {
        secFases.classList.remove("is-fixo", "is-compacto");
        listaF.style.removeProperty("--preenche");
        fases.forEach((f) => f.classList.add("is-aceso"));
        return;
      }
      secFases.style.height = Math.round(palco.offsetHeight + curso) + "px";
      const base = listaF.getBoundingClientRect().left;
      esq = base - janela.getBoundingClientRect().left;
      nos = fases.map((f) => { const r = f.querySelector(".momento__no").getBoundingClientRect(); return r.left + r.width / 2 - base; });
      moverFases();
    };

    if (!reduz) {
      medirFases();
      window.addEventListener("scroll", () => { if (!pedidoF) pedidoF = requestAnimationFrame(moverFases); }, { passive: true });
      let esperaF;
      window.addEventListener("resize", () => {
        // no celular a barra do navegador muda a altura a toda hora: só mede de novo se mudar de fato
        if (window.innerWidth === larguraF && Math.abs(window.innerHeight - alturaF) < 120) return;
        clearTimeout(esperaF); esperaF = setTimeout(medirFases, 150);
      });
      if (document.fonts) document.fonts.ready.then(medirFases);
      window.addEventListener("load", medirFases);
      // Teclado: ao focar um link fora da tela, a página rola até a fase aparecer
      trilhoF.addEventListener("focusin", (e) => {
        if (!secFases.classList.contains("is-fixo")) return;
        const alvo = e.target.closest(".momento, .momentos__cta") || e.target;
        // espera a rolagem que o próprio navegador faz ao focar, e corrige depois dela
        setTimeout(() => {
          palco.scrollLeft = 0; janela.scrollLeft = 0;
          const pad = parseFloat(getComputedStyle(trilhoF).paddingLeft) || 0;
          const desloc = alvo.getBoundingClientRect().left - trilhoF.getBoundingClientRect().left - pad;
          const p = Math.min(1, Math.max(0, desloc / curso));
          const topoSec = secFases.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({ top: topoSec + p * (secFases.offsetHeight - palco.offsetHeight), behavior: "auto" });
        }, 0);
      });
    }
  }

  // Paralaxe suave nas fotos grandes
  const camadas = [
    [document.querySelector(".hero__foto"), 0.18],
    [document.querySelector(".juri__foto"), 0.12],
    [document.querySelector(".midia__foto"), 0.12],
    [document.querySelector(".final__foto"), 0.12],
  ].filter(([el]) => el);
  let pedido = 0;
  const paralaxe = () => {
    pedido = 0;
    const h = window.innerHeight;
    camadas.forEach(([el, f]) => {
      if (emPe.matches) { el.style.transform = ""; return; }
      const caixa = el.parentElement.getBoundingClientRect();
      if (caixa.bottom < -200 || caixa.top > h + 200) return;
      const centro = caixa.top + caixa.height / 2 - h / 2;
      el.style.transform = `translate3d(0, ${(-centro * f).toFixed(1)}px, 0)`;
    });
  };
  if (!reduz && camadas.length) {
    window.addEventListener("scroll", () => { if (!pedido) pedido = requestAnimationFrame(paralaxe); }, { passive: true });
    window.addEventListener("resize", paralaxe);
    paralaxe();
  }

  // Luz que acompanha o ponteiro no hero
  if (!reduz && ponteiroFino && hero) {
    const luzHero = hero.querySelector(".hero__luz");
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      luzHero.style.setProperty("--px", ((e.clientX - r.left) / r.width) * 100 + "%");
      luzHero.style.setProperty("--py", ((e.clientY - r.top) / r.height) * 100 + "%");
      hero.classList.add("is-luz");
    });
    hero.addEventListener("pointerleave", () => hero.classList.remove("is-luz"));
  }

  // Botões de luz com leve atração magnética
  if (!reduz && ponteiroFino) {
    document.querySelectorAll(".btn--luz:not(.whats-fixo)").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.18;
        const y = (e.clientY - r.top - r.height / 2) * 0.3;
        btn.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      });
      btn.addEventListener("pointerleave", () => { btn.style.transform = ""; });
    });
  }

  // Carrossel de matérias: arrastar, setas e barra de progresso
  const carrossel = document.querySelector(".carrossel");
  if (carrossel) {
    const lista = carrossel.querySelector(".recortes");
    const barraCar = document.querySelector(".carrossel__progresso i");
    const [btnAnt, btnProx] = document.querySelectorAll("[data-carrossel]");
    const atualizar = () => {
      const max = carrossel.scrollWidth - carrossel.clientWidth;
      const vis = carrossel.clientWidth / carrossel.scrollWidth;
      const pos = max > 0 ? carrossel.scrollLeft / max : 0;
      if (barraCar) {
        barraCar.style.width = (vis * 100).toFixed(2) + "%";
        barraCar.style.left = (pos * (1 - vis) * 100).toFixed(2) + "%";
      }
      if (btnAnt) btnAnt.disabled = carrossel.scrollLeft < 4;
      if (btnProx) btnProx.disabled = carrossel.scrollLeft > max - 4;
    };
    const passoCarrossel = () => {
      const item = lista.querySelector("li");
      const gap = parseFloat(getComputedStyle(lista).columnGap) || 0;
      return item ? item.getBoundingClientRect().width + gap : carrossel.clientWidth * 0.8;
    };
    document.querySelectorAll("[data-carrossel]").forEach((b) => {
      b.addEventListener("click", () => {
        carrossel.scrollBy({ left: Number(b.dataset.carrossel) * passoCarrossel(), behavior: reduz ? "auto" : "smooth" });
      });
    });
    carrossel.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        carrossel.scrollBy({ left: (e.key === "ArrowRight" ? 1 : -1) * passoCarrossel(), behavior: reduz ? "auto" : "smooth" });
      }
    });
    carrossel.addEventListener("scroll", atualizar, { passive: true });
    window.addEventListener("resize", atualizar);
    atualizar();

    // Arrastar com o mouse (no toque, a rolagem nativa já resolve)
    let arrastando = false, moveu = false, x0 = 0, s0 = 0;
    carrossel.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      arrastando = true; moveu = false; x0 = e.clientX; s0 = carrossel.scrollLeft;
    });
    window.addEventListener("pointermove", (e) => {
      if (!arrastando) return;
      const dx = e.clientX - x0;
      if (!moveu && Math.abs(dx) > 6) { moveu = true; carrossel.classList.add("is-arrastando"); }
      if (moveu) carrossel.scrollLeft = s0 - dx;
    });
    window.addEventListener("pointerup", () => {
      if (!arrastando) return;
      arrastando = false;
      if (moveu) {
        carrossel.classList.remove("is-arrastando");
        // encaixa no cartão mais próximo
        const p = passoCarrossel();
        carrossel.scrollTo({ left: Math.round(carrossel.scrollLeft / p) * p, behavior: reduz ? "auto" : "smooth" });
      }
    });
    carrossel.addEventListener("click", (e) => { if (moveu) { e.preventDefault(); moveu = false; } }, true);
    carrossel.addEventListener("dragstart", (e) => e.preventDefault());
  }

  // Poeira no feixe de luz da seção Na mídia
  const tela = document.querySelector(".midia__poeira");
  if (tela && !reduz && tela.getContext) {
    const ctx = tela.getContext("2d");
    const palco = tela.parentElement;
    let w = 0, h = 0, dpr = 1, ativo = false, quadro = 0;
    const graos = [];
    const medir = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = palco.clientWidth; h = palco.clientHeight;
      tela.width = Math.round(w * dpr); tela.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const novoGrao = (inicio) => ({
      x: w * (emPe.matches ? 0.2 + Math.random() * 0.7 : 0.55 + Math.random() * 0.42),
      y: inicio ? Math.random() * h : -10,
      r: 0.4 + Math.random() * 1.5,
      v: 0.08 + Math.random() * 0.28,
      d: (Math.random() - 0.5) * 0.18,
      a: 0.15 + Math.random() * 0.55,
      f: Math.random() * Math.PI * 2,
    });
    const desenhar = () => {
      if (!ativo) return;
      ctx.clearRect(0, 0, w, h);
      graos.forEach((g, i) => {
        g.y += g.v; g.x += g.d + Math.sin((g.y + g.f * 40) / 60) * 0.12; g.f += 0.02;
        if (g.y > h + 10) graos[i] = novoGrao(false);
        const brilho = g.a * (0.6 + 0.4 * Math.sin(g.f)) * Math.max(0, 1 - g.y / h);
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(236, 238, 244, ${brilho.toFixed(3)})`;
        ctx.fill();
      });
      quadro = requestAnimationFrame(desenhar);
    };
    medir();
    for (let i = 0; i < (emPe.matches ? 40 : 90); i++) graos.push(novoGrao(true));
    window.addEventListener("resize", medir);
    new IntersectionObserver((e) => {
      ativo = e[0].isIntersecting;
      cancelAnimationFrame(quadro);
      if (ativo) quadro = requestAnimationFrame(desenhar);
    }).observe(palco);
  }

  // FAQ: abrir e fechar com animação de altura
  document.querySelectorAll(".faq__item").forEach((item) => {
    const resumo = item.querySelector("summary");
    const resposta = item.querySelector(".faq__resposta");
    if (!resumo || !resposta || reduz || !resposta.animate) return;
    let animando = false;
    resumo.addEventListener("click", (e) => {
      e.preventDefault();
      if (animando) return;
      animando = true;
      const ease = "cubic-bezier(.2, .7, .1, 1)";
      if (item.open) {
        const alt = resposta.offsetHeight;
        resposta.animate([{ height: alt + "px", opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 380, easing: ease })
          .onfinish = () => { item.open = false; animando = false; };
      } else {
        item.open = true;
        const alt = resposta.offsetHeight;
        resposta.animate([{ height: "0px", opacity: 0 }, { height: alt + "px", opacity: 1 }], { duration: 520, easing: ease })
          .onfinish = () => { animando = false; };
      }
    });
  });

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
