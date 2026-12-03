
// ===========================================
// QUIZ DE PERGUNTAS E RESPOSTAS COM DUAS APIs
// Open Trivia DB: fornece as perguntas.
// MyMemory: traduz as perguntas para português.
// ===========================================

// ENDEREÇOS DAS APIs
const API_TRIVIA = "https://opentdb.com/api.php";
const API_TRADUCAO = "https://api.mymemory.translated.net/get";

// ELEMENTOS HTML
const telaInicio = document.getElementById("telaInicio");
const telaJogo = document.getElementById("telaJogo");
const telaResultado = document.getElementById("telaResultado");
const formConfiguracao = document.getElementById("formConfiguracao");
const botaoIniciar = document.getElementById("botaoIniciar");
const botaoProxima = document.getElementById("botaoProxima");
const botaoReiniciar = document.getElementById("botaoReiniciar");
const erroInicio = document.getElementById("erroInicio");
const listaAlternativas = document.getElementById("alternativas");
const feedback = document.getElementById("feedback");
const statusTraducao = document.getElementById("statusTraducao");

// VARIÁVEIS DO JOGO
let perguntas = [];
let alternativasExibidas = [];
let indicePergunta = 0;
let pontuacao = 0;
let idiomaEscolhido = "pt";
let traducaoDisponivel = true;
let identificadorPartida = 0;

// CACHE: GUARDA TRADUÇÕES PARA NÃO CONSULTAR
// A API NOVAMENTE
const CHAVE_CACHE = "quizlab_traducoes_v1";
let cacheTraducoes = {};

try {
    cacheTraducoes = JSON.parse(
        localStorage.getItem(CHAVE_CACHE) || "{}"
    );
} catch (erro) {
    cacheTraducoes = {};
}


// ===========================================
// EXIBIR UMA TELA
// ===========================================

function exibirTela(tela) {

    telaInicio.hidden = tela !== "inicio";

    telaJogo.hidden = tela !== "jogo";

    telaResultado.hidden = tela !== "resultado";
}


// ===========================================
// EMBARALHAR AS ALTERNATIVAS
// ===========================================

function embaralhar(array) {

    let copia = [...array];

    for (let i = copia.length - 1; i > 0; i--) {

        let sorteado = Math.floor(
            Math.random() * (i + 1)
        );

        [copia[i], copia[sorteado]] =
            [copia[sorteado], copia[i]];
    }

    return copia;
}


// ===========================================
// GET - BUSCAR PERGUNTAS NA API
// ===========================================

async function buscarPerguntas() {

    let quantidade = document.getElementById("quantidade").value;

    let categoria = document.getElementById("categoria").value;

    let dificuldade = document.getElementById("dificuldade").value;

    // MONTAR OS PARÂMETROS DA API
    let parametros = new URLSearchParams({
        amount: quantidade,
        type: "multiple",
        encode: "url3986"
    });

    if (categoria !== "") {
        parametros.set("category", categoria);
    }

    if (dificuldade !== "") {
        parametros.set("difficulty", dificuldade);
    }

    // FAZER A REQUISIÇÃO
    let resposta = await fetch(
        API_TRIVIA + "?" + parametros.toString()
    );

    if (resposta.status === 429) {
        throw new Error(
            "Muitas requisições. Tente novamente em alguns segundos."
        );
    }

    if (!resposta.ok) {
        throw new Error(
            "Não foi possível acessar a API de perguntas."
        );
    }

    // CONVERTER A RESPOSTA PARA JSON
    let dados = await resposta.json();

    if (dados.response_code === 5) {
        throw new Error(
            "A API limitou as consultas. Tente novamente."
        );
    }

    if (dados.response_code !== 0 || !dados.results.length) {
        throw new Error(
            "Não há perguntas suficientes. Altere os filtros."
        );
    }

    // TRANSFORMAR OS DADOS COM MAP()
    return dados.results.map(function(item) {

        let alternativas = [
            {
                texto: decodeURIComponent(item.correct_answer),
                correta: true
            },

            ...item.incorrect_answers.map(function(texto) {
                return {
                    texto: decodeURIComponent(texto),
                    correta: false
                };
            })
        ];

        return {
            enunciado: decodeURIComponent(item.question),
            categoria: decodeURIComponent(item.category),
            dificuldade: item.difficulty,
            alternativas: embaralhar(alternativas)
        };
    });
}


// ===========================================
// GET - TRADUZIR TEXTO COM MYMEMORY
// ===========================================

