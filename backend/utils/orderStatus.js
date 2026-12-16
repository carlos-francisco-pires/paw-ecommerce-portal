// Order status rules: the only place that says which status changes are allowed.
// Every route that changes the status of an order checks this map first.

// Allowed transitions: current status -> statuses it can move to
const TRANSICOES = {
  pendente: ["confirmada", "cancelada"],
  confirmada: ["em_preparacao", "cancelada"],
  em_preparacao: ["em_entrega"],
  em_entrega: ["entregue"],
  entregue: [],
  cancelada: [],
};

// Statuses that Store Staff and the Administrator may set with PATCH /api/orders/:id/estado.
// em_entrega is set by a courier and cancelada by the customer (it restores stock).
const ESTADOS_DEFINIDOS_PELA_LOJA = ["confirmada", "em_preparacao"];

// Delivery methods that take the order to the customer's address (seen by couriers).
// The other method, levantamento_loja, is collected at the store.
const METODOS_ENTREGA_DOMICILIO = ["estafeta", "transportadora"];

// Expects metodoEntrega to be populated
function eEntregaAoDomicilio(encomenda) {
  return METODOS_ENTREGA_DOMICILIO.includes(encomenda.metodoEntrega?.nome);
}

// Readable names for the error messages
const NOMES_ESTADOS = {
  pendente: "pendente",
  confirmada: "confirmada",
  em_preparacao: "em preparação",
  em_entrega: "em entrega",
  entregue: "entregue",
  cancelada: "cancelada",
};

function podeTransitar(estadoAtual, novoEstado) {
  return (TRANSICOES[estadoAtual] || []).includes(novoEstado);
}

// Returns an error message when the transition is not allowed, or null when it is
function validarTransicao(encomenda, novoEstado) {
  if (!podeTransitar(encomenda.estado, novoEstado)) {
    const de = NOMES_ESTADOS[encomenda.estado] || encomenda.estado;
    const para = NOMES_ESTADOS[novoEstado] || novoEstado;
    return `Não é possível passar uma encomenda ${de} para ${para}`;
  }
  if (novoEstado === "em_entrega" && !eEntregaAoDomicilio(encomenda)) {
    return "Só as encomendas com entrega ao domicílio podem ser entregues por um estafeta";
  }
  return null;
}

module.exports = {
  TRANSICOES,
  ESTADOS_DEFINIDOS_PELA_LOJA,
  METODOS_ENTREGA_DOMICILIO,
  eEntregaAoDomicilio,
  podeTransitar,
  validarTransicao,
};
