/*
 * Preços do plano para instituições: Arara, Simulador de Redação ENEM (Cordel 2.0)
 *
 * VALORES PRELIMINARES. Preço, período e condições finais ficam no contrato.
 *
 * Um "uso" é um simulado de redação de um estudante (redação enviada e
 * corrigida nas cinco competências). O preço depende de:
 *   - quantos estudantes usam (faixas);
 *   - quantos simulados cada estudante faz por mês (frequência).
 * O número de professores não muda o preço.
 *
 * O preço é POR FAIXA: cada faixa vale só para os estudantes que estão nela.
 * Numa escola com 50 estudantes, os 40 primeiros pagam o preço da 1ª faixa e
 * os outros 10, o da 2ª. Assim o total nunca cai quando entra mais um estudante.
 *
 * Tabela que sai destes números (R$ por simulado):
 *
 *   estudantes        1x/mês  2x/mês  3x/mês  4x/mês
 *   1º ao 40º          6,90    6,00    5,70    5,50
 *   41º ao 59º         5,90    5,00    4,70    4,50
 *   60º ao 79º         5,70    4,80    4,50    4,30
 *   80º ao 99º         5,50    4,60    4,30    4,10
 *   100º em diante     5,30    4,40    4,10    3,90  (piso)
 */
(function (raiz) {
  'use strict';

  var PRECOS = {
    faixas: [
      { min: 1, max: 40, preco: 6.90, nome: '1º ao 40º estudante' },
      { min: 41, max: 59, preco: 5.90, nome: '41º ao 59º estudante' },
      { min: 60, max: 79, preco: 5.70, nome: '60º ao 79º estudante' },
      { min: 80, max: 99, preco: 5.50, nome: '80º ao 99º estudante' },
      { min: 100, max: Infinity, preco: 5.30, nome: '100º estudante em diante' },
    ],
    // Desconto por simulado, conforme os simulados por estudante no mês.
    descontoFrequencia: { 1: 0, 2: 0.90, 3: 1.20, 4: 1.40 },
    nomesFrequencia: { 1: '1 por mês', 2: '2 por mês (quinzenal)', 3: '3 por mês', 4: '4 por mês (semanal)' },
    piso: 3.90,
  };

  var PERIODO = {
    texto: 'de março à primeira semana de novembro',
    curto: 'mar. a 1ª sem. de nov.',
    meses: 8.25, // 8 meses (março a outubro) e 1 semana
  };

  function centavos(v) { return Math.round(v * 100) / 100; }

  function normalizar(valor, min, max) {
    var n = Math.floor(Number(valor));
    if (!isFinite(n)) n = min;
    return Math.min(max, Math.max(min, n));
  }

  /** Preço de um simulado dentro de uma faixa, nesta frequência. */
  function precoDaFaixa(faixa, frequencia) {
    var f = normalizar(frequencia, 1, 4);
    return Math.max(PRECOS.piso, centavos(faixa.preco - (PRECOS.descontoFrequencia[f] || 0)));
  }

  /** Como os estudantes se dividem nas faixas: [{ faixa, estudantes, preco, mensal }]. */
  function dividir(estudantes, frequencia) {
    var n = normalizar(estudantes, 1, 100000);
    var f = normalizar(frequencia, 1, 4);
    var partes = [];
    PRECOS.faixas.forEach(function (faixa) {
      if (n < faixa.min) return;
      var quantos = Math.min(n, faixa.max) - faixa.min + 1;
      var preco = precoDaFaixa(faixa, f);
      partes.push({ faixa: faixa, estudantes: quantos, preco: preco, mensal: centavos(quantos * f * preco) });
    });
    return partes;
  }

  function simular(entrada) {
    var n = normalizar(entrada.estudantes, 1, 100000);
    var f = normalizar(entrada.frequencia, 1, 4);
    var professores = normalizar(entrada.professores, 0, 100000);
    var partes = dividir(n, f);
    var mensal = centavos(partes.reduce(function (soma, p) { return soma + p.mensal; }, 0));
    var simuladosMes = n * f;
    var precoMedio = centavos(mensal / simuladosMes);
    var totalPeriodo = centavos(mensal * PERIODO.meses);
    return {
      estudantes: n,
      frequencia: f,
      professores: professores,
      partes: partes,
      precoMedio: precoMedio,
      descontoFrequencia: PRECOS.descontoFrequencia[f] || 0,
      simuladosMes: simuladosMes,
      mensal: mensal,
      simuladosPeriodo: Math.round(simuladosMes * PERIODO.meses),
      totalPeriodo: totalPeriodo,
      porEstudantePeriodo: centavos(totalPeriodo / n),
      dicas: dicas(n, f),
    };
  }

  /** Mostra o próximo degrau de preço, para a escola ver o efeito de usar mais. */
  function dicas(n, f) {
    var lista = [];
    if (f < 4) {
      var semanal = dividir(n, 4).reduce(function (soma, p) { return soma + p.mensal; }, 0) / (n * 4);
      lista.push('Com 4 simulados por mês (semanal), cada simulado sai a ' + reais(semanal) + (n > 40 ? ', em média.' : '.'));
    }
    if (n <= 40) {
      lista.push('Do 41º ao 59º estudante, cada simulado sai a ' + reais(precoDaFaixa(PRECOS.faixas[1], f)) + '.');
    } else if (n < 100) {
      lista.push('Do 100º estudante em diante, cada simulado sai a ' + reais(precoDaFaixa(PRECOS.faixas[4], f)) + '.');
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
        precos: [1, 2, 3, 4].map(function (f) { return precoDaFaixa(faixa, f); }),
      };
    });
  }

  var api = { PRECOS: PRECOS, PERIODO: PERIODO, dividir: dividir, simular: simular, tabela: tabela, reais: reais };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.PrecosCordel = api;
})(typeof window !== 'undefined' ? window : this);
