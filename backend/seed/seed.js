// Demo data seed: `npm run seed` in backend/.
// Resets the catalogue, delivery methods, store settings and orders to a
// fixed sample set, so it can be run as many times as needed.
// It refuses to run with NODE_ENV=production.
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const Category = require("../models/Category");
const Product = require("../models/Product");
const DeliveryMethod = require("../models/DeliveryMethod");
const Store = require("../models/Store");
const Order = require("../models/Order");
const User = require("../models/User");

// Demo accounts listed in the README. These passwords are for demo data only.
const CONTAS_DEMO = [
  { role: "cliente", nome: "Cliente Demo", email: "cliente@example.com", password: "demo1234" },
  { role: "loja", nome: "Loja Demo", email: "loja@example.com", password: "demo1234" },
  { role: "estafeta", nome: "Estafeta Demo", email: "estafeta@example.com", password: "demo1234" },
  { role: "admin", nome: "Admin Demo", email: "admin@example.com", password: "demo1234" },
];

const PASTA_IMAGENS = path.join(__dirname, "images");
const PASTA_UPLOADS = path.join(__dirname, "..", "uploads");

const LOJA = {
  nome: "TechESTG",
  imagem: "store-logo.png",
  horarioFuncionamento: "Seg-Sex 9h-19h, Sáb 10h-13h",
};

const CATEGORIAS = ["Portáteis", "Componentes", "Periféricos", "Monitores"];

const METODOS_ENTREGA = [
  { nome: "levantamento_loja", custo: 0, ativo: true },
  { nome: "estafeta", custo: 4.99, ativo: true },
  { nome: "transportadora", custo: 6.99, ativo: true },
];

