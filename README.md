# 💇‍♀️ Espaço Luxo & Charme — Sistema de Agendamento Online

> **Onde o luxo encontra sua essência**

Sistema completo de agendamento para salão de beleza, feito com dois PWAs (aplicativos web instaláveis) que se comunicam com uma planilha do Google como banco de dados — sem servidor próprio, sem custo de hospedagem e sem mensalidade de plataforma.

[![PWA da cliente](https://img.shields.io/badge/🌐_Agendar_online-acessar-c9a227?style=for-the-badge)](https://mrlmarques.github.io/agenda-salao/)
[![Painel das funcionárias](https://img.shields.io/badge/🔐_Painel_das_funcionárias-acessar-8a6d3b?style=for-the-badge)](https://mrlmarques.github.io/agenda-salao/painel/)

| | Link |
|---|---|
| **Página da cliente** (pública) | https://mrlmarques.github.io/agenda-salao/ |
| **Painel das funcionárias** (com senha) | https://mrlmarques.github.io/agenda-salao/painel/ |

---

## ✨ Visão geral

O sistema resolve o agendamento do salão de ponta a ponta:

1. A **cliente** acessa a página pelo celular (ou escaneando um QR code no balcão), escolhe o serviço, o dia e o horário, e confirma pelo **WhatsApp** — sem precisar esperar resposta.
2. O agendamento é **gravado automaticamente** numa planilha do Google, que funciona como banco de dados.
3. As **funcionárias** acessam um painel protegido por senha, veem os agendamentos de cada dia num calendário, confirmam, finalizam ou cancelam, e enviam **lembretes** para as clientes pelo WhatsApp com um toque.

Horários já ocupados para o mesmo serviço aparecem bloqueados para a cliente, evitando agendamento duplicado.

---

## 📱 PWA da cliente

Página pública, pensada primeiro para o celular e totalmente responsiva (funciona bem do smartphone ao desktop).

- **Animação de entrada** com o logotipo do salão
- **Identidade visual própria**: fundo branco texturizado, dourado, tipografia elegante (Cormorant Garamond + Montserrat) e ícones SVG desenhados para o projeto
- **Seções de apresentação**: abertura com chamada para agendar, vitrine de serviços e "como funciona" em 3 passos
- **Cartões de serviço** com preço — tocar num cartão já seleciona o serviço no formulário e desce até ele
- **Formulário de agendamento** com:
  - Nome e WhatsApp da cliente, com **máscara automática** de telefone `(DDD) 9XXXX-XXXX`
  - Serviço e valor
  - Data e horário, com **horários ocupados desabilitados** em tempo real
  - Forma de pagamento (Pix, cartão de crédito/débito, dinheiro)
  - Resumo do valor antes de enviar
- **Envio em duas etapas**: primeiro grava na planilha (se o horário tiver sido ocupado nesse meio-tempo, avisa e não envia); depois abre o **WhatsApp do salão** com a mensagem do agendamento já preenchida
- **Instalável** na tela inicial do celular como aplicativo (PWA com manifesto e service worker, funciona offline para a parte visual)

## 🔐 Painel das funcionárias

Área separada, com o mesmo visual do salão, acessível apenas por link próprio + **senha compartilhada** da equipe.

- Animação de entrada e **tela de senha** antes de mostrar qualquer agendamento
- **Resumo do dia selecionado**: total de agendamentos, pendentes, confirmados e concluídos
- **Calendário mensal** com pontinho dourado nos dias que têm agendamento
- **Lista do dia** puxada direto da planilha, com horário, cliente, serviço, valor, pagamento e status
- **Ações por agendamento**, gravadas de volta na planilha:
  - ✅ **Confirmar**
  - 🏁 **Finalizar** (status vira "Concluído")
  - ❌ **Cancelar** (libera o horário para novas clientes)
  - 🔔 **Enviar lembrete**: abre o WhatsApp da cliente com mensagem pronta citando nome, serviço, data e horário
  - 💬 **WhatsApp**: abre a conversa com a cliente
- Layout responsivo: calendário e lista lado a lado no desktop, empilhados no celular
- Também instalável como aplicativo separado na tela inicial

---

## 🏗️ Arquitetura e integração

Sem backend tradicional: o "servidor" é um **Google Apps Script** publicado como aplicativo web, que faz a ponte entre os PWAs e a **planilha do Google** (banco de dados).

```mermaid
flowchart LR
    C[📱 PWA da cliente] -->|consulta horários ocupados| A[⚙️ Google Apps Script]
    C -->|grava o agendamento| A
    C -->|mensagem pronta| W[💬 WhatsApp do salão]
    A <-->|lê e escreve linhas| P[(📊 Google Sheets<br/>banco de dados)]
    F[🔐 Painel das funcionárias] -->|lista o dia / resumo do mês| A
    F -->|confirma, finaliza, cancela| A
    F -->|lembrete| WC[💬 WhatsApp da cliente]
```

**Por que essa arquitetura?**

- **Custo zero**: GitHub Pages hospeda os PWAs; Google Sheets + Apps Script fazem o papel de banco e API, tudo em planos gratuitos
- **Fácil de operar**: a dona/equipe enxerga e edita os dados numa planilha familiar, sem painel administrativo complexo
- **Sem instalação para a cliente**: abre o link (ou QR code) e agenda; se quiser, instala como app
- **Atualização simples**: publicar uma nova versão é só dar merge na branch `main`

### Fluxo de um agendamento

1. Cliente escolhe serviço e data → o PWA pergunta ao Apps Script quais horários daquele serviço já estão ocupados e os desabilita na tela
2. Cliente envia → o PWA manda os dados ao Apps Script, que **confere conflito** (mesmo serviço + mesma data + mesmo horário, ignorando cancelados) usando trava de concorrência (`LockService`)
3. Sem conflito → grava a linha na planilha com status **Pendente** e o PWA abre o WhatsApp do salão com a mensagem preenchida
4. Com conflito → avisa a cliente para escolher outro horário, sem enviar nada
5. Se a planilha estiver inacessível no momento, o agendamento **ainda vai pelo WhatsApp** para não se perder

---

## 🗄️ Banco de dados (Google Sheets)

Planilha **"Espaço Luxo & Charme — Banco de Dados de Agendamentos"**, com duas abas:

### Aba `Agendamentos`

| Coluna | Descrição |
|---|---|
| ID | Identificador único gerado a cada agendamento |
| Criado em | Data e hora em que o pedido foi feito |
| Nome | Nome da cliente |
| Telefone | WhatsApp da cliente |
| Serviço | Serviço escolhido |
| Preço | Valor do serviço |
| Data | Dia do agendamento |
| Horário | Hora marcada |
| Pagamento | Forma de pagamento escolhida |
| Status | `Pendente`, `Confirmado`, `Concluído` ou `Cancelado` |

### Aba `Servicos`

| Coluna | Descrição |
|---|---|
| Serviço | Nome do serviço |
| Preço | Valor |
| Ativo | `Sim`/`Não` — controla o que aparece para a cliente |

A função `prepararPlanilha()` do Apps Script cria as abas, cabeçalhos formatados e a lista inicial de serviços automaticamente na primeira configuração.

### API do Apps Script (`apps-script/Codigo.gs`)

| Ação | Quem usa | O que faz |
|---|---|---|
| `GET ?data=aaaa-mm-dd&servico=Nome` | PWA da cliente | Retorna os horários ocupados daquele serviço no dia |
| `POST` (dados do formulário) | PWA da cliente | Valida, confere conflito e grava o agendamento |
| `GET ?acao=listar&data=aaaa-mm-dd&chave=…` | Painel | Lista os agendamentos do dia (exige senha) |
| `GET ?acao=resumo&mes=aaaa-mm&chave=…` | Painel | Contagem de agendamentos por dia do mês, para os pontinhos do calendário (exige senha) |
| `POST {acao: "atualizarStatus", …}` | Painel | Muda o status de um agendamento (exige senha) |
| `GET ?acao=diagnostico` | Manutenção | Mostra o que o script enxerga na planilha, sem dados pessoais |

---

## 🔒 Segurança

- O painel exige **senha**, guardada nas **Propriedades do Script** do Apps Script (`SENHA_PAINEL`) — nunca no código do site nem neste repositório, que é público
- Trocar a senha é só mudar a propriedade; se uma funcionária sair, basta rotacionar
- A página da cliente **não lista** agendamentos de ninguém: ela só consulta horários ocupados de um serviço, sem nomes ou telefones
- Dados pessoais das clientes ficam apenas na planilha da conta Google do salão

---

## 🛠️ Tecnologias

- **HTML, CSS e JavaScript** puros (sem framework), com Tailwind CSS via CDN para utilitários
- **PWA**: `manifest.json` + service worker com estratégia *network-first* (atualizações chegam rápido; cache serve de reserva offline)
- **Google Apps Script** como API e **Google Sheets** como banco de dados
- **WhatsApp** via links `wa.me` com mensagem pré-preenchida
- **GitHub Pages** para publicação automática a partir da branch `main`
- Ícones em **SVG próprio**, sem depender de fonte externa

## 📁 Estrutura do repositório

```
agenda-salao/
├── index.html            # Página da cliente (seções + formulário)
├── js/app.js             # Lógica do agendamento, máscara de telefone, WhatsApp
├── manifest.json         # Manifesto do PWA da cliente
├── sw.js                 # Service worker da cliente
├── icon.svg              # Ícone do aplicativo
├── painel/
│   ├── index.html        # Painel das funcionárias (senha, calendário, lista)
│   ├── js/app.js         # Lógica do painel, status e lembretes
│   ├── manifest.json     # Manifesto do PWA do painel
│   └── sw.js             # Service worker do painel
└── apps-script/
    └── Codigo.gs         # API que liga os PWAs à planilha
```

---

## 🚀 Como publicar uma atualização

1. Altere o código numa branch e abra um pull request para a `main`
2. Ao dar **merge**, o GitHub Pages republica os dois PWAs automaticamente nos mesmos links
3. Se mexer no `Codigo.gs`: cole o código novo no editor do Apps Script, salve e **republique como nova versão da implantação existente** (assim o endereço `/exec` continua o mesmo e os sites não precisam mudar)
4. Ao alterar arquivos do site, suba a versão do cache no `sw.js` (e o `?v=` do `app.js`) para os celulares pegarem a versão nova sem ficar presos na antiga

## 📲 Como a cliente instala

Abrir o link no celular → menu do navegador → **"Adicionar à tela inicial"**. O ícone do salão aparece como um aplicativo comum. O mesmo vale para o painel, no celular das funcionárias.

---

## 👤 Autor

Projeto desenvolvido por **Murilo Marques (MRL Marques)** para o **Espaço Luxo & Charme Store** — do layout à integração com planilha e WhatsApp, pensado para ser simples de usar no dia a dia do salão e fácil de manter.
