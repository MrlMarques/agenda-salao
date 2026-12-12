// Controle de Abas
function mudarAba(aba) {
  document.getElementById('aba-visao').classList.add('escondido');
  document.getElementById('aba-novo').classList.add('escondido');
  document.getElementById('btn-visao').classList.remove('aba-ativa');
  document.getElementById('btn-novo').classList.remove('aba-ativa');

  if (aba === 'visao') {
    document.getElementById('aba-visao').classList.remove('escondido');
    document.getElementById('btn-visao').classList.add('aba-ativa');
    carregarAgendamentos();
  } else {
    document.getElementById('aba-novo').classList.remove('escondido');
    document.getElementById('btn-novo').classList.add('aba-ativa');
  }
}

// Lógica de Salvar e Listar
const form = document.getElementById('form-agendamento');
const lista = document.getElementById('lista-agendamentos');

// WhatsApp do salão que recebe os agendamentos
const WHATSAPP_SALAO = '5512991421077';

const selectServico = document.getElementById('servico');
const resumo = document.getElementById('resumo');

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

form.addEventListener('submit', (e) => {
  e.preventDefault();

  const agendamento = {
    nome: document.getElementById('nome').value,
    telefone: document.getElementById('telefone').value,
    servico: selectServico.value,
    preco: precoDoServico(),
    data: document.getElementById('data').value,
    horario: document.getElementById('horario').value,
    pagamento: document.getElementById('pagamento').value
  };

  // Salva também no aparelho, pra aba Visão Geral
  let agendamentos = JSON.parse(localStorage.getItem('agenda-salao')) || [];
  agendamentos.push(agendamento);
  agendamentos.sort((a, b) => (a.data + a.horario).localeCompare(b.data + b.horario));
  localStorage.setItem('agenda-salao', JSON.stringify(agendamentos));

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

  window.open(`https://wa.me/${WHATSAPP_SALAO}?text=${encodeURIComponent(mensagem)}`, '_blank');

  form.reset();
  resumo.classList.add('hidden');
  mudarAba('visao');
});

function carregarAgendamentos() {
  const agendamentos = JSON.parse(localStorage.getItem('agenda-salao')) || [];
  lista.innerHTML = '';

  if (agendamentos.length === 0) {
    lista.innerHTML = '<p class="text-center mt-10" style="color: #a98a5b;">Nenhum cliente agendado pra hoje.</p>';
    return;
  }

  agendamentos.forEach((item) => {
    lista.innerHTML += `
      <div class="bg-white/85 backdrop-blur p-4 border border-amber-100 border-l-4 rounded-2xl flex justify-between items-center shadow-lg shadow-amber-100" style="border-left-color: #d4af37;">
        <div>
          <h3 class="font-bold text-lg" style="color: #4a3421;">${item.nome}</h3>
          <p class="text-sm" style="color: #a98a5b;">${item.servico}${item.preco ? ' · ' + formatarPreco(item.preco) : ''}</p>
        </div>
        <div class="font-bold text-xl" style="color: #b8860b;">
          ${item.horario}
        </div>
      </div>
    `;
  });
}

// Iniciar carregando a lista
carregarAgendamentos();

// Registro do Service Worker pro PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js')
      .then(reg => console.log('Service Worker tá on!', reg))
      .catch(err => console.log('Deu ruim no SW: ', err));
  });
}
