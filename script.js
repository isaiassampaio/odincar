// ==========================================
// CONFIGURAÇÕES GERAIS E VARIÁVEIS GLOBAIS
// ==========================================
const API_BASE_URL = 'https://api-odincar.odiloncorrea.com';
let carrosDoUsuario = []; 

// ==========================================
// FUNÇÕES DE AJUDA (Armazenamento Inteligente)
// ==========================================
function mostrarMensagem(elementoId, texto, cor = 'red') {
    const elemento = document.getElementById(elementoId);
    if (elemento) {
        elemento.textContent = texto;
        elemento.style.color = cor;
    }
}

// Salva tanto no Local quanto na Sessão para garantir que o navegador não "esqueça"
function salvarDados(id, matricula, nome) {
    localStorage.setItem('usuarioId', id);
    sessionStorage.setItem('usuarioId', id);
    localStorage.setItem('matriculaLogin', matricula);
    sessionStorage.setItem('matriculaLogin', matricula);
    localStorage.setItem('nomeUsuario', nome);
    sessionStorage.setItem('nomeUsuario', nome);
}

function pegarIdUsuario() {
    return sessionStorage.getItem('usuarioId') || localStorage.getItem('usuarioId');
}

function limparDados() {
    localStorage.clear();
    sessionStorage.clear();
}

// Nossa segurança agora verifica o ID e tem uma armadilha!
function verificarLogin() {
    const usuarioId = pegarIdUsuario();
    if (!usuarioId || usuarioId === 'undefined' || usuarioId === 'null') {
        // A ARMADILHA: Se a tela travar com essa mensagem, sabemos que o navegador limpou a memória!
        alert("🚨 DEPURAÇÃO: O seu navegador perdeu o ID na transição das páginas. Redirecionando...");
        window.location.href = 'index.html'; 
    }
}

// Comunicação limpa e direta com a API
async function chamarApi(caminho, metodo = 'GET', dados = null) {
    const opcoes = {
        method: metodo,
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        }
    };

    if (dados) {
        opcoes.body = JSON.stringify(dados);
    }

    const resposta = await fetch(API_BASE_URL + caminho, opcoes);
    
    if (resposta.status === 204) {
        return null; 
    }

    const dadosResposta = await resposta.json();

    if (!resposta.ok) {
        throw new Error(dadosResposta.message || dadosResposta.error || 'Erro na requisição.');
    }

    return dadosResposta;
}

// ==========================================
// PÁGINA: CRIAR CONTA (criar-conta.html)
// ==========================================
const formCriarConta = document.getElementById('criar-conta-form');

if (formCriarConta) {
    formCriarConta.addEventListener('submit', async function(evento) {
        evento.preventDefault(); 
        const nome = document.getElementById('novo-nome').value;
        const matricula = document.getElementById('nova-matricula').value;

        if (matricula.length !== 11) {
            mostrarMensagem('criar-conta-message', 'A matrícula deve ter exatamente 11 dígitos.');
            return;
        }

        try {
            mostrarMensagem('criar-conta-message', 'Processando...', 'white');
            await chamarApi('/usuarios', 'POST', { nome: nome, matricula: matricula });
            mostrarMensagem('criar-conta-message', 'Conta criada! Use sua matrícula como senha inicial.', '#34d399');
            formCriarConta.reset(); 
        } catch (erro) {
            mostrarMensagem('criar-conta-message', erro.message);
        }
    });
}

// ==========================================
// PÁGINA: LOGIN (index.html)
// ==========================================
const formLogin = document.getElementById('login-form');

if (formLogin) {
    formLogin.addEventListener('submit', async function(evento) {
        evento.preventDefault();

        const matricula = document.getElementById('matricula').value;
        const senha = document.getElementById('senha').value;

        try {
            mostrarMensagem('login-message', 'Verificando dados...', 'white');
            
            const resposta = await chamarApi('/autenticacao/login', 'POST', { matricula: matricula, senha: senha });
            
            if (!resposta.id) {
                mostrarMensagem('login-message', 'Falha: Usuário não encontrado no servidor.');
                return;
            }

            // Usamos nossa nova função super segura para salvar os dados
            salvarDados(resposta.id, resposta.matricula, resposta.nome);
            
            if (senha === matricula) {
                window.location.href = 'primeiro-acesso.html';
            } else {
                window.location.href = 'home.html';
            }

        } catch (erro) {
            mostrarMensagem('login-message', 'Matrícula ou senha incorretos.');
        }
    });
}

