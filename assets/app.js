(function () {
  'use strict';

  // ------------------------------------------------------------------
  // Ajustes da página
  // ------------------------------------------------------------------
  var CONFIG = {
    // Link da página de agendamento do Google Agenda (Agenda de horários > Compartilhar).
    // Vazio = o botão "Pedir um horário" leva ao formulário de interesse, já marcado.
    agendaUrl: '',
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
    P.tabela().forEach(function (linha) {
      var tr = document.createElement('tr');
      var th = document.createElement('td');
      th.textContent = linha.faixa;
      tr.appendChild(th);
      linha.precos.forEach(function (preco, i) {
        var td = document.createElement('td');
        td.textContent = P.reais(preco);
        if (r && linha.faixa === r.faixa.nome && i + 1 === r.frequencia) td.className = 'atual';
        tr.appendChild(td);
      });
      corpo.appendChild(tr);
    });
  }

  function atualizar() {
    var r = simulacao();
    $('#r-preco').textContent = P.reais(r.preco);
    var detalhe = r.faixa.nome + ' · ' + P.PRECOS.nomesFrequencia[r.frequencia];
    if (r.descontoFrequencia) detalhe += ' · desconto de ' + P.reais(r.descontoFrequencia) + ' pela frequência';
    if (r.noPiso) detalhe += ' · preço mínimo';
    $('#r-detalhe').textContent = detalhe;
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
    if (CONFIG.agendaUrl) {
      var iframe = document.createElement('iframe');
      iframe.src = CONFIG.agendaUrl;
      iframe.title = 'Agendar demonstração de 20 minutos';
      iframe.loading = 'lazy';
      area.innerHTML = '';
      area.appendChild(iframe);
      var abrir = document.createElement('p');
      abrir.innerHTML = '<a target="_blank" rel="noopener">Abrir a agenda em outra aba</a>';
      abrir.querySelector('a').href = CONFIG.agendaUrl;
      area.appendChild(abrir);
    }
  }

  atualizar();
})();
