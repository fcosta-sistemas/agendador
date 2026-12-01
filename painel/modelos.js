/* Listas prontas de serviços (o dono escolhe e depois muda o que quiser) */
const MODELOS = {
  "Barbearia": [["Cabelo","Corte simples","Máquina e tesoura",35,30],["Cabelo","Corte degradê","Low, mid ou high fade",45,45],["Cabelo","Corte infantil","Até 12 anos",30,30],
    ["Barba","Barba tradicional","Navalha e toalha quente",30,30],["Barba","Aparar barba","Máquina e alinhamento",20,20],["Combos","Corte + barba","O combo completo",70,60],
    ["Outros","Sobrancelha","Na navalha",15,15],["Outros","Pigmentação","Barba ou cabelo",40,30]],
  "Salão de beleza": [["Cabelo","Corte feminino","Lavagem e finalização",60,60],["Cabelo","Escova","Lisa ou modelada",50,45],["Cabelo","Hidratação","Tratamento completo",60,45],
    ["Química","Coloração","Retoque de raiz ou completa",90,90],["Química","Mechas / luzes","Inclui tonalização",250,180],["Química","Progressiva","Alisamento",200,150],
    ["Outros","Design de sobrancelha","Com pinça",30,30],["Outros","Penteado","Para festas",120,60]],
  "Manicure e pedicure": [["Unhas","Mão","Cutilagem e esmalte",30,40],["Unhas","Pé","Cutilagem e esmalte",35,45],["Unhas","Pé e mão","Completo",60,80],
    ["Unhas","Esmaltação em gel","Dura até 3 semanas",70,60],["Unhas","Alongamento em gel","Fibra ou molde",150,120],["Unhas","Manutenção","Alongamento",90,90],["Outros","Spa dos pés","Esfoliação e hidratação",50,40]],
  "Estética e beleza": [["Rosto","Limpeza de pele","Completa",120,60],["Rosto","Design de sobrancelha","Com henna",45,40],["Rosto","Cílios fio a fio","Extensão",150,120],
    ["Corpo","Drenagem linfática","Sessão",100,60],["Corpo","Massagem relaxante","Sessão",110,60],["Depilação","Depilação pernas","Com cera",60,40],["Depilação","Depilação axila","Com cera",25,15]],
  "Pet shop": [["Banho","Banho porte pequeno","Até 10 kg",50,60],["Banho","Banho porte médio","10 a 25 kg",70,75],["Banho","Banho porte grande","Acima de 25 kg",90,90],
    ["Tosa","Tosa higiênica","Patas, barriga e rosto",40,30],["Tosa","Tosa completa","Com banho",110,120],["Outros","Corte de unhas","",20,15],["Outros","Hidratação dos pelos","",35,20]],
  "Consultório / clínica": [["Consultas","Consulta","Primeira consulta",200,60],["Consultas","Retorno","Até 30 dias",0,30],["Sessões","Sessão","Atendimento",150,50],["Outros","Avaliação","",100,40]],
  "Oficina / serviços": [["Serviços","Orçamento","Sem compromisso",0,30],["Serviços","Revisão","Completa",150,120],["Serviços","Troca de óleo","Com filtro",120,40],["Serviços","Visita técnica","No local",80,60]],
  "Aulas / personal": [["Aulas","Aula avulsa","1 hora",80,60],["Aulas","Pacote 4 aulas","1 por semana",280,60],["Aulas","Aula experimental","Primeira aula",0,60]]
};
function listaModelo(nome){ return (MODELOS[nome] || []).map(([cat,nome,desc,preco,min]) => ({cat, nome, desc, preco, min, ativo: true})); }

const MSG_PADRAO = {
  msg_confirma: "Olá, {nome}! ✅ Seu horário está confirmado.\n📅 {dia}\n⏰ {hora}\n📝 {servico}\n📍 {endereco}\n\nSe precisar remarcar, é só chamar.\n— {assinatura}",
  msg_lembrete: "Olá, {nome}! ⏰ Passando para lembrar do seu horário {dia} às {hora} ({servico}).\nChegue uns minutinhos antes, combinado? Se atrasar, pode perder a vez.\nAté já!\n— {assinatura}",
  msg_site: "Olá! Vim pelo site e quero agendar um horário.",
  msg_convite: "Olá! 😊 Conheça o nosso site: serviços, preços, fotos e endereço.\nPara agendar é só tocar no botão do WhatsApp.\n👉 {link}\n\nDica: dá para instalar o app no celular, é só tocar em \"Instalar o app\".\n— {assinatura}"
};
const HORARIO_PADRAO = {intervalo: 30, dias: {
  0:{aberto:false,abre:"09:00",fecha:"13:00"}, 1:{aberto:true,abre:"09:00",fecha:"19:00"}, 2:{aberto:true,abre:"09:00",fecha:"19:00"},
  3:{aberto:true,abre:"09:00",fecha:"19:00"}, 4:{aberto:true,abre:"09:00",fecha:"19:00"}, 5:{aberto:true,abre:"09:00",fecha:"19:00"},
  6:{aberto:true,abre:"08:00",fecha:"17:00"}}};

/* listas dos ramos (ramos.js) entram também como listas prontas */
if(typeof RAMOS !== "undefined") Object.values(RAMOS).forEach(r => { if(r.servicos.length && !MODELOS[r.nome]) MODELOS[r.nome] = r.servicos; });
