/**
 * Espaço Luxo & Charme — ponte entre o PWA e a planilha (banco de dados)
 *
 * Como publicar:
 * 1. Abra a planilha "Espaço Luxo & Charme — Banco de Dados de Agendamentos"
 * 2. Extensões > Apps Script, apague o conteúdo e cole este código
 * 3. Implantar > Nova implantação > App da web
 *    - Executar como: Eu
 *    - Quem pode acessar: Qualquer pessoa
 * 4. Copie a URL gerada (.../exec) e cole em URL_PLANILHA no js/app.js do PWA
 *
 * Regra de conflito: o mesmo serviço não pode ser agendado duas vezes
 * na mesma data e horário (agendamentos cancelados não bloqueiam).
 */

const ABA = 'Agendamentos';

function planilha() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ABA);
}

function respostaJson(objeto) {
  return ContentService
    .createTextOutput(JSON.stringify(objeto))
    .setMimeType(ContentService.MimeType.JSON);
}

// Normaliza data para "aaaa-mm-dd" e horário para "hh:mm",
// venham eles como texto ou como célula de data/hora da planilha.
function normalizarData(valor) {
  if (valor instanceof Date) {
    return Utilities.formatDate(valor, 'America/Sao_Paulo', 'yyyy-MM-dd');
  }
  const texto = String(valor).trim();
  // Aceita também dd/mm/aaaa e dd-mm-aaaa, caso a data seja digitada na mão
  const brasileira = texto.match(/^(\d{2})[/-](\d{2})[/-](\d{4})/);
  if (brasileira) return `${brasileira[3]}-${brasileira[2]}-${brasileira[1]}`;
  return texto.slice(0, 10);
}

function normalizarHorario(valor) {
  if (valor instanceof Date) {
    return Utilities.formatDate(valor, 'America/Sao_Paulo', 'HH:mm');
  }
  const partes = String(valor).trim().match(/^(\d{1,2}):(\d{2})/);
  if (partes) return `${partes[1].padStart(2, '0')}:${partes[2]}`;
  return String(valor).slice(0, 5);
}

function lerAgendamentos() {
  const valores = planilha().getDataRange().getValues();
  return valores.slice(1).map(linha => ({
    id: linha[0],
    criadoEm: linha[1],
    nome: linha[2],
    telefone: linha[3],
    servico: linha[4],
    preco: linha[5],
    data: normalizarData(linha[6]),
    horario: normalizarHorario(linha[7]),
    pagamento: linha[8],
    status: linha[9]
  }));
}

function horarioOcupado(servico, data, horario) {
  return lerAgendamentos().some(a =>
    a.servico === servico &&
    a.data === data &&
    a.horario === horario &&
    a.status !== 'Cancelado'
  );
}

// Senha do painel das funcionárias: fica nas propriedades do script,
// nunca no código. Para configurar: Configurações do projeto (engrenagem)
// > Propriedades do script > Adicionar: SENHA_PAINEL = a senha escolhida.
function senhaDoPainelConfere(chave) {
  const senha = PropertiesService.getScriptProperties().getProperty('SENHA_PAINEL');
  if (!senha) return 'nao_configurada';
  return chave === senha ? 'ok' : 'incorreta';
}

// GET ?data=aaaa-mm-dd&servico=Nome -> horários ocupados daquele serviço no dia
// GET ?acao=listar&data=aaaa-mm-dd&chave=SENHA -> agendamentos do dia (painel)
// GET ?acao=resumo&mes=aaaa-mm&chave=SENHA -> quantidade por dia no mês (painel)
function doGet(e) {
  const acao = e.parameter.acao;

  // Diagnóstico sem dados pessoais: quantos agendamentos o script enxerga
  // e como ele está lendo data, horário, serviço e status de cada um.
  if (acao === 'diagnostico') {
    const arquivo = SpreadsheetApp.getActiveSpreadsheet();
    return respostaJson({
      ok: true,
      planilha: arquivo.getName(),
      fusoPlanilha: arquivo.getSpreadsheetTimeZone(),
      aba: planilha().getName(),
      total: lerAgendamentos().length,
      registros: lerAgendamentos().map(a => ({
        data: a.data, horario: a.horario, servico: a.servico, status: a.status
      }))
    });
  }

  if (acao === 'listar' || acao === 'resumo') {
    const conferencia = senhaDoPainelConfere(e.parameter.chave);
    if (conferencia === 'nao_configurada') {
      return respostaJson({ ok: false, erro: 'senha_nao_configurada' });
    }
    if (conferencia !== 'ok') {
      return respostaJson({ ok: false, erro: 'senha_incorreta' });
    }

    if (acao === 'listar') {
      const agendamentos = lerAgendamentos()
        .filter(a => a.data === e.parameter.data)
        .sort((a, b) => a.horario.localeCompare(b.horario));
      return respostaJson({ ok: true, data: e.parameter.data, agendamentos: agendamentos });
    }

    const dias = {};
    lerAgendamentos()
      .filter(a => a.data.slice(0, 7) === e.parameter.mes && a.status !== 'Cancelado')
      .forEach(a => { dias[a.data] = (dias[a.data] || 0) + 1; });
    return respostaJson({ ok: true, mes: e.parameter.mes, dias: dias });
  }

  const data = e.parameter.data;
  const servico = e.parameter.servico;

  if (!data || !servico) {
    return respostaJson({ ok: true, servico: 'agenda-salao' });
  }

  const ocupados = lerAgendamentos()
    .filter(a => a.servico === servico && a.data === data && a.status !== 'Cancelado')
    .map(a => a.horario);

  return respostaJson({ ok: true, data: data, servico: servico, ocupados: ocupados });
}

