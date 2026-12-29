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
 *   1º ao 40º          5,60    5,40    5,30    5,20
 *   41º ao 59º         5,40    5,20    5,10    5,00
 *   60º ao 79º         5,20    5,00    4,90    4,80
 *   80º ao 99º         5,00    4,80    4,70    4,60
 *   100º em diante     4,80    4,60    4,50    4,40  (piso)
 *
 * Decisão de 29/12/2026: a compra em grupo fica de 10% a 30% abaixo do menor
 * preço de quem compra online (pacote de 8, R$ 49,90, R$ 6,24 por simulado).
 * A mesma tabela está na aba Preços da Arara-ENEM-calculadora-2027.xlsx.
 */
(function (raiz) {
  'use strict';

  var PRECOS = {
    faixas: [
      { min: 1, max: 40, preco: 5.60, nome: '1º ao 40º estudante' },
      { min: 41, max: 59, preco: 5.40, nome: '41º ao 59º estudante' },
      { min: 60, max: 79, preco: 5.20, nome: '60º ao 79º estudante' },
      { min: 80, max: 99, preco: 5.00, nome: '80º ao 99º estudante' },
      { min: 100, max: Infinity, preco: 4.80, nome: '100º estudante em diante' },
    ],
    // Desconto por simulado, conforme os simulados por estudante no mês.
    descontoFrequencia: { 1: 0, 2: 0.20, 3: 0.30, 4: 0.40 },
    nomesFrequencia: { 1: '1 por mês', 2: '2 por mês (quinzenal)', 3: '3 por mês', 4: '4 por mês (semanal)' },
    piso: 4.40,
    // Loja online (conta individual), por simulado: avulso e no pacote de 8 (R$ 49,90).
    online: { avulso: 9.90, pacote: 49.90 / 8 },
    // Pacote Segurança de Dados (em preparação): acréscimo por simulado, que cai
    // conforme os simulados por estudante no mês.
    seguranca: { 1: 1.50, 2: 1.30, 3: 1.10, 4: 0.90 },
  };

  // Datas que abrem na página. Quem simula pode trocar as duas.
  var PERIODO = { inicio: '2027-03-01', fim: '2027-11-07', maximoDeMeses: 12 };

  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  /** 'AAAA-MM-DD' em { a, m, d }, ou null se a data não existe. */
  function lerData(texto) {
    var p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(texto || ''));
    if (!p) return null;
    var a = Number(p[1]), m = Number(p[2]), d = Number(p[3]);
    if (a < 2000 || m < 1 || m > 12 || d < 1 || d > diasDoMes(a, m)) return null;
    return { a: a, m: m, d: d };
  }

  function diasDoMes(a, m) { return new Date(Date.UTC(a, m, 0)).getUTCDate(); }

  function porExtenso(data) { return (data.d === 1 ? '1º' : data.d) + ' de ' + MESES[data.m - 1]; }

  /**
   * Os meses do período, com os simulados de cada estudante em cada um.
   * Mês incompleto conta na proporção dos dias, arredondada para cima: de 1º a
   * 7 de novembro, cabe 1 simulado em qualquer ritmo. Devolve null se as datas
   * não valem (fim antes do início, ou mais de 12 meses do calendário).
   */
  function calendario(inicio, fim, frequencia) {
    var i = lerData(inicio), f = lerData(fim);
    if (!i || !f) return null;
    var primeiro = i.a * 12 + i.m - 1, ultimo = f.a * 12 + f.m - 1;
    if (ultimo < primeiro || (ultimo === primeiro && f.d < i.d) || ultimo - primeiro >= PERIODO.maximoDeMeses) return null;
    var lista = [];
    for (var k = primeiro; k <= ultimo; k++) {
      var a = Math.floor(k / 12), m = k % 12 + 1, total = diasDoMes(a, m);
      var dias = (k === ultimo ? f.d : total) - (k === primeiro ? i.d : 1) + 1;
      lista.push({ ano: a, mes: m, nome: MESES[m - 1], dias: dias, inteiro: dias === total, simulados: Math.ceil(Math.round(frequencia * dias / total * 1e6) / 1e6) });
    }
    return {
      meses: lista,
      simulados: lista.reduce(function (s, x) { return s + x.simulados; }, 0),
      texto: 'de ' + porExtenso(i) + (i.a === f.a ? '' : ' de ' + i.a) + ' a ' + porExtenso(f) + ' de ' + f.a,
    };
  }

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

  /** Acréscimo do pacote Segurança de Dados nesta frequência, ou zero sem o pacote. */
  function adicional(frequencia, comSeguranca) {
    return comSeguranca ? PRECOS.seguranca[frequencia] : 0;
  }

  /** Como os estudantes se dividem nas faixas: [{ faixa, estudantes, preco, mensal }]. */
  function dividir(estudantes, frequencia, comSeguranca) {
    var n = normalizar(estudantes, 1, 100000);
    var f = normalizar(frequencia, 1, 4);
    var partes = [];
    PRECOS.faixas.forEach(function (faixa) {
      if (n < faixa.min) return;
      var quantos = Math.min(n, faixa.max) - faixa.min + 1;
      var preco = centavos(precoDaFaixa(faixa, f) + adicional(f, comSeguranca));
      partes.push({ faixa: faixa, estudantes: quantos, preco: preco, mensal: centavos(quantos * f * preco) });
    });
    return partes;
  }

  function simular(entrada) {
    var n = normalizar(entrada.estudantes, 1, 100000);
    var f = normalizar(entrada.frequencia, 1, 4);
    var professores = normalizar(entrada.professores, 0, 100000);
    var comSeguranca = Boolean(entrada.seguranca);
    var partes = dividir(n, f, comSeguranca);
    var mensal = centavos(partes.reduce(function (soma, p) { return soma + p.mensal; }, 0));
    var simuladosMes = n * f;
    var precoMedio = centavos(mensal / simuladosMes);
    var periodo = calendario(entrada.inicio || PERIODO.inicio, entrada.fim || PERIODO.fim, f);
    // Uma rodada é um simulado de cada estudante.
    var rodada = centavos(partes.reduce(function (soma, p) { return soma + p.estudantes * p.preco; }, 0));
    var totalPeriodo = periodo ? centavos(rodada * periodo.simulados) : null;
    if (periodo) periodo.meses.forEach(function (x) { x.valor = centavos(rodada * x.simulados); });
    return {
      estudantes: n,
      frequencia: f,
      professores: professores,
      partes: partes,
      precoMedio: precoMedio,
      descontoFrequencia: PRECOS.descontoFrequencia[f] || 0,
      simuladosMes: simuladosMes,
      mensal: mensal,
      seguranca: comSeguranca,
      adicional: adicional(f, comSeguranca),
      periodo: periodo,
      simuladosPeriodo: periodo ? n * periodo.simulados : null,
      totalPeriodo: totalPeriodo,
      porEstudantePeriodo: periodo ? centavos(totalPeriodo / n) : null,
      dicas: dicas(n, f, comSeguranca),
    };
  }

  /** Mostra o próximo degrau de preço, para a escola ver o efeito de usar mais. */
  function dicas(n, f, comSeguranca) {
    var lista = [];
    if (f < 4) {
      var semanal = dividir(n, 4, comSeguranca).reduce(function (soma, p) { return soma + p.mensal; }, 0) / (n * 4);
      lista.push('Com 4 simulados por mês (semanal), cada simulado sai a ' + reais(semanal) + (n > 40 ? ', em média.' : '.'));
    }
    if (n <= 40) {
      lista.push('Do 41º ao 59º estudante, cada simulado sai a ' + reais(precoDaFaixa(PRECOS.faixas[1], f) + adicional(f, comSeguranca)) + '.');
    } else if (n < 100) {
      lista.push('Do 100º estudante em diante, cada simulado sai a ' + reais(precoDaFaixa(PRECOS.faixas[4], f) + adicional(f, comSeguranca)) + '.');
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

  var api = { PRECOS: PRECOS, PERIODO: PERIODO, calendario: calendario, dividir: dividir, simular: simular, tabela: tabela, reais: reais };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.PrecosCordel = api;
})(typeof window !== 'undefined' ? window : this);
