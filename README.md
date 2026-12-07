# Agendador FCOSTA Sites

Guia simples do **Agendador FCOSTA**: site + app (painel) para **qualquer negócio**
(barbearia, salão, manicure, pet shop, clínica, oficina…).
Feito pela **FCOSTA Sistemas & Apps**. Criado em 01/12/2026.

> Aqui não tem senha mestre, código de ativação nem chave secreta. Isso fica só com o Sérgio.

---

## 1. O que é

É a versão para todos os negócios do sistema da R-17. Um só sistema serve vários clientes.
Cada cliente tem um **código curto** no link (ex.: `salao-bia`).

São três partes:

1. **Site do cliente:** mostra serviços, preços, fotos, vídeos, avisos, horário e endereço. Botão verde do WhatsApp para marcar horário.
2. **Painel (app do dono):** agendar, ver agendados, caixa, postar no site e ajustes.
3. **Loja:** vender produtos, fiado com cobrança no Pix e caixa da loja (separado).

Tudo é mudado pelo painel: nome, logo, ícone do app, cores, WhatsApp, endereço, horário, serviços, mensagens e Pix.

### Tipo de negócio (ramo)

Em **Ajustes > Nome e logo > Tipo de negócio** o dono escolhe o ramo. O site muda os textos, os diferenciais,
as fotos de exemplo (até ele postar as dele), as cores, o estilo das letras e a lista de serviços.
Ramos: designer de sobrancelhas e micropigmentação, dentista, médico/clínica, psicologia, fisioterapia/pilates,
estética e spa, salão de beleza, manicure, barbearia, pet shop, oficina, personal/aulas e outro.
Dentista, médico e psicólogo têm campo para o número do conselho (CRO, CRM, CRP). Dentista começa sem preços no site.

No gerador, o **Link de exemplo** tem a opção do tipo de negócio, para o cliente ver o site e o painel do ramo dele.

---

## 2. Links

| Para quê | Link |
|---|---|
| Site (página da FCOSTA) | https://fcosta-sistemas.github.io/agendador/ |
| Site de um cliente | https://fcosta-sistemas.github.io/agendador/?n=CODIGO |
| Painel do cliente | https://fcosta-sistemas.github.io/agendador/painel/?n=CODIGO |
| Instalador do banco | https://fcosta-sistemas.github.io/agendador/instalar.html |
| Arquivos no GitHub | https://github.com/fcosta-sistemas/agendador |
| Exemplo para mostrar (R-17) | https://serfico21-arch.github.io/central_fcosta/r17/ |

Troque `CODIGO` pelo código curto do cliente.

> **Atenção:** o `gerador.html` é só seu. Fica no PC, na pasta **GERADOR DO AGENDADOR**.
> Nunca coloque na internet e nunca mande para ninguém.

---

## 3. O painel (app do dono)

Na tela inicial:

- **📅 AGENDAR:** marca horário (nome, dia, hora e serviço). Pode mandar a confirmação no WhatsApp.
- **📋 AGENDADOS:** mostra os clientes marcados. Quando termina o serviço, marca como feito e o valor vai para o caixa.
- **💰 CAIXA:** quanto entrou e saiu (Hoje, Semana, Mês). Tem **➖ Lançar saída**.
- **🛒 LOJA:** vender, fiado, produtos e caixa da loja.
- **Postar no site:** 📢 Avisos, 📷 Fotos e 🎬 Vídeos. Aparecem no site na hora.
- **📤 Mandar o site para o cliente:** abre o WhatsApp com o link do site.
- **⏻ SAIR DO APP:** fecha o app.

Em **⚙️ Ajustes:**

- 🏷️ Nome e logo · 🎨 Cores
- 📝 Serviços e preços (tem listas prontas por tipo de negócio)
- 📞 WhatsApp e endereço · 🕘 Horário de funcionamento
- 💬 Mensagens do WhatsApp · 💠 Pix (para cobrar)
- ⭐ Meu plano (ver validade e pedir renovação)
- 🔑 Trocar senha · 📲 Instalar o painel no celular
- 💬 Falar com a FCOSTA · 🚪 Sair do painel (desconectar)

### Instalar o painel no celular

