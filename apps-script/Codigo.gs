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
  return String(valor).slice(0, 10);
}

function normalizarHorario(valor) {
  if (valor instanceof Date) {
    return Utilities.formatDate(valor, 'America/Sao_Paulo', 'HH:mm');
  }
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

// GET ?data=aaaa-mm-dd&servico=Nome -> horários ocupados daquele serviço no dia
function doGet(e) {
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
