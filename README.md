# FCOSTA Sites

Site + agenda + caixa + loja para **qualquer negócio** (barbearia, salão, manicure, pet shop, clínica, oficina…).
Feito pela **FCOSTA Sistemas & Apps**. Tudo é mudado pelo painel: nome, logo, ícone do app, cores, WhatsApp, endereço, horário, serviços, mensagens e Pix.

## Páginas

| Página | Para quê |
|---|---|
| `index.html?n=CODIGO` | Site do cliente (sem `?n=` mostra a página da FCOSTA) |
| `painel/?n=CODIGO` | Painel do dono (agendar, agendados, caixa, postar, ajustes) |
| `painel/loja.html` | Loja separada (vender, fiado, produtos, caixa da loja) |
| `pix.html` | Página de Pix copia e cola (vai no link da cobrança) |
| `instalar.html` | Instalador do banco (Copiar comando > colar no Supabase > Run) |
| `gerador.html` | Só do Sérgio: gera códigos de ativação e renova clientes |
| `banco.sql` | Comando do banco (o instalador usa ele) |

## Primeira vez (só uma vez)

1. Abra `instalar.html`, crie a **senha mestre**, toque em **Copiar comando**.
2. Cole no SQL Editor do Supabase e toque em **Run**.
3. Abra `gerador.html` e entre com a senha mestre.

O banco é o mesmo Supabase da R-17, mas as tabelas começam com `fs_`. A R-17 não é mexida.

## Cliente novo

1. `gerador.html` > **Cliente novo** > nome do negócio > plano (Teste 7 dias, 3 meses, 1 ano ou Vitalício) > **Gerar código**.
2. Toque em **Mandar no Zap**. O cliente recebe o link do painel e o código.
3. O cliente abre o painel, toca em **Primeiro acesso**, digita o código e cria a senha.

Quando o plano vence, o painel pede um código de renovação (o site fica no ar mais 3 dias).
Para renovar: `gerador.html` > **Meus clientes** > +7 dias / +3 meses / +1 ano / Vitalício.

> Nunca escreva a senha mestre nem códigos aqui. O repositório é público.
