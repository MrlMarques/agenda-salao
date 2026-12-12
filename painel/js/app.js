// Painel das funcionárias — lê os agendamentos da planilha via Apps Script
const URL_PLANILHA = 'https://script.google.com/macros/s/AKfycbymcIKlfVFh3QXhODTfsC8-32vLLFazk5nBiX199J2QAuEalG54kmw-k4GbKguvk_1e/exec';

const telaSenha = document.getElementById('tela-senha');
const painel = document.getElementById('painel');
const formSenha = document.getElementById('form-senha');
const campoSenha = document.getElementById('senha');
const erroSenha = document.getElementById('erro-senha');
const calendario = document.getElementById('calendario');
const tituloMes = document.getElementById('titulo-mes');
const tituloDia = document.getElementById('titulo-dia');
const estadoLista = document.getElementById('estado-lista');
const lista = document.getElementById('lista-agendamentos');

let senha = sessionStorage.getItem('senha-painel') || '';
let diaSelecionado = hojeISO();
let mesVisivel = diaSelecionado.slice(0, 7); // aaaa-mm
let contagemDoMes = {};

function hojeISO() {
  const agora = new Date();
  return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;
}

function formatarPreco(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

async function chamarPlanilha(parametros) {
  const url = `${URL_PLANILHA}?${new URLSearchParams({ ...parametros, chave: senha })}`;
  const resposta = await fetch(url);
  return resposta.json();
}

async function entrar() {
  const dados = await chamarPlanilha({ acao: 'listar', data: diaSelecionado });
  if (!dados.ok) throw new Error(dados.erro || 'sem_acesso');
  sessionStorage.setItem('senha-painel', senha);
  telaSenha.classList.add('escondido');
  painel.classList.remove('escondido');
  mostrarAgendamentos(dados.agendamentos || []);
  atualizarCalendario();
}

formSenha.addEventListener('submit', async (e) => {
  e.preventDefault();
  senha = campoSenha.value.trim();
  erroSenha.classList.add('hidden');
  try {
    await entrar();
  } catch (erro) {
    erroSenha.textContent = erro.message === 'senha_nao_configurada'
      ? 'A senha do painel ainda não foi configurada no Apps Script.'
      : 'Senha incorreta. Tente de novo.';
    erroSenha.classList.remove('hidden');
  }
});

document.getElementById('botao-sair').addEventListener('click', () => {
  sessionStorage.removeItem('senha-painel');
  location.reload();
});

async function atualizarCalendario() {
  desenharCalendario();
  try {
    const dados = await chamarPlanilha({ acao: 'resumo', mes: mesVisivel });
    contagemDoMes = dados.dias || {};
    desenharCalendario();
  } catch (erro) {
    console.log('Não consegui carregar o resumo do mês:', erro);
  }
}

function desenharCalendario() {
  const [ano, mes] = mesVisivel.split('-').map(Number);
  tituloMes.textContent = new Date(ano, mes - 1, 1)
    .toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  const primeiroDia = new Date(ano, mes - 1, 1);
  const inicio = new Date(ano, mes - 1, 1 - primeiroDia.getDay());
  const hoje = hojeISO();

  calendario.innerHTML = '';
  for (let i = 0; i < 42; i++) {
    const data = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i);
    const iso = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
    const botao = document.createElement('button');
    botao.className = 'dia-calendario';
    if (data.getMonth() !== mes - 1) botao.classList.add('fora-do-mes');
    if (iso === hoje) botao.classList.add('hoje');
    if (iso === diaSelecionado) botao.classList.add('selecionado');
    botao.innerHTML = `<span>${data.getDate()}</span>` +
      (contagemDoMes[iso] ? '<span class="ponto"></span>' : '<span class="ponto" style="visibility:hidden"></span>');
    botao.addEventListener('click', () => selecionarDia(iso));
    calendario.appendChild(botao);
  }
}

async function selecionarDia(iso) {
  diaSelecionado = iso;
  mesVisivel = iso.slice(0, 7);
  desenharCalendario();
  estadoLista.textContent = 'Carregando…';
  estadoLista.classList.remove('hidden');
  lista.innerHTML = '';
  try {
    const dados = await chamarPlanilha({ acao: 'listar', data: diaSelecionado });
    mostrarAgendamentos(dados.agendamentos || []);
    atualizarCalendario();
  } catch (erro) {
    estadoLista.textContent = 'Não consegui carregar os agendamentos. Confira a internet e tente de novo.';
  }
}

