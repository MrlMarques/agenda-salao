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

form.addEventListener('submit', (e) => {
  e.preventDefault();

  const agendamento = {
    nome: document.getElementById('nome').value,
    horario: document.getElementById('horario').value,
    servico: document.getElementById('servico').value
  };

  let agendamentos = JSON.parse(localStorage.getItem('agenda-salao')) || [];
  agendamentos.push(agendamento);

  // Ordenar por horário pra ficar bonitinho
  agendamentos.sort((a, b) => a.horario.localeCompare(b.horario));

  localStorage.setItem('agenda-salao', JSON.stringify(agendamentos));

  form.reset();
  alert('Agendamento salvo com sucesso!');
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
          <p class="text-sm" style="color: #a98a5b;">${item.servico}</p>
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
    navigator.serviceWorker.register('/sw.js')
      .then(reg => console.log('Service Worker tá on!', reg))
      .catch(err => console.log('Deu ruim no SW: ', err));
  });
}