// Products with "especificacoes" show the "Ficha técnica" table on their page;
// the headset and the webcam have none, so the table stays hidden there.
const PRODUTOS = [
  {
    ean: "5600000000011",
    imagem: "laptop-ultrabook.png",
    nome: "Portátil UltraBook 14",
    descricao: "Portátil leve de 14 polegadas, ideal para estudar e trabalhar em qualquer lugar.",
    categoria: "Portáteis",
    preco: 899.99,
    stock: 8,
    configuravel: true,
    opcoesConfiguracao: [
      { nome: "Memória RAM", valores: [{ nome: "16 GB", precoExtra: 0 }, { nome: "32 GB", precoExtra: 120 }] },
      { nome: "Armazenamento", valores: [{ nome: "512 GB SSD", precoExtra: 0 }, { nome: "1 TB SSD", precoExtra: 90 }] },
    ],
    especificacoes: [
      { nome: "Processador", valor: "8 núcleos, até 4,5 GHz" },
      { nome: "Memória RAM", valor: "16 GB DDR5 (até 32 GB)" },
      { nome: "Armazenamento", valor: "SSD NVMe 512 GB (até 1 TB)" },
      { nome: "Ecrã", valor: '14", 2240 × 1400, IPS, 300 nits' },
      { nome: "Gráfica", valor: "Integrada" },
      { nome: "Ligações", valor: "2 × USB-C, 2 × USB-A, HDMI 1.4, leitor de cartões" },
      { nome: "Bateria", valor: "57 Wh, até 10 horas" },
      { nome: "Peso", valor: "1,46 kg" },
      { nome: "Teclado", valor: "Português, retroiluminado" },
    ],
  },
  {
    ean: "5600000000028",
    imagem: "laptop-gaming.png",
    nome: "Portátil Gaming 16",
    descricao: "Portátil de 16 polegadas com ecrã de 165 Hz e placa gráfica dedicada.",
    categoria: "Portáteis",
    preco: 1499.0,
    stock: 4,
    configuravel: true,
    opcoesConfiguracao: [
      { nome: "Placa gráfica", valores: [{ nome: "RTX 4060", precoExtra: 0 }, { nome: "RTX 4070", precoExtra: 250 }] },
    ],
    especificacoes: [
      { nome: "Processador", valor: "14 núcleos, até 5,0 GHz" },
      { nome: "Memória RAM", valor: "32 GB DDR5" },
      { nome: "Armazenamento", valor: "SSD NVMe 1 TB" },
      { nome: "Ecrã", valor: '16", 2560 × 1600, 165 Hz' },
      { nome: "Gráfica", valor: "RTX 4060 8 GB (ou RTX 4070)" },
      { nome: "Ligações", valor: "USB-C com Thunderbolt 4, 3 × USB-A, HDMI 2.1, RJ45" },
      { nome: "Bateria", valor: "90 Wh" },
      { nome: "Peso", valor: "2,4 kg" },
    ],
  },
  {
    ean: "5600000000035",
    imagem: "laptop-office.png",
    nome: "Portátil Escritório 15",
    descricao: "Portátil de 15,6 polegadas fiável para tarefas de escritório.",
    categoria: "Portáteis",
    preco: 549.9,
    stock: 0,
    especificacoes: [
      { nome: "Processador", valor: "6 núcleos, até 4,4 GHz" },
      { nome: "Memória RAM", valor: "8 GB DDR4" },
      { nome: "Armazenamento", valor: "SSD 256 GB" },
      { nome: "Ecrã", valor: '15,6", 1920 × 1080, IPS' },
      { nome: "Peso", valor: "1,7 kg" },
    ],
  },
  {
    ean: "5600000000042",
    imagem: "cpu.png",
    nome: "Processador 8 Núcleos",
    descricao: "Processador de 8 núcleos e 16 threads para jogos e criação de conteúdos.",
    categoria: "Componentes",
    preco: 289.9,
    stock: 15,
    especificacoes: [
      { nome: "Núcleos / threads", valor: "8 / 16" },
      { nome: "Frequência", valor: "3,8 GHz (até 5,1 GHz)" },
      { nome: "Socket", valor: "AM5" },
      { nome: "TDP", valor: "65 W" },
    ],
  },
  {
    ean: "5600000000059",
    imagem: "gpu.png",
    nome: "Placa Gráfica 8 GB",
    descricao: "Placa gráfica com 8 GB de memória, dupla ventoinha e suporte para ray tracing.",
    categoria: "Componentes",
    preco: 329.0,
    stock: 6,
    especificacoes: [
      { nome: "Memória", valor: "8 GB GDDR6" },
      { nome: "Saídas", valor: "3 × DisplayPort 1.4, 1 × HDMI 2.1" },
      { nome: "Consumo", valor: "160 W" },
      { nome: "Comprimento", valor: "240 mm" },
    ],
  },
  {
    ean: "5600000000066",
    imagem: "ssd.png",
    nome: "SSD NVMe",
    descricao: "Disco SSD NVMe M.2 com leituras até 7000 MB/s.",
    categoria: "Componentes",
    preco: 79.9,
    stock: 25,
    configuravel: true,
    opcoesConfiguracao: [
      { nome: "Capacidade", valores: [{ nome: "1 TB", precoExtra: 0 }, { nome: "2 TB", precoExtra: 70 }] },
    ],
    especificacoes: [
      { nome: "Formato", valor: "M.2 2280" },
      { nome: "Interface", valor: "PCIe 4.0 x4 NVMe" },
      { nome: "Leitura sequencial", valor: "até 7000 MB/s" },
      { nome: "Escrita sequencial", valor: "até 6000 MB/s" },
    ],
  },
  {
    ean: "5600000000073",
    imagem: "ram.png",
    nome: "Memória RAM DDR5 32 GB",
    descricao: "Kit de memória DDR5 de 32 GB (2x16 GB) a 6000 MHz.",
    categoria: "Componentes",
    preco: 119.9,
    stock: 0,
    especificacoes: [
      { nome: "Capacidade", valor: "32 GB (2 × 16 GB)" },
      { nome: "Tipo", valor: "DDR5" },
      { nome: "Frequência", valor: "6000 MHz" },
      { nome: "Latência", valor: "CL30" },
    ],
  },
  {
    ean: "5600000000080",
    imagem: "keyboard.png",
    nome: "Teclado Mecânico",
    descricao: "Teclado mecânico com retroiluminação RGB e layout PT.",
    categoria: "Periféricos",
    preco: 89.9,
    stock: 20,
    configuravel: true,
    opcoesConfiguracao: [
      { nome: "Switches", valores: [{ nome: "Red (lineares)", precoExtra: 0 }, { nome: "Brown (táteis)", precoExtra: 5 }] },
    ],
    especificacoes: [
      { nome: "Layout", valor: "Português (PT)" },
      { nome: "Switches", valor: "Red (lineares) ou Brown (táteis)" },
      { nome: "Iluminação", valor: "RGB por tecla" },
      { nome: "Ligação", valor: "USB-C, cabo amovível" },
    ],
  },
  {
    ean: "5600000000097",
    imagem: "mouse.png",
    nome: "Rato Sem Fios",
    descricao: "Rato ergonómico sem fios com sensor de 26 000 DPI.",
    categoria: "Periféricos",
    preco: 49.9,
    stock: 30,
    especificacoes: [
      { nome: "Sensor", valor: "Ótico, até 26 000 DPI" },
      { nome: "Ligação", valor: "Sem fios 2,4 GHz e Bluetooth" },
      { nome: "Bateria", valor: "até 70 horas" },
      { nome: "Peso", valor: "63 g" },
    ],
  },
  {
    ean: "5600000000103",
    imagem: "headset.png",
    nome: "Headset Gaming",
    descricao: "Headset com som surround 7.1 e microfone com cancelamento de ruído.",
    categoria: "Periféricos",
    preco: 69.9,
    stock: 12,
  },
  {
    ean: "5600000000110",
    imagem: "webcam.png",
    nome: "Webcam Full HD",
    descricao: "Webcam 1080p a 60 fps com microfone duplo, ideal para aulas e reuniões.",
    categoria: "Periféricos",
    preco: 59.9,
    stock: 0,
  },
  {
    ean: "5600000000127",
    imagem: "monitor-27.png",
    nome: "Monitor 27 QHD",
    descricao: "Monitor IPS de 27 polegadas com resolução 2560x1440 e 144 Hz.",
    categoria: "Monitores",
    preco: 279.9,
    stock: 10,
    especificacoes: [
      { nome: "Tamanho", valor: '27"' },
      { nome: "Resolução", valor: "2560 × 1440 (QHD)" },
      { nome: "Painel", valor: "IPS, 144 Hz, 1 ms" },
      { nome: "Ligações", valor: "2 × HDMI 2.0, 1 × DisplayPort 1.4" },
    ],
  },
  {
    ean: "5600000000134",
    imagem: "monitor-ultrawide.png",
    nome: "Monitor Ultrawide 34",
    descricao: "Monitor curvo ultrawide de 34 polegadas para produtividade e jogos.",
    categoria: "Monitores",
    preco: 449.0,
    stock: 3,
    especificacoes: [
      { nome: "Tamanho", valor: '34", curvo 1500R' },
      { nome: "Resolução", valor: "3440 × 1440" },
      { nome: "Painel", valor: "VA, 100 Hz" },
      { nome: "Ligações", valor: "2 × HDMI 2.0, 1 × DisplayPort 1.4, USB-C 65 W" },
    ],
  },
];

