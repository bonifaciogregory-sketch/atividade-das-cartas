const ATRIBUTOS = [
    { id: "chute", nome: "Chute" },
    { id: "drible", nome: "Drible" },
    { id: "defesa", nome: "Defesa" }
];
const CHAVE_PLACAR = "placarRpg";

let cartas = [];
let placar = carregarPlacar();
let indiceSelecionado = null;

const elCartas = document.getElementById("cartas");
const elResultados = document.getElementById("resultados");
const elCarregamento = document.getElementById("carregamento");
const elInstrucao = document.getElementById("instrucao");
const elPontosJogador = document.getElementById("pontosJogador");
const elPontosComputador = document.getElementById("pontosComputador");

async function carregarCartas() {
    try {
        const resposta = await fetch("./cartas.json");
        if (!resposta.ok) {
            throw new Error(`Não foi possível carregar as cartas (HTTP ${resposta.status}).`);
        }

        const dados = await resposta.json();
        if (!Array.isArray(dados) || dados.length < 2 || !dados.every(cartaValida)) {
            throw new Error("O arquivo de cartas precisa ter ao menos duas cartas com todos os atributos.");
        }

        cartas = dados;
        mostrarCartas();
        elInstrucao.textContent = "Escolha uma carta para começar.";
    } catch (erro) {
        console.error("Erro ao carregar as cartas:", erro);
        elCartas.textContent = "Não foi possível carregar cartas.json. Abra o projeto por um servidor local (por exemplo, a extensão Live Server do VS Code), não diretamente pelo arquivo index.html.";
        elInstrucao.textContent = "Verifique também se cartas.json está na mesma pasta que index.html.";
    } finally {
        elCarregamento.hidden = true;
    }
}

function cartaValida(carta) {
    return carta && typeof carta.nome === "string" &&
        ATRIBUTOS.every(({ id }) => Number.isFinite(carta[id]));
}

function mostrarCartas() {
    elCartas.replaceChildren();

    cartas.forEach((carta, indice) => {
        const elemento = document.createElement("article");
        elemento.className = `carta ${classeRaridade(carta.raridade)}`;
        if (indice === indiceSelecionado) {
            elemento.classList.add("selecionada");
        }

        const titulo = document.createElement("h2");
        titulo.textContent = carta.nome;
        elemento.appendChild(titulo);

        const imagem = document.createElement("img");
        imagem.src = carta.imagem;
        imagem.alt = carta.nome;
        imagem.onerror = () => {
            imagem.removeAttribute("src");
            imagem.alt = "Imagem não encontrada";
            imagem.classList.add("imagem-indisponivel");
        };
        elemento.appendChild(imagem);

        const descricao = document.createElement("p");
        descricao.className = "descricao";
        descricao.textContent = carta.descricao;
        elemento.appendChild(descricao);

        const raridade = document.createElement("p");
        raridade.className = "raridade";
        raridade.textContent = carta.raridade || "Comum";
        elemento.appendChild(raridade);

        const selecionar = document.createElement("button");
        selecionar.type = "button";
        selecionar.className = "selecionar-carta";
        selecionar.textContent = indice === indiceSelecionado ? "Carta selecionada" : "Escolher carta";
        selecionar.setAttribute("aria-pressed", String(indice === indiceSelecionado));
        selecionar.addEventListener("click", () => selecionarCarta(indice));
        elemento.appendChild(selecionar);

        if (indice === indiceSelecionado) {
            const opcoes = document.createElement("div");
            opcoes.className = "atributos";
            const instrucao = document.createElement("p");
            instrucao.textContent = "Escolha um atributo:";
            opcoes.appendChild(instrucao);

            ATRIBUTOS.forEach(({ id, nome }) => {
                const botao = document.createElement("button");
                botao.type = "button";
                botao.className = "atributo";
                botao.textContent = `${nome}: ${carta[id]}`;
                botao.setAttribute("aria-label", `Jogar ${carta.nome} com ${nome}, valor ${carta[id]}`);
                botao.addEventListener("click", () => jogar(indice, id));
                opcoes.appendChild(botao);
            });

            elemento.appendChild(opcoes);
        }

        elCartas.appendChild(elemento);
    });
}

function classeRaridade(raridade) {
    return String(raridade || "comum")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

function selecionarCarta(indice) {
    indiceSelecionado = indice;
    mostrarCartas();
    elInstrucao.textContent = `Carta ${cartas[indice].nome} escolhida. Agora selecione um atributo.`;
}

function jogar(indice, atributo) {
    if (indice !== indiceSelecionado || !ATRIBUTOS.some(({ id }) => id === atributo)) {
        return;
    }

    const adversarios = cartas
        .map((carta, indiceCarta) => ({ carta, indice: indiceCarta }))
        .filter(({ indice: indiceCarta }) => indiceCarta !== indice);
    const escolhaComputador = adversarios[Math.floor(Math.random() * adversarios.length)];
    const minha = cartas[indice];
    const dele = escolhaComputador.carta;
    const nomeAtributo = ATRIBUTOS.find(({ id }) => id === atributo).nome;
    const meuValor = minha[atributo];
    const valorComputador = dele[atributo];
    let resultado;
    let classeResultado = "";

    if (meuValor > valorComputador) {
        placar.jogador++;
        resultado = "Você venceu a rodada!";
        classeResultado = "vitoria";
    } else if (meuValor < valorComputador) {
        placar.computador++;
        resultado = "O computador venceu a rodada.";
        classeResultado = "derrota";
    } else {
        resultado = "Empate!";
        classeResultado = "empate";
    }

    adicionarResultado(
        `${resultado} ${minha.nome} (${nomeAtributo}: ${meuValor}) × ${dele.nome} (${nomeAtributo}: ${valorComputador}).`,
        classeResultado
    );
    atualizarPlacar();
    salvarPlacar();
    indiceSelecionado = null;
    mostrarCartas();
    elInstrucao.textContent = "Escolha uma carta para a próxima rodada.";
}

function adicionarResultado(texto, classe) {
    const linha = document.createElement("p");
    linha.textContent = texto;
    linha.className = classe;
    elResultados.prepend(linha);

    while (elResultados.children.length > 10) {
        elResultados.lastElementChild.remove();
    }
}

function carregarPlacar() {
    try {
        const salvo = JSON.parse(localStorage.getItem(CHAVE_PLACAR));
        if (salvo && Number.isInteger(salvo.jogador) && Number.isInteger(salvo.computador)) {
            return salvo;
        }
    } catch (erro) {
        console.warn("Não foi possível ler o placar salvo:", erro);
    }
    return { jogador: 0, computador: 0 };
}

function salvarPlacar() {
    try {
        localStorage.setItem(CHAVE_PLACAR, JSON.stringify(placar));
    } catch (erro) {
        console.error("Não foi possível salvar o placar:", erro);
    }
}

function atualizarPlacar() {
    elPontosJogador.textContent = placar.jogador;
    elPontosComputador.textContent = placar.computador;
}

function reiniciarPlacar() {
    placar = { jogador: 0, computador: 0 };
    indiceSelecionado = null;
    salvarPlacar();
    atualizarPlacar();
    elResultados.replaceChildren();
    mostrarCartas();
    elInstrucao.textContent = cartas.length ? "Placar reiniciado. Escolha uma carta para começar." : "Aguardando as cartas...";
}

document.getElementById("reiniciar").addEventListener("click", reiniciarPlacar);
atualizarPlacar();
carregarCartas();
