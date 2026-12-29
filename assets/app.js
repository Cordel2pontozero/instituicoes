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

  var campoInicio = $('#inicio');
  var campoFim = $('#fim');
  var campoSeguranca = $('#seguranca');
  // As últimas datas que valem: enquanto a pessoa digita, a conta não some.
  var periodo = { inicio: P.PERIODO.inicio, fim: P.PERIODO.fim };

  function lerPeriodo() {
    // O min e o max do HTML só limitam o calendário que abre: quem digita passa deles.
    var vale = campoInicio.validity.valid && campoFim.validity.valid && P.calendario(campoInicio.value, campoFim.value, 1) !== null;
    if (vale) { periodo.inicio = campoInicio.value; periodo.fim = campoFim.value; }
    return vale;
  }

  function avisarPeriodo() {
    var vale = lerPeriodo();
    $('#erro-periodo').textContent = vale ? '' : 'Confira as datas: o fim vem depois do início, entre janeiro de 2027 e dezembro de 2028, e o período passa por no máximo 12 meses, contando os incompletos. A conta mostra as últimas datas válidas.';
    [campoInicio, campoFim].forEach(function (c) { if (vale) c.removeAttribute('aria-invalid'); else c.setAttribute('aria-invalid', 'true'); });
  }

  function frequencia() {
    var r = document.querySelector('input[name="frequencia"]:checked');
    return r ? Number(r.value) : 1;
  }

  function simulacao() {
    lerPeriodo();
    return P.simular({
      estudantes: campoEstudantes.value, frequencia: frequencia(), professores: campoProfessores.value,
      inicio: periodo.inicio, fim: periodo.fim, seguranca: campoSeguranca.checked,
    });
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
      var th = document.createElement('th');
      th.scope = 'row';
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

  // Mês a mês: quantos simulados cabem e quanto custa cada mês.
  function desenharMeses(r) {
    var corpo = $('#r-meses tbody');
    corpo.innerHTML = '';
    var variosAnos = r.periodo.meses[0].ano !== r.periodo.meses[r.periodo.meses.length - 1].ano;
    r.periodo.meses.forEach(function (m) {
      var tr = document.createElement('tr');
      var th = document.createElement('th');
      th.scope = 'row';
      th.textContent = m.nome + (variosAnos ? ' de ' + m.ano : '') + (m.inteiro ? '' : ' (' + m.dias + (m.dias === 1 ? ' dia)' : ' dias)'));
      tr.appendChild(th);
      [String(m.simulados), P.reais(m.valor)].forEach(function (t) {
        var td = document.createElement('td');
        td.textContent = t;
        tr.appendChild(td);
      });
      corpo.appendChild(tr);
    });
  }

  function atualizar() {
    var r = simulacao();
    $('#r-rotulo').textContent = r.partes.length > 1 ? 'Preço médio por simulado' : 'Preço por simulado';
    $('#r-preco').textContent = P.reais(r.precoMedio);
    var porEstudanteMes = P.reais(Math.round(r.mensal / r.estudantes * 100) / 100);
    $('#r-estudante-mes').textContent = porEstudanteMes;
    $('#r-detalhe').textContent = inteiro(r.estudantes) + (r.estudantes === 1 ? ' estudante' : ' estudantes') +
      ' · ' + P.PRECOS.nomesFrequencia[r.frequencia] + (r.seguranca ? ' · com o pacote Segurança de Dados, mais ' + P.reais(r.adicional) + ' por simulado (em preparação, sem data para abrir)' : '');
    // Como a conta se divide nas faixas (só quando há mais de uma), junto da tabela.
    $('#r-divisao').hidden = r.partes.length < 2;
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
    // Mesma conta da seção "A conta da correção": 10 minutos por texto.
    var horas = Math.round(r.simuladosMes * 10 / 60);
    $('#r-mensal-qtd').textContent = inteiro(r.simuladosMes) + (r.simuladosMes === 1 ? ' simulado' : ' simulados') +
      (horas >= 1 ? '. À mão, a 10 min por texto, ' + (horas === 1 ? 'seria 1 h' : 'seriam ' + inteiro(horas) + ' h') + ' de correção.' : '');
    $('#r-periodo-rotulo').textContent = r.periodo.texto.charAt(0).toUpperCase() + r.periodo.texto.slice(1);
    $('#r-periodo').textContent = P.reais(r.totalPeriodo);
    $('#r-periodo-qtd').textContent = r.periodo.simulados + (r.periodo.simulados === 1 ? ' simulado' : ' simulados') + ' e ' + P.reais(r.porEstudantePeriodo) + ' por estudante · ' + inteiro(r.simuladosPeriodo) + ' no total';
    desenharMeses(r);
    $('#r-professores').textContent = r.professores === 0
      ? 'Para os professores que acompanharem, sem custo:'
      : (r.professores === 1 ? 'Para 1 professor' : 'Para ' + inteiro(r.professores) + ' professores') + ', sem custo:';
    var dicas = $('#r-dicas');
    dicas.innerHTML = '';
    r.dicas.forEach(function (d) { var li = document.createElement('li'); li.textContent = d; dicas.appendChild(li); });
    desenharTabela(r);
    anunciar(P.reais(r.mensal) + ' por mês, ' + porEstudanteMes + ' por estudante. ' + P.reais(r.totalPeriodo) + ' ' + r.periodo.texto + '.');
  }

  // Leitor de tela: uma frase só, depois que a pessoa para de mexer (e nunca ao abrir a página).
  var espera = null, primeira = true;
  function anunciar(frase) {
    if (primeira) { primeira = false; return; }
    // Quem mexeu no simulador quer que o plano vá na mensagem; quem não mexeu não manda um plano que não escolheu.
    var incluir = document.querySelector('input[name="incluir_simulacao"]');
    if (incluir) incluir.checked = true;
    clearTimeout(espera);
    espera = setTimeout(function () { $('#r-anuncio').textContent = frase; }, 700);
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
    campoEstudantes.value = String(Math.min(v, Number(campoEstudantes.max)));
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

  var esperaPeriodo = null;
  [campoInicio, campoFim].forEach(function (c) {
    // Quem digita o ano passa por 0002, 0020 e 0202: o aviso espera a pessoa parar ou sair do campo.
    c.addEventListener('input', function () {
      clearTimeout(esperaPeriodo);
      if (lerPeriodo()) { avisarPeriodo(); atualizar(); } else esperaPeriodo = setTimeout(avisarPeriodo, 1500);
    });
    c.addEventListener('blur', function () { clearTimeout(esperaPeriodo); avisarPeriodo(); });
  });
  campoSeguranca.addEventListener('change', atualizar);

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
        iframe.focus({ preventScroll: true });
      });
      // Quem clica em "Agendar demonstração" já pediu a agenda: ela abre junto.
      Array.prototype.forEach.call(document.querySelectorAll('a[href="#agendar"]'), function (l) {
        l.addEventListener('click', function () { if (!botaoAgenda.hidden) botaoAgenda.click(); });
      });
    }
  }

  avisarPeriodo();
  atualizar();
  // Ao voltar para a página, o navegador pode devolver outros valores aos campos.
  window.addEventListener('pageshow', function () { avisarPeriodo(); primeira = true; atualizar(); });
})();
