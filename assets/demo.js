/* =============================================================
   Cordel 2.0 — Instituições: demonstração ilustrada

   Sem este script, as cinco cenas aparecem inteiras na página.
   Em tela larga, ele mostra uma cena por vez, com botão para assistir,
   pausar e rever. A demonstração passa sozinha uma única vez, quando
   entra na tela, e só se o computador não pede menos movimento.
   Em tela estreita, as cenas ficam lado a lado, para deslizar.
   ============================================================= */
(function () {
  'use strict';

  var demo = document.getElementById('demo');
  var tocar = document.getElementById('demo-tocar');
  if (!demo || !tocar || !window.matchMedia) { return; }

  var TEMPO = 5500; // por cena, em milissegundos
  var cenas = Array.prototype.slice.call(demo.querySelectorAll('.cena'));
  var largo = window.matchMedia('(min-width: 1000px)');
  var calmo = window.matchMedia('(prefers-reduced-motion: reduce)');
  var atual = 0;
  var relogio = null;
  var jaTocou = false;

  demo.style.setProperty('--tempo', TEMPO + 'ms');

  function mostrar(n) {
    atual = n;
    cenas.forEach(function (cena, i) {
      cena.classList.toggle('ativa', i === n);
      var botao = cena.querySelector('h3 button');
      if (botao) { botao.setAttribute('aria-expanded', i === n ? 'true' : 'false'); }
    });
  }

  function rotulo() {
    if (relogio) { tocar.textContent = 'Pausar'; return; }
    tocar.textContent = atual === cenas.length - 1 ? 'Ver de novo' : 'Assistir';
  }

  function parar() {
    clearTimeout(relogio);
    relogio = null;
    demo.classList.remove('tocando');
    rotulo();
  }

  function agendarProxima() {
    clearTimeout(relogio);
    relogio = setTimeout(function () {
      if (atual >= cenas.length - 1) { parar(); return; }
      mostrar(atual + 1);
      if (atual >= cenas.length - 1) { parar(); } else { agendarProxima(); }
    }, TEMPO);
  }

  function comecar() {
    jaTocou = true;
    mostrar(atual >= cenas.length - 1 ? 0 : atual);
    demo.classList.add('tocando');
    agendarProxima();
    rotulo();
  }

  // O título de cada cena só é botão quando há o que abrir (tela larga).
  function montar() {
    if (largo.matches) {
      cenas.forEach(function (cena, i) {
        var titulo = cena.querySelector('h3');
        if (titulo.querySelector('button')) { return; }
        var botao = document.createElement('button');
        botao.type = 'button';
        botao.textContent = titulo.textContent;
        botao.setAttribute('aria-controls', cena.querySelector('.cena-tela').id);
        botao.addEventListener('click', function () { jaTocou = true; parar(); mostrar(i); rotulo(); });
        titulo.textContent = '';
        titulo.appendChild(botao);
      });
      demo.classList.add('viva');
      demo.removeAttribute('tabindex');
      demo.removeAttribute('aria-label');
      tocar.hidden = false;
      mostrar(atual);
    } else {
      parar();
      demo.classList.remove('viva');
      cenas.forEach(function (cena) {
        var botao = cena.querySelector('h3 button');
        if (botao) { botao.parentNode.textContent = botao.textContent; }
        cena.classList.remove('ativa');
      });
      // A faixa que desliza também anda pelas setas do teclado.
      demo.tabIndex = 0;
      demo.setAttribute('aria-label', 'Cinco cenas: deslize para o lado');
      tocar.hidden = true;
    }
    rotulo();
  }

  tocar.addEventListener('click', function () { if (relogio) { parar(); } else { comecar(); } });
  if (largo.addEventListener) { largo.addEventListener('change', montar); }
  montar();

  // Quem entra na demonstração pelo teclado ou pelo leitor de tela lê no próprio ritmo.
  demo.addEventListener('focusin', function () { if (relogio) { parar(); } });

  if ('IntersectionObserver' in window) {
    var olho = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting && !jaTocou && largo.matches && !calmo.matches) { comecar(); }
        if (!e.isIntersecting && relogio) { parar(); }
      });
    }, { threshold: 0.5 });
    olho.observe(demo);
  }
})();
