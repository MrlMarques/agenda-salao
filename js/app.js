// Controle de Abas
function mudarAba(aba) {
  document.getElementById('aba-visao').classList.add('escondido');
  document.getElementById('aba-novo').classList.add('escondido');
  document.getElementById('btn-visao').classList.remove('aba-ativa');
  document.getElementById('btn-visao').classList.add('text-gray-400');
  document.getElementById('btn-novo').classList.remove('aba-ativa');
  document.getElementById('btn-novo').classList.add('text-gray-400');

  if (aba === 'visao') {
    document.getElementById('aba-visao').classList.remove('escondido');
    document.getElementById('btn-visao').classList.add('aba-ativa');
    document.getElementById('btn-visao').classList.remove('text-gray-400');
    carregarAgendamentos();
  } else {
    document.getElementById('aba-novo').classList.remove('escondido');
    document.getElementById('btn-novo').classList.add('aba-ativa');
    document.getElementById('btn-novo').classList.remove('text-gray-400');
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
  alert('Agendamento salvo no esquema!');
  mudarAba('visao');
});

function carregarAgendamentos() {
  const agendamentos = JSON.parse(localStorage.getItem('agenda-salao')) || [];
  lista.innerHTML = '';
  
  if (agendamentos.length === 0) {
    lista.innerHTML = '<p class="text-gray-500 text-center mt-10">Nenhum cliente agendado pra hoje.</p>';
    return;
  }

  agendamentos.forEach((item, index) => {
    lista.innerHTML += `
      <div class="bg-gray-800 p-4 border-l-4 border-yellow-500 rounded flex justify-between items-center shadow-lg">
        <div>
          <h3 class="font-bold text-lg text-white">${item.nome}</h3>
          <p class="text-gray-400 text-sm">${item.servico}</p>
        </div>
        <div class="text-yellow-500 font-bold text-xl">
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