async function traduzirTexto(texto) {

    // SE FOR INGLÊS, NÃO TRADUZIR
    if (idiomaEscolhido === "en") {
        return {
            texto: texto,
            traduzido: true
        };
    }

    // VERIFICAR SE JÁ ESTÁ NO CACHE
    if (cacheTraducoes[texto]) {
        return {
            texto: cacheTraducoes[texto],
            traduzido: true
        };
    }

    // SE A API FALHOU, USAR O ORIGINAL
    if (!traducaoDisponivel) {
        return {
            texto: texto,
            traduzido: false
        };
    }

    try {

        let parametros = new URLSearchParams({
            q: texto,
            langpair: "en|pt-BR"
        });

        // REQUISIÇÃO À API DE TRADUÇÃO
        let resposta = await fetch(
            API_TRADUCAO + "?" + parametros.toString()
        );

        if (!resposta.ok) {
            throw new Error("Falha na API de tradução.");
        }

        let dados = await resposta.json();

        // VERIFICAR SE A TRADUÇÃO DEU CERTO
        if (
            Number(dados.responseStatus) !== 200 ||
            dados.quotaFinished === true ||
            !dados.responseData ||
            !dados.responseData.translatedText
        ) {
            throw new Error("Tradução indisponível.");
        }

        let textoTraduzido =
            dados.responseData.translatedText;

        // SALVAR A TRADUÇÃO NO CACHE
        cacheTraducoes[texto] = textoTraduzido;

        try {

            let entradas = Object.entries(
                cacheTraducoes
            ).slice(-300);

            localStorage.setItem(
                CHAVE_CACHE,
                JSON.stringify(Object.fromEntries(entradas))
            );

        } catch (erro) {
            // CONTINUA MESMO SEM ARMAZENAMENTO
        }

        return {
            texto: textoTraduzido,
            traduzido: true
        };

    } catch (erro) {

        console.warn("Erro de tradução:", erro);

        traducaoDisponivel = false;

        return {
            texto: texto,
            traduzido: false
        };
    }
}


// ===========================================
// INICIAR O JOGO
// ===========================================

async function iniciarJogo(evento) {

    evento.preventDefault();

    botaoIniciar.disabled = true;
    botaoIniciar.textContent = "Buscando perguntas...";
    erroInicio.textContent = "";

    // REINICIAR VARIÁVEIS
    indicePergunta = 0;
    pontuacao = 0;
    perguntas = [];

    idiomaEscolhido =
        document.getElementById("idioma").value;

    traducaoDisponivel = true;
    identificadorPartida++;

    try {

        // BUSCAR QUESTÕES DA API
        perguntas = await buscarPerguntas();

        exibirTela("jogo");

        // MOSTRAR A PRIMEIRA PERGUNTA
        await mostrarPergunta();

    } catch (erro) {

        erroInicio.textContent = erro.message;
        exibirTela("inicio");

    } finally {

        botaoIniciar.disabled = false;
        botaoIniciar.textContent = "Começar o quiz";
    }
}


// ===========================================
// MOSTRAR PERGUNTA NA TELA
// ===========================================

async function mostrarPergunta() {

    let partida = identificadorPartida;

    let pergunta = perguntas[indicePergunta];

    // ATUALIZAR CONTADOR
    document.getElementById("contadorPerguntas").textContent =
        "Pergunta " + (indicePergunta + 1) +
        " de " + perguntas.length;

    // ATUALIZAR PONTUAÇÃO
    document.getElementById("placar").textContent =
        pontuacao + " pontos";

    // ATUALIZAR BARRA DE PROGRESSO
    let porcentagem =
        ((indicePergunta + 1) / perguntas.length) * 100;

    document.getElementById("barraProgresso").style.width =
        porcentagem + "%";

    // NOMES DAS DIFICULDADES
    const nomesDificuldade = {
        easy: "FÁCIL",
        medium: "MÉDIO",
        hard: "DIFÍCIL"
    };

    // NOMES DAS CATEGORIAS
    const nomesCategoria = {
        "General Knowledge": "CONHECIMENTOS GERAIS",
        "Science: Computers": "COMPUTAÇÃO",
        "Entertainment: Video Games": "VIDEOGAMES",
        "Science & Nature": "CIÊNCIA E NATUREZA",
        "History": "HISTÓRIA"
    };

    let categoria =
        nomesCategoria[pergunta.categoria] ||
        pergunta.categoria.toUpperCase();

    document.getElementById("categoriaPergunta").textContent =
        categoria + " - " +
        nomesDificuldade[pergunta.dificuldade];

    document.getElementById("tituloPergunta").textContent =
        idiomaEscolhido === "pt"
            ? "Traduzindo pergunta..."
            : "Carregando pergunta...";

    // LIMPAR OS ELEMENTOS ANTERIORES
    listaAlternativas.innerHTML = "";
    feedback.textContent = "";
    feedback.className = "feedback";
    statusTraducao.textContent = "";
    botaoProxima.hidden = true;

    // JUNTAR ENUNCIADO E ALTERNATIVAS
    let textos = [
        pergunta.enunciado,

        ...pergunta.alternativas.map(function(alternativa) {
            return alternativa.texto;
        })
    ];

    // TRADUZIR TODOS OS TEXTOS
    let traducoes = await Promise.all(
        textos.map(traduzirTexto)
    );

    if (partida !== identificadorPartida) {
        return;
    }

    // MOSTRAR ENUNCIADO TRADUZIDO
    document.getElementById("tituloPergunta").textContent =
        traducoes[0].texto;

    // GUARDAR AS ALTERNATIVAS TRADUZIDAS
    alternativasExibidas = pergunta.alternativas.map(
        function(alternativa, indice) {

            return {
                texto: traducoes[indice + 1].texto,
                correta: alternativa.correta
            };
        }
    );

    // VERIFICAR SE ALGUMA TRADUÇÃO FALHOU
    if (
        idiomaEscolhido === "pt" &&
        traducoes.some(function(item) {
            return !item.traduzido;
        })
    ) {
        statusTraducao.textContent =
            "Alguns textos não puderam ser traduzidos.";
    }

    // CRIAR OS BOTÕES DAS ALTERNATIVAS
    alternativasExibidas.forEach(
        function(alternativa, indice) {

            let botao = document.createElement("button");

            botao.type = "button";
            botao.className = "alternativa";

            let letra = document.createElement("span");

            letra.className = "letra";
            letra.textContent = ["A", "B", "C", "D"][indice];

            let texto = document.createElement("span");

            texto.textContent = alternativa.texto;

            botao.appendChild(letra);
            botao.appendChild(texto);

            // EVENTO DE CLIQUE
            botao.addEventListener("click", function() {
                responder(indice);
            });

            listaAlternativas.appendChild(botao);
        }
    );
}


