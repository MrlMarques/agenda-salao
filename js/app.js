// WhatsApp do salão que recebe os agendamentos
const WHATSAPP_SALAO = '5512991421077';

// URL do Apps Script publicado como app da web (termina em /exec).
// Enquanto estiver vazia, o agendamento vai só pelo WhatsApp.
const URL_PLANILHA = 'https://script.google.com/macros/s/AKfycbymcIKlfVFh3QXhODTfsC8-32vLLFazk5nBiX199J2QAuEalG54kmw-k4GbKguvk_1e/exec';

const form = document.getElementById('form-agendamento');
const selectServico = document.getElementById('servico');
const resumo = document.getElementById('resumo');
const campoTelefone = document.getElementById('telefone');
const campoData = document.getElementById('data');
const campoHorario = document.getElementById('horario');
const avisoHorario = document.getElementById('aviso-horario');
const botaoEnviar = form.querySelector('button[type="submit"]');

// Máscara do telefone: (DD) 9XXXX-XXXX enquanto digita
campoTelefone.addEventListener('input', () => {
  let numeros = campoTelefone.value.replace(/\D/g, '').slice(0, 11);

  if (numeros.length > 6) {
    campoTelefone.value = `(${numeros.slice(0, 2)}) ${numeros.slice(2, 7)}-${numeros.slice(7)}`;
  } else if (numeros.length > 2) {
    campoTelefone.value = `(${numeros.slice(0, 2)}) ${numeros.slice(2)}`;
  } else if (numeros.length > 0) {
    campoTelefone.value = `(${numeros}`;
  } else {
    campoTelefone.value = '';
  }
});

function precoDoServico() {
  const opcao = selectServico.options[selectServico.selectedIndex];
  return opcao && opcao.dataset.preco ? Number(opcao.dataset.preco) : 0;
}

function formatarPreco(valor) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

selectServico.addEventListener('change', () => {
  resumo.textContent = `${selectServico.value} · ${formatarPreco(precoDoServico())}`;
  resumo.classList.remove('hidden');
});

// Marca como ocupados os horários já agendados para o serviço na data
async function atualizarHorariosOcupados() {
  [...campoHorario.options].forEach(opcao => {
    if (opcao.value) {
      opcao.disabled = false;
      opcao.textContent = opcao.value;
    }
  });
  avisoHorario.classList.add('hidden');

  if (!URL_PLANILHA || !campoData.value || !selectServico.value) return;

  try {
    const url = `${URL_PLANILHA}?data=${campoData.value}&servico=${encodeURIComponent(selectServico.value)}`;
    const resposta = await fetch(url);
    const dados = await resposta.json();
    const ocupados = dados.ocupados || [];

    [...campoHorario.options].forEach(opcao => {
      if (ocupados.includes(opcao.value)) {
        opcao.disabled = true;
        opcao.textContent = `${opcao.value} (ocupado)`;
        if (campoHorario.value === opcao.value) campoHorario.value = '';
      }
    });

    if (ocupados.length) {
      avisoHorario.textContent = 'Horários marcados como ocupado já têm agendamento para esse serviço.';
      avisoHorario.classList.remove('hidden');
    }
  } catch (erro) {
    console.log('Não consegui consultar os horários ocupados:', erro);
  }
}

campoData.addEventListener('change', atualizarHorariosOcupados);
selectServico.addEventListener('change', atualizarHorariosOcupados);

// Grava na planilha; devolve { ok } ou { ok: false, erro }
async function salvarNaPlanilha(agendamento) {
  const resposta = await fetch(URL_PLANILHA, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(agendamento)
  });
  return resposta.json();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const telefoneNumeros = campoTelefone.value.replace(/\D/g, '');
  if (telefoneNumeros.length < 10) {
    campoTelefone.setCustomValidity('Confira o telefone com DDD, por exemplo (12) 99999-9999.');
    campoTelefone.reportValidity();
    return;
  }
  campoTelefone.setCustomValidity('');

  const agendamento = {
    nome: document.getElementById('nome').value,
    telefone: campoTelefone.value,
    servico: selectServico.value,
    preco: precoDoServico(),
    data: document.getElementById('data').value,
    horario: document.getElementById('horario').value,
    pagamento: document.getElementById('pagamento').value
  };

  const dataBonita = agendamento.data.split('-').reverse().join('/');
  const mensagem = [
    'Olá, Espaço Luxo & Charme! Quero agendar um horário.',
    '',
    `Nome: ${agendamento.nome}`,
    `WhatsApp: ${agendamento.telefone}`,
    `Serviço: ${agendamento.servico} (${formatarPreco(agendamento.preco)})`,
    `Data: ${dataBonita} às ${agendamento.horario}`,
    `Pagamento: ${agendamento.pagamento}`
  ].join('\n');

  const linkWhatsApp = `https://wa.me/${WHATSAPP_SALAO}?text=${encodeURIComponent(mensagem)}`;

  if (URL_PLANILHA) {
    // Abre a aba já no clique pra o navegador não bloquear depois da espera
    const abaWhatsApp = window.open('', '_blank');
    botaoEnviar.disabled = true;
    botaoEnviar.textContent = 'VERIFICANDO HORÁRIO...';

    try {
      const resultado = await salvarNaPlanilha(agendamento);

      if (!resultado.ok) {
        if (abaWhatsApp) abaWhatsApp.close();
        avisoHorario.textContent = resultado.mensagem ||
          'Não foi possível agendar nesse horário. Escolha outro horário.';
        avisoHorario.classList.remove('hidden');
        atualizarHorariosOcupados();
        return;
      }

      if (abaWhatsApp) abaWhatsApp.location = linkWhatsApp;
      else window.open(linkWhatsApp, '_blank');
    } catch (erro) {
      // Sem conseguir falar com a planilha, não perde o agendamento: vai pelo WhatsApp
      console.log('Não consegui salvar na planilha:', erro);
      if (abaWhatsApp) abaWhatsApp.location = linkWhatsApp;
      else window.open(linkWhatsApp, '_blank');
    } finally {
      botaoEnviar.disabled = false;
      botaoEnviar.textContent = 'ENVIAR AGENDAMENTO PELO WHATSAPP';
    }
  } else {
    window.open(linkWhatsApp, '_blank');
  }

  form.reset();
  resumo.classList.add('hidden');
  avisoHorario.classList.add('hidden');
});

// Registro do Service Worker pro PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js')
      .then(reg => console.log('Service Worker tá on!', reg))
      .catch(err => console.log('Deu ruim no SW: ', err));
  });
}

// Cartões de serviço: seleciona no formulário e desce até ele
document.querySelectorAll('[data-servico]').forEach(cartao => {
  cartao.addEventListener('click', () => {
    selectServico.value = cartao.dataset.servico;
    selectServico.dispatchEvent(new Event('change'));
    document.getElementById('aba-novo').scrollIntoView({ behavior: 'smooth' });
  });
});
