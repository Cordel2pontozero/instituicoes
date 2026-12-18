/*
 * Preços do plano para instituições: Arara, Simulador de Redação ENEM (Cordel 2.0)
 *
 * VALORES PRELIMINARES. Preço, período e condições finais ficam no contrato.
 *
 * Um "uso" é um simulado de redação de um estudante (redação enviada e
 * corrigida nas cinco competências). O preço de cada simulado depende de:
 *   - quantos estudantes usam (faixa);
 *   - quantos simulados cada estudante faz por mês (frequência).
 * O número de professores não muda o preço.
 *
 * Tabela que sai destes números (R$ por simulado):
 *
 *   estudantes   1x/mês  2x/mês  3x/mês  4x/mês
 *   até 40        6,90    6,00    5,70    5,50
 *   41 a 59       5,90    5,00    4,70    4,50
 *   60 a 79       5,70    4,80    4,50    4,30
 *   80 a 99       5,50    4,60    4,30    4,10
 *   100 ou mais   5,30    4,40    4,10    3,90  (piso)
 */
(function (raiz) {
  'use strict';

  var PRECOS = {
    faixas: [
      { min: 1, max: 40, preco: 6.90, nome: 'até 40 estudantes' },
      { min: 41, max: 59, preco: 5.90, nome: '41 a 59 estudantes' },
      { min: 60, max: 79, preco: 5.70, nome: '60 a 79 estudantes' },
      { min: 80, max: 99, preco: 5.50, nome: '80 a 99 estudantes' },
      { min: 100, max: Infinity, preco: 5.30, nome: '100 estudantes ou mais' },
    ],
    // Desconto por simulado, conforme os simulados por estudante no mês.
    descontoFrequencia: { 1: 0, 2: 0.90, 3: 1.20, 4: 1.40 },
    nomesFrequencia: { 1: '1 por mês', 2: '2 por mês (quinzenal)', 3: '3 por mês', 4: '4 por mês (semanal)' },
    piso: 3.90,
  };

  var PERIODO = {
    texto: 'março à primeira semana de novembro',
    curto: 'mar. a 1ª sem. de nov.',
    meses: 8.25, // 8 meses (março a outubro) e 1 semana
  };

  function centavos(v) { return Math.round(v * 100) / 100; }

  function faixaDe(estudantes) {
    for (var i = 0; i < PRECOS.faixas.length; i++) {
      var f = PRECOS.faixas[i];
      if (estudantes >= f.min && estudantes <= f.max) return f;
    }
    return PRECOS.faixas[PRECOS.faixas.length - 1];
  }

  function normalizar(valor, min, max) {
    var n = Math.floor(Number(valor));
    if (!isFinite(n)) n = min;
    return Math.min(max, Math.max(min, n));
  }

  function precoPorSimulado(estudantes, frequencia) {
    var n = normalizar(estudantes, 1, 100000);
    var f = normalizar(frequencia, 1, 4);
    var faixa = faixaDe(n);
    var desconto = PRECOS.descontoFrequencia[f] || 0;
    var preco = Math.max(PRECOS.piso, centavos(faixa.preco - desconto));
    return { preco: preco, faixa: faixa, descontoFrequencia: desconto, noPiso: preco <= PRECOS.piso };
  }

  function simular(entrada) {
    var n = normalizar(entrada.estudantes, 1, 100000);
    var f = normalizar(entrada.frequencia, 1, 4);
    var professores = normalizar(entrada.professores, 0, 100000);
    var p = precoPorSimulado(n, f);
    var simuladosMes = n * f;
    var simuladosPeriodo = Math.round(simuladosMes * PERIODO.meses);
    var totalPeriodo = centavos(simuladosPeriodo * p.preco);
    return {
      estudantes: n,
      frequencia: f,
      professores: professores,
      preco: p.preco,
      faixa: p.faixa,
      descontoFrequencia: p.descontoFrequencia,
      noPiso: p.noPiso,
      simuladosMes: simuladosMes,
      mensal: centavos(simuladosMes * p.preco),
      simuladosPeriodo: simuladosPeriodo,
      totalPeriodo: totalPeriodo,
      porEstudantePeriodo: centavos(totalPeriodo / n),
      dicas: dicas(n, f, p.preco),
    };
  }

  /** Mostra o próximo degrau de preço, para a escola ver o efeito de usar mais. */
  function dicas(n, f, preco) {
    var lista = [];
    if (f < 4) {
      var semanal = precoPorSimulado(n, 4).preco;
      if (semanal < preco) lista.push('Com 4 simulados por mês (semanal), cada simulado sai a ' + reais(semanal) + '.');
    }
    if (n <= 40) {
      lista.push('Acima de 40 estudantes, o simulado parte de ' + reais(precoPorSimulado(41, f).preco) + '.');
    } else if (n < 100) {
      lista.push('A partir de 100 estudantes: ' + reais(precoPorSimulado(100, f).preco) + ' por simulado nesta frequência (piso de ' +
        reais(PRECOS.piso) + ' com uso semanal).');
    }
    return lista;
  }

  function reais(v) {
    return 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function tabela() {
    return PRECOS.faixas.map(function (faixa) {
      return {
        faixa: faixa.nome,
        precos: [1, 2, 3, 4].map(function (f) { return precoPorSimulado(faixa.min, f).preco; }),
      };
    });
  }

  var api = { PRECOS: PRECOS, PERIODO: PERIODO, precoPorSimulado: precoPorSimulado, simular: simular, tabela: tabela, reais: reais };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.PrecosCordel = api;
})(typeof window !== 'undefined' ? window : this);
