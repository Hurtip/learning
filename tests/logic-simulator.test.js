const assert = require("node:assert/strict");
const test = require("node:test");

const simulator = require(
    "../assets/javascripts/logic-simulator.js"
);

const [first, second] = require(
    "../assets/data/logic-experiments.json"
).experiments;

const sequential = [
    "Ir ao mercado",
    "Procurar o suco de laranja",
    "Comprar o suco",
    "Voltar para casa"
].join("\n");

const conditional = [
    "Ir até o mercado",
    "Procurar o suco de laranja da marca Prats",
    "Se encontrar, comprar o suco",
    "Se encontrar, voltar para casa",
    "Se não encontrar, procurar laranjas naturais",
    "Se encontrar, comprar as laranjas",
    "Se encontrar, voltar para casa",
    "Se não encontrar, ir até outro mercado",
    "Procurar o suco de laranja da marca Prats",
    "Se encontrar, comprar o suco",
    "Se encontrar, voltar para casa",
    "Se não encontrar, voltar para casa sem comprar"
].join("\n");

test("Primeiro experimento continua funcionando", () => {
    assert.equal(
        simulator.execute(sequential, first).success,
        true
    );
});

test("Primeiro experimento rejeita compra antecipada", () => {
    assert.equal(
        simulator.execute("Comprar o suco", first).success,
        false
    );
});

test("Segundo experimento resolve os quatro cenarios", () => {
    const result = simulator.execute(conditional, second);

    assert.equal(result.success, true);
    assert.equal(result.scenarios.length, 4);

    for (const scenario of result.scenarios) {
        assert.equal(scenario.success, true, scenario.title);
    }
});

test("Aceita condicao e acao em linhas separadas", () => {
    const source = conditional.replace(/, /g, "\n");

    assert.equal(
        simulator.execute(source, second).success,
        true
    );
});

test("Aceita variacoes de maiusculas e acentos", () => {
    const source = conditional
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toUpperCase();

    assert.equal(
        simulator.execute(source, second).success,
        true
    );
});

test("Rejeita condicao sem acao", () => {
    const result = simulator.execute(
        "Se encontrar",
        second
    );

    assert.equal(result.success, false);
    assert.equal(result.logs[0].type, "instruction-error");
});

test("Rejeita condicao antes de procurar", () => {
    const result = simulator.execute(
        "Ir até o mercado\nSe encontrar, comprar o suco",
        second
    );

    assert.equal(result.success, false);
});

test("Rejeita instrucao desconhecida", () => {
    const result = simulator.execute(
        "Comprar refrigerante",
        second
    );

    assert.equal(result.success, false);
    assert.equal(result.logs[0].type, "instruction-error");
});

test("Sequencia simples nao resolve todos os cenarios", () => {
    const result = simulator.execute(
        [
            "Ir até o mercado",
            "Procurar o suco de laranja da marca Prats",
            "Comprar o suco",
            "Voltar para casa"
        ].join("\n"),
        second
    );

    assert.equal(result.success, false);

    assert.equal(
        result.scenarios.filter(item => item.success).length,
        1
    );
});

test("Voltar imediatamente nao resolve a tarefa", () => {
    const result = simulator.execute(
        "Ir até o mercado\nVoltar para casa",
        second
    );

    assert.equal(result.success, false);
});

test("Editor vazio nao resolve a tarefa", () => {
    assert.equal(
        simulator.execute("", second).success,
        false
    );
});

const algorithm = require(
    "../assets/data/logic-experiments.json"
).experiments.find(item => item.id === "algorithm-01");

const juiceInstructions = [
    "Pegar as laranjas",
    "Lavar as laranjas",
    "Cortar as laranjas ao meio",
    "Pegar o espremedor",
    "Espremer as laranjas",
    "Pegar um copo",
    "Colocar o suco no copo",
    "Finalizar a tarefa"
];

function executeAlgorithm(instructions) {
    return simulator.execute(
        instructions.join("\n"),
        algorithm
    );
}

test("Algoritmo prepara o suco corretamente", () => {
    assert.equal(
        executeAlgorithm(juiceInstructions).success,
        true
    );
});

test("Algoritmo aceita pegar o copo primeiro", () => {
    const instructions = [
        "Pegar um copo",
        ...juiceInstructions.filter(
            item => item !== "Pegar um copo"
        )
    ];

    assert.equal(
        executeAlgorithm(instructions).success,
        true
    );
});

test("Algoritmo aceita pegar o espremedor primeiro", () => {
    const instructions = [
        "Pegar o espremedor",
        ...juiceInstructions.filter(
            item => item !== "Pegar o espremedor"
        )
    ];

    assert.equal(
        executeAlgorithm(instructions).success,
        true
    );
});

test("Algoritmo rejeita cortar antes de lavar", () => {
    assert.equal(
        executeAlgorithm([
            "Pegar as laranjas",
            "Cortar as laranjas ao meio"
        ]).success,
        false
    );
});

test("Algoritmo rejeita espremer sem espremedor", () => {
    assert.equal(
        executeAlgorithm([
            "Pegar as laranjas",
            "Lavar as laranjas",
            "Cortar as laranjas ao meio",
            "Espremer as laranjas"
        ]).success,
        false
    );
});

test("Algoritmo rejeita colocar suco sem copo", () => {
    assert.equal(
        executeAlgorithm(
            juiceInstructions.filter(
                item => item !== "Pegar um copo"
            )
        ).success,
        false
    );
});

test("Algoritmo rejeita finalizacao antecipada", () => {
    assert.equal(
        executeAlgorithm(["Finalizar a tarefa"]).success,
        false
    );
});

test("Algoritmo rejeita instrucao desconhecida", () => {
    assert.equal(
        executeAlgorithm(["Comprar refrigerante"]).success,
        false
    );
});

test("Algoritmo rejeita tarefa incompleta", () => {
    assert.equal(
        executeAlgorithm(
            juiceInstructions.slice(0, -1)
        ).success,
        false
    );
});

test("Algoritmo rejeita acao duplicada", () => {
    assert.equal(
        executeAlgorithm([
            "Pegar um copo",
            "Pegar um copo"
        ]).success,
        false
    );
});

test("Algoritmo rejeita acoes depois da finalizacao", () => {
    assert.equal(
        executeAlgorithm([
            ...juiceInstructions,
            "Pegar um copo"
        ]).success,
        false
    );
});