// ===========================================
// VERIFICAR RESPOSTA DO JOGADOR
// ===========================================

function responder(indiceEscolhido) {

    let acertou =
        alternativasExibidas[indiceEscolhido].correta;

    let botoes =
        listaAlternativas.querySelectorAll("button");

    // SOMAR UM PONTO SE ACERTAR
    if (acertou) {
        pontuacao++;
    }

    // DESABILITAR OS BOTÕES
    botoes.forEach(function(botao, indice) {

        botao.disabled = true;

        if (alternativasExibidas[indice].correta) {
            botao.classList.add("correta");
        } else if (indice === indiceEscolhido) {
            botao.classList.add("incorreta");
        }
    });

    feedback.className = acertou
        ? "feedback certo"
        : "feedback errado";

    if (acertou) {

        feedback.textContent =
            "Resposta correta! Você ganhou um ponto.";

    } else {

        let correta = alternativasExibidas.find(
            function(opcao) {
                return opcao.correta;
            }
        );

        feedback.textContent =
            "Resposta incorreta! Resposta: " +
            correta.texto;
    }

    document.getElementById("placar").textContent =
        pontuacao + " pontos";

    botaoProxima.hidden = false;

    botaoProxima.textContent =
        indicePergunta === perguntas.length - 1
            ? "Ver resultado"
            : "Próxima pergunta";
}


// ===========================================
// PRÓXIMA PERGUNTA
// ===========================================

async function proximaPergunta() {

    indicePergunta++;

    if (indicePergunta < perguntas.length) {

        await mostrarPergunta();

    } else {

        mostrarResultado();
    }
}


// ===========================================
// RESULTADO FINAL
// ===========================================

function mostrarResultado() {

    let porcentagem = Math.round(
        (pontuacao / perguntas.length) * 100
    );

    document.getElementById("resultadoPontos").textContent =
        pontuacao + "/" + perguntas.length;

    document.getElementById("percentualResultado").textContent =
        "Aproveitamento: " + porcentagem + "%";

    let mensagem;

    if (porcentagem >= 80) {

        mensagem = "Excelente! Você mandou muito bem!";

    } else if (porcentagem >= 50) {

        mensagem = "Muito bem! Continue praticando.";

    } else {

        mensagem = "Tente novamente para melhorar!";
    }

    document.getElementById("mensagemResultado").textContent =
        mensagem;

    exibirTela("resultado");
}


// ===========================================
// EVENTOS DOS BOTÕES
// ===========================================

// INICIAR
formConfiguracao.addEventListener(
    "submit",
    iniciarJogo
);

// PRÓXIMA PERGUNTA
botaoProxima.addEventListener(
    "click",
    proximaPergunta
);

// REINICIAR
botaoReiniciar.addEventListener("click", function() {

    identificadorPartida++;
    erroInicio.textContent = "";

    exibirTela("inicio");
});