// ==========================================
// PÁGINA: PRIMEIRO ACESSO (primeiro-acesso.html)
// ==========================================
const formPrimeiroAcesso = document.getElementById('primeiro-acesso-form');

if (formPrimeiroAcesso) {
    verificarLogin();

    document.getElementById('primeiro-acesso-sair-button').addEventListener('click', function() {
        limparDados();
        window.location.href = 'index.html';
    });

    formPrimeiroAcesso.addEventListener('submit', async function(evento) {
        evento.preventDefault();

        const novaSenha = document.getElementById('primeiro-acesso-nova-senha').value;
        const confirmarSenha = document.getElementById('primeiro-acesso-confirmar-senha').value;
        const matricula = sessionStorage.getItem('matriculaLogin') || localStorage.getItem('matriculaLogin');
        const usuarioId = pegarIdUsuario();

        if (novaSenha !== confirmarSenha) {
            mostrarMensagem('primeiro-acesso-message', 'A confirmação não bate com a nova senha.');
            return;
        }

        if (novaSenha === matricula) {
            mostrarMensagem('primeiro-acesso-message', 'A nova senha deve ser diferente da matrícula.');
            return;
        }

        try {
            mostrarMensagem('primeiro-acesso-message', 'Atualizando sua senha...', 'white');
            await chamarApi(`/usuarios/${usuarioId}/senha`, 'PATCH', {
                id: parseInt(usuarioId),
                senhaAtual: matricula,
                novaSenha: novaSenha
            });
            
            mostrarMensagem('primeiro-acesso-message', 'Tudo certo!', '#34d399');
            window.location.href = 'home.html'; 

        } catch (erro) {
            mostrarMensagem('primeiro-acesso-message', erro.message);
        }
    });
}

// ==========================================
// PÁGINA: HOME (home.html)
// ==========================================
const homeTitle = document.getElementById('home-title');

if (homeTitle) { 
    verificarLogin();

    document.getElementById('logout-button').addEventListener('click', function() {
        limparDados();
        window.location.href = 'index.html';
    });

    const usuarioId = pegarIdUsuario();
    const saudacao = document.getElementById('home-greeting');

    chamarApi(`/usuarios/${usuarioId}`, 'GET').then(function(usuario) {
        const primeiroNome = usuario.nome.split(' ')[0]; 
        saudacao.textContent = `Olá, ${primeiroNome}.`;
    }).catch(function(erro) {
        mostrarMensagem('home-message', 'Erro ao carregar o nome do usuário.');
    });
}

// ==========================================
// PÁGINA: MEUS DADOS (perfil.html)
// ==========================================
const formPerfil = document.getElementById('perfil-form');
const formPerfilSenha = document.getElementById('perfil-senha-form');

if (formPerfil || formPerfilSenha) {
    verificarLogin();

    const usuarioId = pegarIdUsuario();
    const matricula = sessionStorage.getItem('matriculaLogin') || localStorage.getItem('matriculaLogin');
    const nomeArmazenado = sessionStorage.getItem('nomeUsuario') || localStorage.getItem('nomeUsuario');
    
    document.getElementById('perfil-nome-atual').textContent = `Usuário: ${nomeArmazenado}`;
    document.getElementById('perfil-nome').value = nomeArmazenado;
    document.getElementById('perfil-matricula').value = matricula;

    document.getElementById('perfil-sair-button').addEventListener('click', function() {
        limparDados();
        window.location.href = 'index.html';
    });

    if (formPerfil) {
        formPerfil.addEventListener('submit', async function(evento) {
            evento.preventDefault();
            const novoNome = document.getElementById('perfil-nome').value;

            try {
                mostrarMensagem('perfil-message', 'Salvando...', 'white');
                await chamarApi(`/usuarios/${usuarioId}`, 'PUT', {
                    id: parseInt(usuarioId),
                    nome: novoNome,
                    matricula: matricula 
                });
                
                salvarDados(usuarioId, matricula, novoNome);
                document.getElementById('perfil-nome-atual').textContent = `Usuário: ${novoNome}`;
                mostrarMensagem('perfil-message', 'Nome atualizado!', '#34d399');
            } catch (erro) {
                mostrarMensagem('perfil-message', erro.message);
            }
        });
    }

    if (formPerfilSenha) {
        formPerfilSenha.addEventListener('submit', async function(evento) {
            evento.preventDefault();
            const senhaAtual = document.getElementById('perfil-senha-atual').value;
            const novaSenha = document.getElementById('perfil-nova-senha').value;

            if (novaSenha === matricula) {
                mostrarMensagem('perfil-message', 'A senha não pode ser a matrícula.');
                return;
            }

            try {
                mostrarMensagem('perfil-message', 'Alterando...', 'white');
                await chamarApi(`/usuarios/${usuarioId}/senha`, 'PATCH', {
                    id: parseInt(usuarioId),
                    senhaAtual: senhaAtual,
                    novaSenha: novaSenha
                });
                
                mostrarMensagem('perfil-message', 'Senha alterada com sucesso!', '#34d399');
                formPerfilSenha.reset(); 
            } catch (erro) {
                mostrarMensagem('perfil-message', erro.message);
            }
        });
    }
}

