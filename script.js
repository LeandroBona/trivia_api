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