// POST com JSON do agendamento -> grava, se não houver conflito
function doPost(e) {
  const trava = LockService.getScriptLock();
  trava.waitLock(10000);

  try {
    const dados = JSON.parse(e.postData.contents);

    // Painel das funcionárias: confirmar, finalizar ou cancelar um agendamento
    if (dados.acao === 'atualizarStatus') {
      const conferencia = senhaDoPainelConfere(dados.chave);
      if (conferencia === 'nao_configurada') {
        return respostaJson({ ok: false, erro: 'senha_nao_configurada' });
      }
      if (conferencia !== 'ok') {
        return respostaJson({ ok: false, erro: 'senha_incorreta' });
      }
      const permitidos = ['Pendente', 'Confirmado', 'Cancelado', 'Concluído'];
      if (!permitidos.includes(dados.status)) {
        return respostaJson({ ok: false, erro: 'status_invalido' });
      }
      const valores = planilha().getDataRange().getValues();
      for (let i = 1; i < valores.length; i++) {
        if (String(valores[i][0]) === String(dados.id)) {
          planilha().getRange(i + 1, 10).setValue(dados.status);
          return respostaJson({ ok: true, id: dados.id, status: dados.status });
        }
      }
      return respostaJson({ ok: false, erro: 'agendamento_nao_encontrado' });
    }

    const obrigatorios = ['nome', 'telefone', 'servico', 'data', 'horario', 'pagamento'];
    for (const campo of obrigatorios) {
      if (!dados[campo]) {
        return respostaJson({ ok: false, erro: 'campo_faltando', campo: campo });
      }
    }

    if (horarioOcupado(dados.servico, dados.data, dados.horario)) {
      return respostaJson({
        ok: false,
        erro: 'horario_ocupado',
        mensagem: 'Esse serviço já está agendado nesse dia e horário. Escolha outro horário.'
      });
    }

    planilha().appendRow([
      Utilities.getUuid(),
      new Date(),
      dados.nome,
      dados.telefone,
      dados.servico,
      dados.preco || '',
      dados.data,
      dados.horario,
      dados.pagamento,
      'Pendente'
    ]);

    return respostaJson({ ok: true });
  } finally {
    trava.releaseLock();
  }
}

// Rode esta função uma vez (▶ Executar) se quiser que o script
// crie e formate as abas sozinho. Na planilha que já criamos,
// ela já está pronta e esta função não é necessária.
function prepararPlanilha() {
  const arquivo = SpreadsheetApp.getActiveSpreadsheet();

  let agendamentos = arquivo.getSheetByName('Agendamentos');
  if (!agendamentos) agendamentos = arquivo.insertSheet('Agendamentos');

  const cabecalho = ['ID', 'Criado em', 'Nome', 'Telefone', 'Serviço',
                     'Preço', 'Data', 'Horário', 'Pagamento', 'Status'];
  agendamentos.getRange(1, 1, 1, cabecalho.length).setValues([cabecalho]);
  agendamentos.getRange(1, 1, 1, cabecalho.length)
    .setBackground('#c9a227')
    .setFontColor('#ffffff')
    .setFontWeight('bold')
    .setHorizontalAlignment('center');
  agendamentos.setFrozenRows(1);

  let servicos = arquivo.getSheetByName('Servicos');
  if (!servicos) servicos = arquivo.insertSheet('Servicos');

  if (servicos.getLastRow() === 0) {
    servicos.getRange(1, 1, 11, 3).setValues([
      ['Serviço', 'Preço', 'Ativo'],
      ['Corte feminino', 80, 'Sim'],
      ['Escova', 60, 'Sim'],
      ['Coloração', 180, 'Sim'],
      ['Luzes / Mechas', 250, 'Sim'],
      ['Hidratação', 90, 'Sim'],
      ['Manicure', 45, 'Sim'],
      ['Pedicure', 50, 'Sim'],
      ['Design de sobrancelha', 40, 'Sim'],
      ['Maquiagem', 120, 'Sim'],
      ['Penteado', 100, 'Sim']
    ]);
    servicos.getRange(1, 1, 1, 3)
      .setBackground('#c9a227')
      .setFontColor('#ffffff')
      .setFontWeight('bold')
      .setHorizontalAlignment('center');
    servicos.setFrozenRows(1);
  }
}