function mostrarAgendamentos(agendamentos) {
  renderizarResumo(agendamentos);
  const [ano, mes, dia] = diaSelecionado.split('-').map(Number);
  tituloDia.textContent = new Date(ano, mes - 1, dia)
    .toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

  lista.innerHTML = '';
  if (!agendamentos.length) {
    estadoLista.textContent = 'Nenhum agendamento neste dia.';
    estadoLista.classList.remove('hidden');
    return;
  }
  estadoLista.classList.add('hidden');

  agendamentos.forEach(a => {
    const telefoneNumeros = String(a.telefone).replace(/\D/g, '');
    const cartao = document.createElement('article');
    cartao.className = 'bg-white/80 backdrop-blur border border-amber-100 shadow-lg shadow-amber-100 rounded-3xl p-4 flex gap-4';
    cartao.innerHTML = `
      <div class="text-center shrink-0">
        <p class="fonte-titulo text-2xl font-semibold" style="color: var(--dourado);">${a.horario}</p>
        <p class="text-xs font-semibold px-2 py-0.5 rounded-full ${a.status === 'Cancelado' ? 'bg-red-100 text-red-700' : a.status === 'Confirmado' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}">${a.status || 'Pendente'}</p>
      </div>
      <div class="flex-1 min-w-0">
        <h3 class="font-semibold">${a.nome}</h3>
        <p class="text-sm flex items-center gap-1.5" style="color: #a98a5b;"><svg class="icone-pequeno" aria-hidden="true"><use href="#icone-tesoura"></use></svg>${a.servico} · ${formatarPreco(a.preco)}</p>
        <p class="text-sm flex items-center gap-1.5" style="color: #a98a5b;"><svg class="icone-pequeno" aria-hidden="true"><use href="#icone-cartao"></use></svg>Pagamento: ${a.pagamento}</p>
        <div class="flex flex-wrap gap-2 mt-3">
          <a href="${linkLembrete(a)}" target="_blank" rel="noopener" class="botao-com-icone text-sm font-semibold px-4 py-1.5 rounded-full border border-amber-300 bg-amber-50" style="color: #8a6d3b;"><svg class="icone-pequeno" aria-hidden="true"><use href="#icone-sino"></use></svg>Enviar lembrete</a>
          <a class="botao-com-icone text-sm font-semibold text-white px-4 py-1.5 rounded-full" style="background: linear-gradient(135deg, #25d366, #128c7e);"
             href="https://wa.me/55${telefoneNumeros}" target="_blank" rel="noopener"><svg class="icone-pequeno" aria-hidden="true"><use href="#icone-whatsapp"></use></svg>WhatsApp ${a.telefone}</a>
          ${a.status === 'Pendente' ? `<button data-acao-status="Confirmado" class="botao-com-icone text-sm font-semibold px-4 py-1.5 rounded-full border border-green-300 bg-green-50 text-green-700"><svg class="icone-pequeno" aria-hidden="true"><use href="#icone-check"></use></svg>Confirmar</button>` : ''}
          ${a.status !== 'Concluído' && a.status !== 'Cancelado' ? `<button data-acao-status="Concluído" class="botao-com-icone text-sm font-semibold text-white px-4 py-1.5 rounded-full" style="background: linear-gradient(135deg, #e5c15c, #c9a227);"><svg class="icone-pequeno" aria-hidden="true"><use href="#icone-check"></use></svg>Finalizar</button>` : ''}
          ${a.status !== 'Cancelado' && a.status !== 'Concluído' ? `<button data-acao-status="Cancelado" class="botao-com-icone text-sm font-semibold px-4 py-1.5 rounded-full border border-red-200 bg-red-50 text-red-700"><svg class="icone-pequeno" aria-hidden="true"><use href="#icone-x"></use></svg>Cancelar</button>` : ''}
        </div>
      </div>`;
    cartao.querySelectorAll('[data-acao-status]').forEach(botao => {
      botao.addEventListener('click', () => atualizarStatus(a, botao.dataset.acaoStatus, botao));
    });
    lista.appendChild(cartao);
  });
}

async function atualizarStatus(agendamento, novoStatus, botao) {
  const rotulos = { 'Confirmado': 'confirmar', 'Concluído': 'finalizar', 'Cancelado': 'cancelar' };
  if (!confirm(`Quer ${rotulos[novoStatus]} o agendamento de ${agendamento.nome} às ${agendamento.horario}?`)) return;

  botao.disabled = true;
  botao.textContent = 'Salvando…';
  try {
    const resposta = await fetch(URL_PLANILHA, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ acao: 'atualizarStatus', chave: senha, id: agendamento.id, status: novoStatus })
    });
    const dados = await resposta.json();
    if (!dados.ok) throw new Error(dados.erro || 'erro');
    selecionarDia(diaSelecionado);
  } catch (erro) {
    alert('Não consegui atualizar o status. Confira a internet e tente de novo.');
    botao.disabled = false;
  }
}

function mudarMes(passos) {
  const [ano, mes] = mesVisivel.split('-').map(Number);
  const data = new Date(ano, mes - 1 + passos, 1);
  mesVisivel = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}`;
  contagemDoMes = {};
  atualizarCalendario();
}

document.getElementById('mes-anterior').addEventListener('click', () => mudarMes(-1));
document.getElementById('mes-seguinte').addEventListener('click', () => mudarMes(1));
document.getElementById('botao-hoje').addEventListener('click', () => selecionarDia(hojeISO()));
document.getElementById('botao-atualizar').addEventListener('click', () => selecionarDia(diaSelecionado));

// Se já entrou nesta sessão, abre direto
if (senha) {
  entrar().catch(() => {
    sessionStorage.removeItem('senha-painel');
    senha = '';
  });
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(err => console.log('Deu ruim no SW: ', err));
  });
}

setTimeout(() => {
  const telaEntrada = document.getElementById('tela-entrada');
  if (telaEntrada) telaEntrada.remove();
}, 3000);

function renderizarResumo(agendamentos) {
  const contar = status => agendamentos.filter(a => a.status === status).length;
  document.getElementById('resumo-total').textContent = agendamentos.filter(a => a.status !== 'Cancelado').length;
  document.getElementById('resumo-pendentes').textContent = contar('Pendente');
  document.getElementById('resumo-confirmados').textContent = contar('Confirmado');
  document.getElementById('resumo-concluidos').textContent = contar('Concluído');
}

function linkLembrete(a) {
  const [ano, mes, dia] = diaSelecionado.split('-');
  const mensagem = `Olá, ${a.nome}! ✨ Aqui é do Espaço Luxo & Charme. Passando para lembrar do seu agendamento de ${a.servico} no dia ${dia}/${mes}/${ano} às ${a.horario}. Qualquer imprevisto, é só nos avisar por aqui. Te esperamos! 💛`;
  return `https://wa.me/55${a.telefone.replace(/\D/g, '')}?text=${encodeURIComponent(mensagem)}`;
}
