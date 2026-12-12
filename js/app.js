// WhatsApp do salão que recebe os agendamentos
const WHATSAPP_SALAO = '5512991421077';

const form = document.getElementById('form-agendamento');
const selectServico = document.getElementById('servico');
const resumo = document.getElementById('resumo');
const campoTelefone = document.getElementById('telefone');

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

form.addEventListener('submit', (e) => {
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

  window.open(`https://wa.me/${WHATSAPP_SALAO}?text=${encodeURIComponent(mensagem)}`, '_blank');

  form.reset();
  resumo.classList.add('hidden');
});

// Registro do Service Worker pro PWA
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js')
      .then(reg => console.log('Service Worker tá on!', reg))
      .catch(err => console.log('Deu ruim no SW: ', err));
  });
}