// Copies a seed image into uploads/ and returns the URL stored in the database.
// The fixed "seed-" name means a second run overwrites the same file.
function copiarImagem(ficheiro) {
  const destino = `seed-${ficheiro}`;
  fs.copyFileSync(path.join(PASTA_IMAGENS, ficheiro), path.join(PASTA_UPLOADS, destino));
  return `/uploads/${destino}`;
}

async function limpar() {
  // Orders reference products, so they are reset together with the catalogue
  await Promise.all([
    Order.deleteMany({}),
    Product.deleteMany({}),
    Category.deleteMany({}),
    DeliveryMethod.deleteMany({}),
    Store.deleteMany({}),
  ]);
}

async function criarCatalogo() {
  const categorias = await Category.insertMany(CATEGORIAS.map((nome) => ({ nome })));
  const idPorNome = Object.fromEntries(categorias.map((c) => [c.nome, c._id]));

  const produtos = await Product.insertMany(
    PRODUTOS.map(({ imagem, ...p }) => ({
      ...p,
      categoria: idPorNome[p.categoria],
      imagemDestaque: copiarImagem(imagem),
    }))
  );

  return { categorias, produtos };
}

async function criarContasDemo() {
  // Only the demo accounts are replaced; other accounts are kept
  await User.deleteMany({ email: { $in: CONTAS_DEMO.map((c) => c.email) } });

  const contas = await Promise.all(
    CONTAS_DEMO.map(async ({ password, ...conta }) => ({
      ...conta,
      password: await bcrypt.hash(password, 10),
      morada: "Rua do Demo, 100, 4200-000 Porto",
      telefone: "910000000",
      // The demo courier is ready to take deliveries straight away
      aprovado: true,
    }))
  );

  return User.insertMany(contas);
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    console.error("O seed não corre com NODE_ENV=production. Nada foi alterado.");
    process.exit(1);
  }

  if (!process.env.MONGO_URI) {
    console.error("Falta a variável MONGO_URI (copia .env.example para .env).");
    process.exit(1);
  }

  fs.mkdirSync(PASTA_UPLOADS, { recursive: true });
  await mongoose.connect(process.env.MONGO_URI);
  console.log(`Ligado a ${mongoose.connection.name}. A carregar os dados de demonstração...`);

  await limpar();
  const { categorias, produtos } = await criarCatalogo();
  const metodos = await DeliveryMethod.insertMany(METODOS_ENTREGA);
  const { imagem, ...loja } = LOJA;
  await Store.create({ ...loja, logotipo: copiarImagem(imagem) });
  await criarContasDemo();

  const semStock = produtos.filter((p) => p.stock === 0).length;
  const configuraveis = produtos.filter((p) => p.configuravel).length;
  const comFicha = produtos.filter((p) => p.especificacoes.length > 0).length;

  console.log("\nDados de demonstração carregados:");
  console.log(`  Categorias:         ${categorias.length}`);
  console.log(`  Produtos:           ${produtos.length} (${configuraveis} configuráveis, ${semStock} sem stock, ${comFicha} com ficha técnica)`);
  console.log(`  Métodos de entrega: ${metodos.length}`);
  console.log(`  Loja:               ${LOJA.nome}`);
  console.log("\nContas de demonstração (só para dados de demo):");
  for (const c of CONTAS_DEMO) {
    console.log(`  ${c.role.padEnd(9)} ${c.email.padEnd(22)} ${c.password}`);
  }
}

main()
  .catch((err) => {
    console.error("Erro ao carregar os dados de demonstração:", err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
