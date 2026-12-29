/* =============================================================
   Cordel 2.0 — Instituições: formulário de interesse

   O formulário não envia nada pelo site e não guarda nada. Ele só monta a
   mensagem e abre o e-mail ou o WhatsApp de quem escreve, que confere e
   envia por lá. O endereço e o número vêm dos atributos do formulário
   (data-email e data-whatsapp). Sem número, o botão do WhatsApp não aparece.
   Os campos entram na mensagem na ordem da página, com o rótulo de
   data-rotulo; um grupo de caixas (fieldset com data-rotulo) entra como
   uma linha só, com as opções marcadas. Se a caixa "incluir a simulação"
   estiver marcada, o plano simulado entra no fim.
   Sem script, o formulário abre o e-mail pelo próprio navegador (action
   mailto) e o botão do WhatsApp fica escondido.
   ============================================================= */
(function () {
  'use strict';

  var form = document.getElementById('interesse-form');
  if (!form) { return; }

  var EMAIL = form.getAttribute('data-email') || '';
  var WHATSAPP = (form.getAttribute('data-whatsapp') || '').replace(/\D/g, '');
  // Acima disso, o Chrome e o Edge no Windows não passam o endereço mailto ao programa de e-mail (2048), e alguns
  // programas cortam o corpo: a mensagem vai copiada, para colar.
  var LIMITE_DO_MAILTO = 1800;
  var erro = document.getElementById('interesse-erro');
  var situacao = document.getElementById('interesse-situacao');
  var canal = 'email';
  var marcado = null;

  form.noValidate = true;

  function texto(campo) {
    return typeof campo.value === 'string' ? campo.value.trim() : '';
  }

  function marcadosEm(grupo) {
    var lista = [];
    var caixas = grupo.querySelectorAll('input[type="checkbox"]:checked');
    for (var i = 0; i < caixas.length; i++) { lista.push(caixas[i].value); }
    return lista;
  }

  function linhasDoFormulario() {
    var linhas = [];
    var itens = form.querySelectorAll('[data-rotulo]');
    for (var i = 0; i < itens.length; i++) {
      var item = itens[i];
      var valor = item.tagName === 'FIELDSET' ? marcadosEm(item).join('; ') : texto(item);
      if (valor) { linhas.push([item.getAttribute('data-rotulo'), valor]); }
    }
    return linhas;
  }

  function linhasDaSimulacao() {
    var caixa = form.elements.incluir_simulacao;
    if (!caixa || !caixa.checked || typeof window.CordelSimulacao !== 'function') { return []; }
    var r = window.CordelSimulacao();
    var P = window.PrecosCordel;
    return [
      '',
      'Plano que está no simulador:',
      '- ' + r.estudantes.toLocaleString('pt-BR') + (r.estudantes === 1 ? ' estudante, ' : ' estudantes, ') + P.PRECOS.nomesFrequencia[r.frequencia] +
        ', ' + r.professores.toLocaleString('pt-BR') + (r.professores === 1 ? ' professor' : ' professores'),
      '- ' + P.reais(r.precoMedio) + (r.partes.length > 1 ? ' por simulado, em média; ' : ' por simulado; ') + P.reais(r.mensal) + ' por mês; ' + P.reais(r.totalPeriodo) +
        ' no período (' + r.periodo.texto + ', ' + r.periodo.simulados + ' por estudante)',
    ].concat(r.seguranca ? ['- com o pacote Segurança de Dados (em preparação), já somado'] : []);
  }

  function montarMensagem() {
    var partes = ['Olá, Cordel 2.0! Quero levar a Arara para a minha instituição.', ''];
    var linhas = linhasDoFormulario();
    for (var i = 0; i < linhas.length; i++) { partes.push(linhas[i][0] + ': ' + linhas[i][1]); }
    var mensagem = form.elements.mensagem ? texto(form.elements.mensagem) : '';
    if (mensagem) { partes.push('', mensagem); }
    partes = partes.concat(linhasDaSimulacao());
    partes.push('', '(Mensagem montada em instituicoes.cordel2pontozero.com.)');
    return partes.join('\n');
  }

  function mostrar(elemento, frase) {
    if (elemento) { elemento.textContent = frase; }
  }

  function marcar(campo) {
    if (marcado) {
      marcado.removeAttribute('aria-invalid');
      marcado.removeAttribute('aria-describedby');
    }
    marcado = campo || null;
    if (marcado) {
      marcado.setAttribute('aria-invalid', 'true');
      marcado.setAttribute('aria-describedby', 'interesse-erro');
      // O aviso fica junto do campo, e não no fim do formulário.
      if (erro) { (marcado.tagName === 'FIELDSET' ? marcado : marcado.parentNode).appendChild(erro); }
    }
  }

  function oQueFalta() {
    var nome = form.elements.nome;
    var escola = form.elements.escola;
    if (nome && !texto(nome)) { return { campo: nome, foco: nome, frase: 'Escreva o seu nome.' }; }
    if (escola && !texto(escola)) { return { campo: escola, foco: escola, frase: 'Escreva o nome da escola, do cursinho ou da rede.' }; }
    var grupo = form.querySelector('fieldset[data-rotulo]');
    var mensagem = form.elements.mensagem;
    if (grupo && marcadosEm(grupo).length === 0 && !(mensagem && texto(mensagem))) {
      return { campo: grupo, foco: grupo.querySelector('input'), frase: 'Marque pelo menos um interesse ou conte, na mensagem, o que vocês procuram.' };
    }
    return null;
  }

  function abrir(endereco, novaAba) {
    if (!novaAba) { window.location.href = endereco; return; }
    var janela = window.open(endereco, '_blank');
    if (janela) { janela.opener = null; } else { window.location.href = endereco; }
  }

  function copiar(mensagem, seFalhar) {
    var area = window.navigator && window.navigator.clipboard;
    if (!area || typeof area.writeText !== 'function') { seFalhar(); return; }
    var promessa = area.writeText(mensagem);
    if (promessa && typeof promessa.then === 'function') { promessa.then(null, seFalhar); }
  }

  function enviarPorEmail(mensagem) {
    var escola = form.elements.escola ? texto(form.elements.escola) : '';
    var assunto = 'Arara na instituição' + (escola ? ': ' + escola : '');
    var inicio = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(assunto) + '&body=';
    var endereco = inicio + encodeURIComponent(mensagem.replace(/\n/g, '\r\n'));
    if (endereco.length <= LIMITE_DO_MAILTO) {
      abrir(endereco, false);
      mostrar(situacao, 'A mensagem abriu no seu programa de e-mail. Confira e envie por lá. Se nada abriu, use "Copiar a mensagem" e escreva para ' + EMAIL + '.');
      return;
    }
    var semCopia = function () {
      mostrar(situacao, 'A mensagem ficou longa para ir pelo e-mail e não deu para copiá-la. Encurte a mensagem ou escreva direto para ' + EMAIL + '.');
    };
    mostrar(situacao, 'A mensagem ficou longa para ir inteira pelo e-mail: ela foi copiada. Cole no corpo do e-mail que abriu, confira e envie.');
    copiar(mensagem, semCopia);
    abrir(inicio + encodeURIComponent('Cole aqui a mensagem que a página copiou para você.'), false);
  }

  // O botão do WhatsApp só aparece com este script e com um número no formulário.
  var botaoDoWhatsapp = form.querySelector('button[data-canal="whatsapp"]');
  if (botaoDoWhatsapp && WHATSAPP) { botaoDoWhatsapp.hidden = false; }

  // Copiar serve a quem usa e-mail no navegador; só aparece onde o navegador deixa copiar.
  var botaoDeCopiar = form.querySelector('button[data-canal="copiar"]');
  if (botaoDeCopiar && window.navigator && window.navigator.clipboard) { botaoDeCopiar.hidden = false; }

  var botoes = form.querySelectorAll('button[data-canal]');
  for (var b = 0; b < botoes.length; b++) {
    botoes[b].addEventListener('click', function () { canal = this.getAttribute('data-canal'); });
  }

  form.addEventListener('submit', function (evento) {
    evento.preventDefault();
    if (evento.submitter && evento.submitter.getAttribute('data-canal')) { canal = evento.submitter.getAttribute('data-canal'); }
    var escolhido = canal;
    canal = 'email';
    var falta = oQueFalta();
    if (falta) {
      mostrar(situacao, '');
      marcar(falta.campo);
      mostrar(erro, falta.frase);
      if (falta.foco && typeof falta.foco.focus === 'function') { falta.foco.focus(); }
      return;
    }
    mostrar(erro, '');
    marcar(null);
    var mensagem = montarMensagem();
    if (escolhido === 'whatsapp' && WHATSAPP) {
      abrir('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(mensagem), true);
      mostrar(situacao, 'A mensagem abriu no WhatsApp, numa aba nova. Confira e envie por lá. Se nada abriu, escreva para ' + EMAIL + '.');
    } else if (escolhido === 'copiar') {
      mostrar(situacao, 'Mensagem copiada. Cole num e-mail para ' + EMAIL + '.');
      copiar(mensagem, function () { mostrar(situacao, 'Não deu para copiar. Escreva direto para ' + EMAIL + '.'); });
    } else {
      enviarPorEmail(mensagem);
    }
  });

  // Corrigiu o campo, o aviso sai.
  form.addEventListener('input', function (evento) {
    if (!marcado) { return; }
    var falta = oQueFalta();
    if (marcado.contains(evento.target) || !falta || falta.campo !== marcado) { mostrar(erro, ''); marcar(null); }
  });

  // Ligações que já marcam um interesse no formulário ("Receber a proposta", "Pedir um horário").
  var atalhos = document.querySelectorAll('a[data-interesse]');
  for (var a = 0; a < atalhos.length; a++) {
    atalhos[a].addEventListener('click', function () {
      var caixa = document.getElementById(this.getAttribute('data-interesse'));
      if (caixa && caixa.type === 'checkbox') {
        caixa.checked = true;
        if (marcado && marcado.contains(caixa)) { mostrar(erro, ''); marcar(null); }
      }
      if (caixa && caixa.id === 'i-proposta' && form.elements.incluir_simulacao) { form.elements.incluir_simulacao.checked = true; }
    });
  }

  // Para o teste automático (testes/site.mjs).
  window.CordelInteresse = { montarMensagem: montarMensagem };
})();
