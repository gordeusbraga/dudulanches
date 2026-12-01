import type { Mesa, Produto } from '../types';

/**
 * Dados gravados no Firestore uma única vez, quando o administrador configura o sistema
 * (primeiro acesso). Depois disso tudo é cadastrado e alterado pelas telas do app.
 */

export const CATEGORIAS = ['Lanches', 'Bebidas', 'Açaí', 'Porções'];

type ProdutoInicial = Omit<Produto, 'id'>;

export const produtosIniciais: ProdutoInicial[] = [
  { nome: 'X-Burguer', preco: 25, categoria: 'Lanches', setor: 'cozinha', descricao: 'Pão brioche, hambúrguer 150g, queijo, alface e tomate', ativo: true, foto: null },
  { nome: 'X-Bacon', preco: 30, categoria: 'Lanches', setor: 'cozinha', descricao: 'Pão brioche, hambúrguer 150g, queijo e bacon crocante', ativo: true, foto: null },
  { nome: 'X-Tudo', preco: 34, categoria: 'Lanches', setor: 'cozinha', descricao: 'Hambúrguer, ovo, bacon, presunto, queijo e salada', ativo: true, foto: null },
  { nome: 'X-Salada', preco: 27, categoria: 'Lanches', setor: 'cozinha', descricao: 'Hambúrguer, queijo, alface, tomate e milho', ativo: true, foto: null },
  { nome: 'Batata Frita M', preco: 22, categoria: 'Porções', setor: 'cozinha', descricao: 'Porção média de batata frita', ativo: true, foto: null },
  { nome: 'Batata Frita G', preco: 30, categoria: 'Porções', setor: 'cozinha', descricao: 'Porção grande de batata frita', ativo: true, foto: null },
  { nome: 'Frango a Passarinho', preco: 38, categoria: 'Porções', setor: 'cozinha', descricao: 'Porção de frango frito com alho', ativo: true, foto: null },
  { nome: 'Coca-Cola Lata', preco: 8, categoria: 'Bebidas', setor: 'salao', descricao: 'Lata 350ml', ativo: true, foto: null },
  { nome: 'Guaraná Lata', preco: 8, categoria: 'Bebidas', setor: 'salao', descricao: 'Lata 350ml', ativo: true, foto: null },
  { nome: 'Água sem gás', preco: 5, categoria: 'Bebidas', setor: 'salao', descricao: 'Garrafa 500ml', ativo: true, foto: null },
  { nome: 'Suco de Laranja', preco: 12, categoria: 'Bebidas', setor: 'salao', descricao: 'Copo 400ml natural', ativo: true, foto: null },
  { nome: 'Açaí 300ml', preco: 16, categoria: 'Açaí', setor: 'salao', descricao: 'Açaí batido com 2 acompanhamentos', ativo: true, foto: null },
  { nome: 'Açaí 500ml', preco: 22, categoria: 'Açaí', setor: 'salao', descricao: 'Açaí batido com 3 acompanhamentos', ativo: true, foto: null },
  { nome: 'Açaí 700ml', preco: 28, categoria: 'Açaí', setor: 'salao', descricao: 'Açaí batido com 4 acompanhamentos', ativo: true, foto: null },
  { nome: 'Milkshake 400ml', preco: 18, categoria: 'Açaí', setor: 'salao', descricao: 'Milkshake de morango, chocolate ou baunilha', ativo: true, foto: null }
];

/** Mesas iniciais, todas livres. O administrador pode editar, excluir e criar outras. */
export const mesasIniciais: Omit<Mesa, 'id'>[] = Array.from({ length: 8 }, (_, i) => ({
  numero: i + 1,
  local: i < 6 ? 'Salão principal' : 'Área externa',
  lugares: i % 3 === 0 ? 4 : i % 3 === 1 ? 2 : 6
}));

/**
 * Uma única mesa já começa ocupada, com uma comanda e um pedido, para o sistema
 * ter algo nas filas da cozinha e do salão logo no primeiro uso.
 */
export const pedidoDeExemplo = {
  mesaNumero: 1,
  itens: [
    { produto: 'X-Burguer', quantidade: 2, observacao: '' },
    { produto: 'Batata Frita M', quantidade: 1, observacao: '' },
    { produto: 'Coca-Cola Lata', quantidade: 2, observacao: '' }
  ]
};