// ==========================================
// PÁGINA: CARROS (carro.html)
// ==========================================
const formCarro = document.getElementById('carro-form');

if (formCarro) {
    verificarLogin();
    
    const usuarioId = pegarIdUsuario();
    const tabelaBody = document.getElementById('carros-tbody');
    
    async function carregarCarros() {
        try {
            tabelaBody.innerHTML = '<tr><td colspan="3">Carregando carros...</td></tr>';
            
            const carros = await chamarApi(`/carros?usuarioId=${usuarioId}`, 'GET');
            carrosDoUsuario = carros; 
            
            tabelaBody.innerHTML = ''; 

            if (carros.length === 0) {
                tabelaBody.innerHTML = '<tr><td colspan="3">Nenhum carro cadastrado.</td></tr>';
                return;
            }

            for (let carro of carros) {
                const linha = document.createElement('tr');
                linha.innerHTML = `
                    <td>${carro.placa}</td>
                    <td>${carro.descricao}</td>
                    <td class="table-actions">
                        <button type="button" onclick="editarCarroNaTela(${carro.id}, '${carro.placa}', '${carro.descricao}')">Editar</button>
                        <button type="button" onclick="excluirCarroDoBanco(${carro.id}, '${carro.placa}')">Excluir</button>
                    </td>
                `;
                tabelaBody.appendChild(linha);
            }
        } catch (erro) {
            mostrarMensagem('carro-message', 'Falha ao buscar tabela de carros.');
        }
    }

    carregarCarros();

    formCarro.addEventListener('submit', async function(evento) {
        evento.preventDefault();
        
        const placaInput = document.getElementById('carro-placa');
        const placa = placaInput.value.toUpperCase(); 
        const descricao = document.getElementById('carro-descricao').value;
        const idSendoEditado = formCarro.dataset.carroId; 

        const regraFormatoPlaca = /^[A-Z]{3}-\d{4}$/;
        if (!regraFormatoPlaca.test(placa)) {
            mostrarMensagem('carro-message', 'O formato da placa precisa ser AAA-9999.');
            return;
        }

        try {
            mostrarMensagem('carro-message', 'Salvando informações...', 'white');
            
            if (idSendoEditado) {
                await chamarApi(`/carros/${idSendoEditado}`, 'PUT', {
                    id: parseInt(idSendoEditado),
                    placa: placa, 
                    descricao: descricao,
                    usuarioId: parseInt(usuarioId)
                });
                mostrarMensagem('carro-message', 'Carro atualizado!', '#34d399');
            } else {
                const placaJaCadastrada = await chamarApi(`/carros/existe?placa=${placa}`, 'GET');
                if (placaJaCadastrada === true) {
                    mostrarMensagem('carro-message', 'Esta placa já pertence a outro usuário.');
                    return;
                }

                await chamarApi('/carros', 'POST', {
                    placa: placa,
                    descricao: descricao,
                    usuarioId: parseInt(usuarioId)
                });
                mostrarMensagem('carro-message', 'Carro novo salvo com sucesso!', '#34d399');
            }

            formCarro.reset();
            delete formCarro.dataset.carroId; 
            placaInput.readOnly = false; 
            document.getElementById('carro-button').textContent = 'Cadastrar carro';
            carregarCarros(); 

        } catch (erro) {
            mostrarMensagem('carro-message', erro.message);
        }
    });
}