- **Android:** abrir o link do painel no Chrome, tocar nos 3 pontinhos ⋮ e em **Instalar app**.
- **iPhone:** abrir no **Safari**, tocar em **Compartilhar** e em **Adicionar à Tela de Início**.

O ícone do app usa a logo e as cores do cliente.

---

## 4. Instalar

### A) Só na primeira vez (já foi feito, não repetir)

1. Abrir o `instalar.html` e criar a **senha mestre** (anotar no papel).
2. Tocar em **Copiar comando**.
3. Supabase (projeto "variaveis") > **SQL Editor** > colar > **Run**.

O banco é o mesmo da R-17, mas as tabelas começam com `fs_`. **A R-17 não é mexida.**

### B) Cliente novo

1. Abrir o `gerador.html` e digitar a senha mestre.
2. **Cliente novo** > nome do negócio > código curto (sem acento, sem espaço, ex.: `salao-bia`).
3. Escolher o plano: Teste 7 dias, 3 meses, 1 ano ou Vitalício.
4. Colocar o WhatsApp do cliente > **Gerar código** > **Mandar no Zap**.
5. Anotar tudo na ficha do cliente (pasta **3-CLIENTES**, modelo na pasta **4-MODELOS**).

### C) O que o cliente faz

1. Abre o link do painel e toca em **Primeiro acesso**.
2. Digita o código e cria uma senha.
3. Em **Ajustes**, coloca nome, logo, cores, WhatsApp, endereço, horário, serviços e preços.

Dica: faça junto com o cliente, no celular dele. Leva uns 15 minutos.

### D) Renovar

1. `gerador.html` > **Meus clientes**.
2. Escolher +7 dias, +3 meses, +1 ano ou Vitalício.
3. Mandar o código novo no Zap e anotar a validade na ficha.

Quando vence, o painel trava e pede código de renovação. O site fica no ar mais 3 dias.

---

## 5. Vender

| Plano | Preço sugerido |
|---|---|
| Teste 7 dias | Grátis |
| 3 meses | R$ 147 |
| 1 ano | R$ 397 |
| Vitalício | R$ 997 |

Instalação junto com o cliente: grátis no plano de 1 ano e no Vitalício.

**Passo a passo:**

1. Mostrar o site da R-17 no celular.
2. Oferecer o teste grátis de 7 dias e instalar junto.
3. No 5º dia, perguntar se gostou.
4. Oferecer o plano de 1 ano (melhor custo).
5. Receber no Pix e mandar o código de renovação.

**Mensagem pronta para o Zap:**

> Olá! Aqui é o Sérgio, da FCOSTA Sistemas. Tenho um sistema para o seu negócio: site próprio, agenda de horários, caixa e app no celular. O cliente vê seus serviços e agenda pelo WhatsApp. Você pode testar 7 dias grátis, sem compromisso. Veja um exemplo: https://serfico21-arch.github.io/central_fcosta/r17/ Posso instalar para você?

**Mensagem para o fim do teste:**

> Olá! Seu teste do sistema termina em 2 dias. Para continuar, o plano de 1 ano sai por R$ 397 (dá menos de R$ 34 por mês). Posso mandar o Pix?

**Anunciar:** Mercado Livre (sem telefone ou link no anúncio), OLX, Instagram, Status e grupos de WhatsApp (1 vez por semana) e boca a boca. O guia completo está em **LINKS E GUIA DE VENDA - AGENDADOR**.

---

## 6. Arquivos

| Arquivo | Para quê |
|---|---|
| `index.html` | Site do cliente |
| `painel/index.html` | Painel do dono |
| `painel/loja.html` | Loja (vender, fiado, produtos, caixa da loja) |
| `pix.html` | Página do Pix copia e cola |
| `instalar.html` | Instalador do banco |
| `banco.sql` | Comando do banco |
| `sw.js` | Faz o app funcionar e se atualizar |
| `gerador.html` | **Só do Sérgio. Nunca publicar.** |

---

## 7. Lembretes

- Cliente novo = ficha nova na pasta 3-CLIENTES.
- Código e validade sempre na ficha.
- Nada é apagado: cancelar só marca.
- Nunca publique o `gerador.html` nem a senha mestre. O repositório é público.

---

**FCOSTA Sistemas & Apps**: Sérgio Costa, CRECI-SP 294791-F.
