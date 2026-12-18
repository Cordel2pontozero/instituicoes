(function () {
  'use strict';

  // ------------------------------------------------------------------
  // Ajustes da página
  // ------------------------------------------------------------------
  var CONFIG = {
    // Link do evento de 20 minutos no Calendly (ex.: https://calendly.com/conta/demonstracao-arara).
    // Vazio = o botão "Pedir um horário" leva ao formulário de interesse, já marcado.
    agendaUrl: 'https://calendly.com/contato-cordel2pontozero/30min',
  };

  var P = window.PrecosCordel;
  if (!P) return;

  function $(s) { return document.querySelector(s); }
  function inteiro(n) { return Number(n).toLocaleString('pt-BR'); }

  var campoEstudantes = $('#estudantes');
  var faixaEstudantes = $('#estudantes-faixa');
  var campoProfessores = $('#professores');

  function frequencia() {
    var r = document.querySelector('input[name="frequencia"]:checked');
    return r ? Number(r.value) : 1;
  }

  function simulacao() {
    return P.simular({ estudantes: campoEstudantes.value, frequencia: frequencia(), professores: campoProfessores.value });
  }
  // O formulário de interesse (interesse.js) põe esta simulação na mensagem.
  window.CordelSimulacao = simulacao;

  function desenharTabela(r) {
    var corpo = $('#tabela-precos tbody');
    if (!corpo) return;
    corpo.innerHTML = '';
    var faixasUsadas = r ? r.partes.map(function (p) { return p.faixa.nome; }) : [];
    P.tabela().forEach(function (linha) {
      var tr = document.createElement('tr');
      var th = document.createElement('td');
      th.textContent = linha.faixa;
      tr.appendChild(th);
      linha.precos.forEach(function (preco, i) {
        var td = document.createElement('td');
        td.textContent = P.reais(preco);
        if (r && faixasUsadas.indexOf(linha.faixa) >= 0 && i + 1 === r.frequencia) td.className = 'atual';
        tr.appendChild(td);
      });
      corpo.appendChild(tr);
    });
  }

  function atualizar() {
    var r = simulacao();
    $('#r-rotulo').textContent = r.partes.length > 1 ? 'Preço médio por simulado' : 'Preço por simulado';
    $('#r-preco').textContent = P.reais(r.precoMedio);
    $('#r-detalhe').textContent = inteiro(r.estudantes) + (r.estudantes === 1 ? ' estudante' : ' estudantes') +
      ' · ' + P.PRECOS.nomesFrequencia[r.frequencia];
    // Como a conta se divide nas faixas (só quando há mais de uma).
    var faixas = $('#r-faixas');
    faixas.innerHTML = '';
    if (r.partes.length > 1) {
      r.partes.forEach(function (p) {
        var li = document.createElement('li');
        li.textContent = inteiro(p.estudantes) + (p.estudantes === 1 ? ' estudante a ' : ' estudantes a ') + P.reais(p.preco);
        faixas.appendChild(li);
      });
    }
    $('#r-mensal').textContent = P.reais(r.mensal);
    $('#r-mensal-qtd').textContent = inteiro(r.simuladosMes) + ' simulados';
    $('#r-periodo').textContent = P.reais(r.totalPeriodo);
    $('#r-periodo-qtd').textContent = inteiro(r.simuladosPeriodo) + ' simulados · ' + P.PERIODO.curto;
    $('#r-estudante').textContent = P.reais(r.porEstudantePeriodo);
    $('#r-professores').textContent = r.professores === 0
      ? 'Para os professores que acompanharem, sem custo:'
      : (r.professores === 1 ? 'Para 1 professor' : 'Para ' + inteiro(r.professores) + ' professores') + ', sem custo:';
    var dicas = $('#r-dicas');
    dicas.innerHTML = '';
    r.dicas.forEach(function (d) { var li = document.createElement('li'); li.textContent = d; dicas.appendChild(li); });
    desenharTabela(r);
  }

  // Número e barra andam juntos.
  campoEstudantes.addEventListener('input', function () {
    var v = Number(campoEstudantes.value);
    if (isFinite(v) && v > 0) faixaEstudantes.value = String(Math.min(Number(faixaEstudantes.max), v));
    atualizar();
  });
  campoEstudantes.addEventListener('change', function () {
    var v = Math.floor(Number(campoEstudantes.value));
    if (!isFinite(v) || v < 1) v = 1;
    campoEstudantes.value = String(v);
    atualizar();
  });
  faixaEstudantes.addEventListener('input', function () { campoEstudantes.value = faixaEstudantes.value; atualizar(); });
  campoProfessores.addEventListener('input', atualizar);
  campoProfessores.addEventListener('change', function () {
    var v = Math.floor(Number(campoProfessores.value));
    campoProfessores.value = String(!isFinite(v) || v < 0 ? 0 : v);
    atualizar();
  });
  Array.prototype.forEach.call(document.querySelectorAll('input[name="frequencia"]'), function (r) {
    r.addEventListener('change', atualizar);
  });

  // Agenda
  var area = $('#agenda-area');
  if (area) {
    if (/^https:\/\//.test(CONFIG.agendaUrl)) {
      // O Calendly só carrega no clique: antes disso, nada de fora entra na página.
      $('#agenda-frase').textContent = 'Escolha o dia e o horário livres, e o convite com o link do Google Meet chega no seu e-mail.';
      // Os horários valem os do Calendly: a lista fixa da página sai, para não haver duas versões.
      var horarios = area.querySelector('.horarios');
      if (horarios) { horarios.hidden = true; horarios.previousElementSibling.hidden = true; }
      var botaoAgenda = $('#agenda-botao');
      botaoAgenda.textContent = 'Ver horários livres';
      botaoAgenda.href = CONFIG.agendaUrl;
      botaoAgenda.target = '_blank';
      botaoAgenda.rel = 'noopener';
      botaoAgenda.removeAttribute('data-interesse');
      botaoAgenda.addEventListener('click', function (evento) {
        evento.preventDefault();
        var endereco = new URL(CONFIG.agendaUrl);
        endereco.searchParams.set('embed_domain', location.hostname || 'instituicoes.cordel2pontozero.com');
        endereco.searchParams.set('embed_type', 'Inline');
        var iframe = document.createElement('iframe');
        iframe.src = endereco.href;
        iframe.title = 'Agendar demonstração de 20 minutos';
        var fora = document.createElement('p');
        var ligacao = document.createElement('a');
        ligacao.href = CONFIG.agendaUrl;
        ligacao.target = '_blank';
        ligacao.rel = 'noopener';
        ligacao.textContent = 'Abrir a agenda em outra aba';
        fora.appendChild(ligacao);
        var espera = document.createElement('p');
        espera.setAttribute('role', 'status');
        espera.textContent = 'Carregando a agenda. Pode levar alguns segundos…';
        // O quadro "carrega" antes de o calendário aparecer: o aviso só sai quando o Calendly diz que está pronto.
        window.addEventListener('message', function pronto(m) {
          if (m.origin !== 'https://calendly.com' || !m.data || m.data.event !== 'calendly.event_type_viewed') return;
          window.removeEventListener('message', pronto);
          espera.remove();
        });
        setTimeout(function () { espera.remove(); }, 30000);
        botaoAgenda.hidden = true;
        area.appendChild(espera);
        area.appendChild(iframe);
        area.appendChild(fora);
        iframe.focus();
      });
    }
  }

  atualizar();
})();