window.editarCarroNaTela = function(id, placa, descricao) {
    document.getElementById('carro-placa').value = placa;
    document.getElementById('carro-descricao').value = descricao;
    document.getElementById('carro-placa').readOnly = true; 
    document.getElementById('carro-form').dataset.carroId = id; 
    document.getElementById('carro-button').textContent = 'Salvar Edição';
    mostrarMensagem('carro-message', 'Editando... A placa não pode ser modificada.', 'white');
};

window.excluirCarroDoBanco = async function(id, placa) {
    const confirmou = confirm(`Tem certeza que quer excluir o carro ${placa}?`);
    if (confirmou) {
        try {
            await chamarApi(`/carros/${id}`, 'DELETE');
            mostrarMensagem('carro-message', 'O carro foi excluído.', '#34d399');
            window.location.reload(); 
        } catch (erro) {
            mostrarMensagem('carro-message', erro.message);
        }
    }
};

// ==========================================
// PÁGINA: MULTAS (multa.html)
// ==========================================
const formMulta = document.getElementById('multa-form');

if (formMulta) {
    verificarLogin();

    const usuarioId = pegarIdUsuario();
    const selectCaixaCarro = document.getElementById('multa-carro-id');
    const tabelaBodyMulta = document.getElementById('multas-tbody');

    async function prepararOpcoesDeCarros() {
        try {
            const carros = await chamarApi(`/carros?usuarioId=${usuarioId}`, 'GET');
            carrosDoUsuario = carros;

            for (let carro of carros) {
                const tagOpcao = document.createElement('option');
                tagOpcao.value = carro.id;
                tagOpcao.textContent = `${carro.placa} - ${carro.descricao}`;
                selectCaixaCarro.appendChild(tagOpcao);
            }

            carregarMultasGerais(carros);
        } catch (erro) {
            mostrarMensagem('multa-message', 'Falha ao conectar com seus veículos.');
        }
    }

    async function buscarMultasDoCarro(carroId) {
        try {
            tabelaBodyMulta.innerHTML = '<tr><td colspan="3">Procurando multas...</td></tr>';
            const multas = await chamarApi(`/multas?carroId=${carroId}`, 'GET');
            
            tabelaBodyMulta.innerHTML = ''; 

            if (multas.length === 0) {
                tabelaBodyMulta.innerHTML = '<tr><td colspan="3">Este carro está limpo.</td></tr>';
                return;
            }

            for (let multa of multas) {
                const carroDonoDaMulta = carrosDoUsuario.find(c => c.id === multa.carroId);
                const placaParaExibir = carroDonoDaMulta ? carroDonoDaMulta.placa : 'Desconhecida';
                const valorMoeda = parseFloat(multa.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

                const linha = document.createElement('tr');
                linha.innerHTML = `
                    <td>${placaParaExibir}</td>
                    <td>${valorMoeda}</td>
                    <td>${multa.situacao || 'PENDENTE'}</td>
                `;
                tabelaBodyMulta.appendChild(linha);
            }
        } catch (erro) {
            mostrarMensagem('multa-message', 'Erro ao ler dados de multas.');
            tabelaBodyMulta.innerHTML = '';
        }
    }

    async function carregarMultasGerais(listaDeCarros) {
        tabelaBodyMulta.innerHTML = ''; 
        let achouProblemas = false;

        for (let carro of listaDeCarros) {
            try {
                const multas = await chamarApi(`/multas?carroId=${carro.id}`, 'GET');
                
                for (let multa of multas) {
                    achouProblemas = true;
                    const valorMoeda = parseFloat(multa.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
                    
                    const linha = document.createElement('tr');
                    linha.innerHTML = `
                        <td>${carro.placa}</td>
                        <td>${valorMoeda}</td>
                        <td>${multa.situacao || 'PENDENTE'}</td>
                    `;
                    tabelaBodyMulta.appendChild(linha);
                }
            } catch (erro) {
            }
        }

        if (achouProblemas === false) {
            tabelaBodyMulta.innerHTML = '<tr><td colspan="3">Nenhuma multa registrada.</td></tr>';
        }
    }

    prepararOpcoesDeCarros();

    selectCaixaCarro.addEventListener('change', function() {
        const idEscolhido = selectCaixaCarro.value;
        if (idEscolhido === "") {
            carregarMultasGerais(carrosDoUsuario);
        } else {
            buscarMultasDoCarro(idEscolhido);
        }
    });

    formMulta.addEventListener('submit', async function(evento) {
        evento.preventDefault();
        
        const carroId = document.getElementById('multa-carro-id').value;
        const valorDigitado = document.getElementById('multa-valor').value;

        if (carroId === "") {
            mostrarMensagem('multa-message', 'Escolha um carro na lista antes de salvar.');
            return;
        }

        try {
            mostrarMensagem('multa-message', 'Enviando multa...', 'white');
            
            await chamarApi(`/multas?carroId=${carroId}`, 'POST', {
                valor: parseFloat(valorDigitado),
                situacao: 'PENDENTE',
                carroId: parseInt(carroId)
            });

            mostrarMensagem('multa-message', 'Registrada com sucesso!', '#34d399');
            document.getElementById('multa-valor').value = ''; 
            
            buscarMultasDoCarro(carroId); 
        } catch (erro) {
            mostrarMensagem('multa-message', erro.message);
        }
    });
}


/* ==========================================================================
   DESCOMENTE O CÓDIGO ABAIXO QUANDO FOR USAR AS PÁGINAS DE MULTA E IMPOSTO
   ========================================================================== 

// ==========================================
// PÁGINA: MULTAS (multa.html)
// ==========================================
const formMulta = document.getElementById('multa-form');

if (formMulta) {
    verificarLogin();

    const usuarioId = pegarIdUsuario();
    const selectCaixaCarro = document.getElementById('multa-carro-id');
    const tabelaBodyMulta = document.getElementById('multas-tbody');

    // 1. Preenche a caixinha de seleção com os carros do usuário
    async function prepararOpcoesDeCarrosMulta() {
        try {
            const carros = await chamarApi(`/carros?usuarioId=${usuarioId}`, 'GET');
            carrosDoUsuario = carros;

            for (let carro of carros) {
                const tagOpcao = document.createElement('option');
                tagOpcao.value = carro.id;
                tagOpcao.textContent = `${carro.placa} - ${carro.descricao}`;
                selectCaixaCarro.appendChild(tagOpcao);
            }

            carregarTodasAsMultas(carros);
        } catch (erro) {
            mostrarMensagem('multa-message', 'Falha ao buscar seus carros.');
        }
    }

    // 2. Busca e desenha as multas na tabela
    async function desenharTabelaMultas(multas) {
        tabelaBodyMulta.innerHTML = ''; 

        if (multas.length === 0) {
            tabelaBodyMulta.innerHTML = '<tr><td colspan="4">Nenhuma multa encontrada.</td></tr>';
            return;
        }

        for (let multa of multas) {
            // Descobre a placa do carro usando o ID que veio na multa
            const carroDono = carrosDoUsuario.find(c => c.id === multa.carroId);
            const placa = carroDono ? carroDono.placa : 'Desconhecida';
            const valorMoeda = parseFloat(multa.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

            const linha = document.createElement('tr');
            
            // Regra de Negócio: Se estiver PENDENTE, mostra o botão de Quitar. Se não, mostra só o texto.
            let botaoAcao = '';
            if (multa.situacao === 'PENDENTE') {
                botaoAcao = `<button type="button" onclick="quitarMulta(${multa.id}, ${multa.carroId})" style="background: var(--success); color: #000;">Pagar</button>`;
            } else {
                botaoAcao = `<span style="color: var(--success); font-weight: bold;">PAGA</span>`;
            }

            linha.innerHTML = `
                <td>${placa}</td>
                <td>${valorMoeda}</td>
                <td>${multa.situacao || 'PENDENTE'}</td>
                <td class="table-actions">${botaoAcao}</td>
            `;
            tabelaBodyMulta.appendChild(linha);
        }
    }

    // 3. Lê multas de apenas 1 carro escolhido
    async function buscarMultasDeUmCarro(carroId) {
        try {
            tabelaBodyMulta.innerHTML = '<tr><td colspan="4">Procurando multas...</td></tr>';
            const multas = await chamarApi(`/multas?carroId=${carroId}`, 'GET');
            desenharTabelaMultas(multas);
        } catch (erro) {
            mostrarMensagem('multa-message', 'Erro ao ler dados de multas.');
        }
    }

    // 4. Lê multas de TODOS os carros ao mesmo tempo (Quando a página abre)
    async function carregarTodasAsMultas(listaDeCarros) {
        tabelaBodyMulta.innerHTML = '<tr><td colspan="4">Procurando multas...</td></tr>';
        let todasAsMultasJuntas = [];

        for (let carro of listaDeCarros) {
            try {
                const multasDoCarro = await chamarApi(`/multas?carroId=${carro.id}`, 'GET');
                todasAsMultasJuntas = todasAsMultasJuntas.concat(multasDoCarro);
            } catch (erro) {
                // Ignora se um carro der erro e continua procurando nos outros
            }
        }
        desenharTabelaMultas(todasAsMultasJuntas);
    }

    prepararOpcoesDeCarrosMulta();

    // 5. Ao trocar o carro na caixinha, atualiza a tabela
    selectCaixaCarro.addEventListener('change', function() {
        const idEscolhido = selectCaixaCarro.value;
        if (idEscolhido === "") {
            carregarTodasAsMultas(carrosDoUsuario);
        } else {
            buscarMultasDeUmCarro(idEscolhido);
        }
    });

    // 6. Cadastrar nova Multa
    formMulta.addEventListener('submit', async function(evento) {
        evento.preventDefault();
        
        const carroId = document.getElementById('multa-carro-id').value;
        const valorDigitado = document.getElementById('multa-valor').value;

        if (carroId === "") {
            mostrarMensagem('multa-message', 'Escolha um carro na lista antes de salvar.');
            return;
        }

        try {
            mostrarMensagem('multa-message', 'Enviando multa...', 'white');
            
            await chamarApi(`/multas?carroId=${carroId}`, 'POST', {
                valor: parseFloat(valorDigitado),
                situacao: 'PENDENTE',
                carroId: parseInt(carroId)
            });

            mostrarMensagem('multa-message', 'Multa registrada com sucesso!', '#34d399');
            document.getElementById('multa-valor').value = ''; 
            buscarMultasDeUmCarro(carroId); // Atualiza a tabela
        } catch (erro) {
            mostrarMensagem('multa-message', erro.message);
        }
    });

    // 7. Ação de Quitar (Pagar) a Multa
    window.quitarMulta = async function(multaId, carroId) {
        const confirmou = confirm('Confirmar o pagamento desta multa?');
        if (confirmou) {
            try {
                mostrarMensagem('multa-message', 'Processando pagamento...', 'white');
                await chamarApi(`/multas/${multaId}/situacao`, 'PATCH', {
                    id: parseInt(multaId),
                    situacao: 'PAGA'
                });
                mostrarMensagem('multa-message', 'Multa paga com sucesso!', '#34d399');
                buscarMultasDeUmCarro(carroId); // Recarrega a tabela para esconder o botão
            } catch (erro) {
                mostrarMensagem('multa-message', 'Erro ao pagar a multa: ' + erro.message);
            }
        }
    };
}


// ==========================================
// PÁGINA: IMPOSTOS (imposto.html)
// ==========================================
// Observação para estudo: Perceba que a lógica é idêntica à de Multas!
// Só mudamos a palavra 'multa' para 'imposto' e a rota da API.
const formImposto = document.getElementById('imposto-form');

if (formImposto) {
    verificarLogin();

    const usuarioId = pegarIdUsuario();
    const selectCaixaCarroImposto = document.getElementById('imposto-carro-id');
    const tabelaBodyImposto = document.getElementById('impostos-tbody');

    async function prepararOpcoesDeCarrosImposto() {
        try {
            const carros = await chamarApi(`/carros?usuarioId=${usuarioId}`, 'GET');
            carrosDoUsuario = carros;

            for (let carro of carros) {
                const tagOpcao = document.createElement('option');
                tagOpcao.value = carro.id;
                tagOpcao.textContent = `${carro.placa} - ${carro.descricao}`;
                selectCaixaCarroImposto.appendChild(tagOpcao);
            }

            carregarTodosOsImpostos(carros);
        } catch (erro) {
            mostrarMensagem('imposto-message', 'Falha ao buscar seus carros.');
        }
    }

    async function desenharTabelaImpostos(impostos) {
        tabelaBodyImposto.innerHTML = ''; 

        if (impostos.length === 0) {
            tabelaBodyImposto.innerHTML = '<tr><td colspan="4">Nenhum imposto encontrado.</td></tr>';
            return;
        }

        for (let imposto of impostos) {
            const carroDono = carrosDoUsuario.find(c => c.id === imposto.carroId);
            const placa = carroDono ? carroDono.placa : 'Desconhecida';
            const valorMoeda = parseFloat(imposto.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

            const linha = document.createElement('tr');
            
            // Regra de Negócio: Imposto usa a palavra "PAGO" ao invés de "PAGA"
            let botaoAcao = '';
            if (imposto.situacao === 'PENDENTE') {
                botaoAcao = `<button type="button" onclick="quitarImposto(${imposto.id}, ${imposto.carroId})" style="background: var(--success); color: #000;">Pagar</button>`;
            } else {
                botaoAcao = `<span style="color: var(--success); font-weight: bold;">PAGO</span>`;
            }

            linha.innerHTML = `
                <td>${placa}</td>
                <td>${valorMoeda}</td>
                <td>${imposto.situacao || 'PENDENTE'}</td>
                <td class="table-actions">${botaoAcao}</td>
            `;
            tabelaBodyImposto.appendChild(linha);
        }
    }

    async function buscarImpostosDeUmCarro(carroId) {
        try {
            tabelaBodyImposto.innerHTML = '<tr><td colspan="4">Procurando impostos...</td></tr>';
            const impostos = await chamarApi(`/impostos?carroId=${carroId}`, 'GET');
            desenharTabelaImpostos(impostos);
        } catch (erro) {
            mostrarMensagem('imposto-message', 'Erro ao ler dados de impostos.');
        }
    }

    async function carregarTodosOsImpostos(listaDeCarros) {
        tabelaBodyImposto.innerHTML = '<tr><td colspan="4">Procurando impostos...</td></tr>';
        let todosOsImpostosJuntos = [];

        for (let carro of listaDeCarros) {
            try {
                const impostosDoCarro = await chamarApi(`/impostos?carroId=${carro.id}`, 'GET');
                todosOsImpostosJuntos = todosOsImpostosJuntos.concat(impostosDoCarro);
            } catch (erro) {
            }
        }
        desenharTabelaImpostos(todosOsImpostosJuntos);
    }

    prepararOpcoesDeCarrosImposto();

    selectCaixaCarroImposto.addEventListener('change', function() {
        const idEscolhido = selectCaixaCarroImposto.value;
        if (idEscolhido === "") {
            carregarTodosOsImpostos(carrosDoUsuario);
        } else {
            buscarImpostosDeUmCarro(idEscolhido);
        }
    });

    formImposto.addEventListener('submit', async function(evento) {
        evento.preventDefault();
        
        const carroId = document.getElementById('imposto-carro-id').value;
        const valorDigitado = document.getElementById('imposto-valor').value;

        if (carroId === "") {
            mostrarMensagem('imposto-message', 'Escolha um carro na lista antes de salvar.');
            return;
        }

        try {
            mostrarMensagem('imposto-message', 'Enviando imposto...', 'white');
            
            await chamarApi(`/impostos?carroId=${carroId}`, 'POST', {
                valor: parseFloat(valorDigitado),
                situacao: 'PENDENTE',
                carroId: parseInt(carroId)
            });

            mostrarMensagem('imposto-message', 'Imposto registrado com sucesso!', '#34d399');
            document.getElementById('imposto-valor').value = ''; 
            buscarImpostosDeUmCarro(carroId); 
        } catch (erro) {
            mostrarMensagem('imposto-message', erro.message);
        }
    });

    window.quitarImposto = async function(impostoId, carroId) {
        const confirmou = confirm('Confirmar o pagamento deste imposto?');
        if (confirmou) {
            try {
                mostrarMensagem('imposto-message', 'Processando pagamento...', 'white');
                await chamarApi(`/impostos/${impostoId}/situacao`, 'PATCH', {
                    id: parseInt(impostoId),
                    situacao: 'PAGO' // ATENÇÃO: Imposto é masculino (PAGO), Multa é feminino (PAGA)
                });
                mostrarMensagem('imposto-message', 'Imposto pago com sucesso!', '#34d399');
                buscarImpostosDeUmCarro(carroId); 
            } catch (erro) {
                mostrarMensagem('imposto-message', 'Erro ao pagar o imposto: ' + erro.message);
            }
        }
    };
}

========================================================================== 
FIM DO BLOCO DE CÓDIGO COMENTADO
========================================================================== */